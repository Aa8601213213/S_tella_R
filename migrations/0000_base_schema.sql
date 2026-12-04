-- Base schema bootstrap for fresh Supabase / Postgres databases.
--
-- Historically `tella_users` and `tella_pending_action` existed in the
-- original project before numbered migrations (`0001`..`0029`) were added.
-- Running this idempotent migration first allows any fresh Mainnet or local
-- Supabase project to execute `0001` through `0029` cleanly from scratch.

create extension if not exists pgcrypto;

create table if not exists public.tella_users (
  id uuid primary key default gen_random_uuid(),
  whatsapp_number text unique,
  profile_name text,
  onboarding_step text not null default 'awaiting_name'
    check (onboarding_step in ('awaiting_name', 'completed')),
  circle_wallet_id text,
  wallet_address text,
  wallet_status text not null default 'none'
    check (wallet_status in ('none', 'pending', 'active', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tella_users_wallet_address_idx
  on public.tella_users(wallet_address)
  where wallet_address is not null;

create table if not exists public.tella_pending_action (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.tella_users(id) on delete cascade,
  kind text not null
    check (kind in ('send', 'beneficiary_confirm', 'beneficiary_name', 'flow', 'confirm', 'save_beneficiary')),
  payload jsonb not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists tella_pending_action_expires_at_idx
  on public.tella_pending_action(expires_at);

-- Ensure Supabase service_role (including sb_secret_* keys) can access
-- all current and subsequently created tables, sequences, and functions.
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
alter default privileges in schema public grant all privileges on tables to service_role;
alter default privileges in schema public grant all privileges on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
