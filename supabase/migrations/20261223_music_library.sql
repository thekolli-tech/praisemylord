-- Multilingual Christian Music Library (Online Streaming Ready)
-- Purely additive migration: preserves all existing tables and production data.
-- Zero fabricated songs or unauthorized URLs are inserted.

create table if not exists public.music_languages (
  code text primary key,
  english_name text not null,
  native_name text not null,
  is_premium boolean not null default true,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.music_categories (
  slug text primary key,
  label text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.music_tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist text not null,
  album text,
  language_code text not null references public.music_languages(code),
  category_slug text not null references public.music_categories(slug),
  provider text not null, -- e.g. 'jamendo_commercial' | 'direct_licensed' | 'youtube_free_embed'
  provider_track_id text,
  stream_url text, -- NEVER exposed directly to unsubscribed clients; served via get-music-stream
  artwork_url text,
  duration_seconds integer check (duration_seconds is null or duration_seconds > 0),
  license_type text not null,
  license_source text not null,
  rights_permit_streaming boolean not null default false,
  rights_permit_commercial boolean not null default false,
  is_featured boolean not null default false,
  is_popular boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_music_tracks_lang_cat
  on public.music_tracks (language_code, category_slug)
  where is_published = true;

create table if not exists public.music_playlists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade, -- NULL = curated app playlist
  title text not null,
  description text,
  language_code text references public.music_languages(code),
  category_slug text references public.music_categories(slug),
  is_curated boolean not null default false,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.music_playlist_tracks (
  playlist_id uuid not null references public.music_playlists(id) on delete cascade,
  track_id uuid not null references public.music_tracks(id) on delete cascade,
  position integer not null default 0,
  primary key (playlist_id, track_id)
);

create table if not exists public.music_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid not null references public.music_tracks(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, track_id)
);

create table if not exists public.music_recently_played (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid not null references public.music_tracks(id) on delete cascade,
  played_at timestamptz not null default now()
);

create index if not exists idx_music_recent_user
  on public.music_recently_played (user_id, played_at desc);

-- Public metadata-only view (omits stream_url so premium streams cannot be bypassed via direct table select)
create or replace view public.music_catalog_tracks
with (security_invoker = false) as
select
  t.id,
  t.title,
  t.artist,
  t.album,
  t.language_code,
  t.category_slug,
  t.provider,
  t.provider_track_id,
  t.artwork_url,
  t.duration_seconds,
  t.license_type,
  t.license_source,
  t.rights_permit_streaming,
  t.rights_permit_commercial,
  t.is_featured,
  t.is_popular,
  t.created_at
from public.music_tracks t
where t.is_published = true
  and t.rights_permit_streaming = true;

-- RLS
alter table public.music_languages enable row level security;
alter table public.music_categories enable row level security;
alter table public.music_tracks enable row level security;
alter table public.music_playlists enable row level security;
alter table public.music_playlist_tracks enable row level security;
alter table public.music_favorites enable row level security;
alter table public.music_recently_played enable row level security;

-- Read-only public config tables
drop policy if exists "Public read music languages" on public.music_languages;
create policy "Public read music languages"
  on public.music_languages for select using (is_active = true);

drop policy if exists "Public read music categories" on public.music_categories;
create policy "Public read music categories"
  on public.music_categories for select using (is_active = true);

-- Direct access to music_tracks blocked for anon/authenticated (must use music_catalog_tracks view or get-music-stream Edge Function)
revoke all on public.music_tracks from anon, authenticated;
grant select on public.music_catalog_tracks to anon, authenticated;

-- Playlists
drop policy if exists "Read curated or own playlists" on public.music_playlists;
create policy "Read curated or own playlists"
  on public.music_playlists for select
  using (is_curated = true or auth.uid() = owner_id);

drop policy if exists "Manage own playlists" on public.music_playlists;
create policy "Manage own playlists"
  on public.music_playlists for all
  using (auth.uid() = owner_id and is_curated = false)
  with check (auth.uid() = owner_id and is_curated = false);

drop policy if exists "Read curated or own playlist tracks" on public.music_playlist_tracks;
create policy "Read curated or own playlist tracks"
  on public.music_playlist_tracks for select
  using (
    exists (
      select 1 from public.music_playlists p
      where p.id = playlist_id
        and (p.is_curated = true or p.owner_id = auth.uid())
    )
  );

drop policy if exists "Manage own playlist tracks" on public.music_playlist_tracks;
create policy "Manage own playlist tracks"
  on public.music_playlist_tracks for all
  using (
    exists (
      select 1 from public.music_playlists p
      where p.id = playlist_id and p.owner_id = auth.uid() and p.is_curated = false
    )
  )
  with check (
    exists (
      select 1 from public.music_playlists p
      where p.id = playlist_id and p.owner_id = auth.uid() and p.is_curated = false
    )
  );

-- Favorites & Recently Played (strict per-user RLS)
drop policy if exists "Manage own music favorites" on public.music_favorites;
create policy "Manage own music favorites"
  on public.music_favorites for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Manage own recently played" on public.music_recently_played;
create policy "Manage own recently played"
  on public.music_recently_played for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Seed reference languages (English FREE; 5 Indic languages PREMIUM)
insert into public.music_languages (code, english_name, native_name, is_premium, sort_order) values
  ('en', 'English', 'English', false, 1),
  ('te', 'Telugu', 'తెలుగు', true, 2),
  ('hi', 'Hindi', 'हिन्दी', true, 3),
  ('ta', 'Tamil', 'தமிழ்', true, 4),
  ('kn', 'Kannada', 'ಕನ್ನಡ', true, 5),
  ('ml', 'Malayalam', 'മലയാളം', true, 6)
on conflict (code) do nothing;

-- Seed 11 categories
insert into public.music_categories (slug, label, sort_order) values
  ('praise-and-worship', 'Praise and Worship', 1),
  ('jesus-songs', 'Jesus Songs', 2),
  ('prayer-songs', 'Prayer Songs', 3),
  ('gospel-songs', 'Gospel Songs', 4),
  ('holy-spirit-songs', 'Holy Spirit Songs', 5),
  ('peace-and-comfort', 'Peace and Comfort', 6),
  ('healing-and-hope', 'Healing and Hope', 7),
  ('thanksgiving', 'Thanksgiving', 8),
  ('christmas', 'Christmas', 9),
  ('easter', 'Easter', 10),
  ('traditional-hymns', 'Traditional Hymns', 11)
on conflict (slug) do nothing;
