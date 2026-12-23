-- Run this SQL in your Supabase SQL Editor to set up the profiles table for Praise My Lord.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  is_pro boolean not null default false,
  pro_expires_at timestamptz,
  custom_title text not null default 'Praise My Lord',
  glow_color text not null default '#f5cc78',
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Users can read their own profile
create policy "Users can view own profile"
  on public.profiles
  for select
  using (auth.uid() = id);

-- Users can insert their own profile row on first sign-in (always free by default)
create policy "Users can insert own profile"
  on public.profiles
  for insert
  with check (auth.uid() = id and is_pro = false);

-- Users can update ONLY their customization fields (never is_pro or pro_expires_at!)
create policy "Users can update own customization"
  on public.profiles
  for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Optional trigger to prevent clients from self-upgrading is_pro or pro_expires_at
create or replace function public.protect_subscription_fields()
returns trigger
language plpgsql
security definer
as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.is_pro := old.is_pro;
    new.pro_expires_at := old.pro_expires_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists tr_protect_subscription_fields on public.profiles;
create trigger tr_protect_subscription_fields
  before update on public.profiles
  for each row
  execute function public.protect_subscription_fields();

-- Automatically create a free profile when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, is_pro, pro_expires_at, custom_title, glow_color)
  values (new.id, new.email, false, null, 'Praise My Lord', '#f5cc78')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
