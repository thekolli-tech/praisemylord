-- Praise My Lord — Complete Supabase Schema (Profiles + Subscriptions + Webhooks)
-- Run in your Supabase SQL Editor.

-- 1. User profiles (existing Free/Pro fields + customization)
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

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id and is_pro = false);

drop policy if exists "Users can update own customization" on public.profiles;
create policy "Users can update own customization"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Prevent clients from modifying subscription entitlement fields directly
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

-- 2. Subscriptions table (managed strictly by backend Edge Functions / service role)
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  razorpay_subscription_id text unique,
  razorpay_plan_id text,
  billing_cycle text not null default 'monthly' check (billing_cycle in ('monthly', 'annual')),
  status text not null default 'free' check (
    status in ('free', 'pending', 'active', 'payment_failed', 'expired', 'cancelled')
  ),
  autopay_status text not null default 'not_authorized',
  amount_paise integer,
  currency text not null default 'INR',
  current_start timestamptz,
  current_end timestamptz,
  next_billing_at timestamptz,
  cancel_at_cycle_end boolean not null default false,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_subscriptions_user_id on public.subscriptions (user_id);

alter table public.subscriptions enable row level security;

drop policy if exists "Users can view own subscriptions" on public.subscriptions;
create policy "Users can view own subscriptions"
  on public.subscriptions for select
  using (auth.uid() = user_id);
-- No INSERT/UPDATE/DELETE policies for authenticated/anon: service_role only!

-- 3. Payment transaction history (service_role writes only)
create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  razorpay_payment_id text unique,
  amount_paise integer,
  currency text not null default 'INR',
  status text not null,
  paid_at timestamptz,
  raw_event jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_payment_tx_user_id on public.payment_transactions (user_id);

alter table public.payment_transactions enable row level security;

drop policy if exists "Users can view own payment history" on public.payment_transactions;
create policy "Users can view own payment history"
  on public.payment_transactions for select
  using (auth.uid() = user_id);

-- 4. Webhook idempotency table (prevents duplicate webhook processing)
create table if not exists public.webhook_events (
  event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);

alter table public.webhook_events enable row level security;
-- No policies for anon/authenticated: service_role only!
