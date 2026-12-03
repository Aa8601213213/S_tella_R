-- Track the on-chain TellaPolicyContract hold_id alongside Postgres held sends
-- so /api/cron/release-holds and panic-freeze cancellation can reconcile
-- on-chain timelocked escrows cleanly.
--
-- Apply via: psql "$SUPABASE_DATABASE_URL" -f migrations/0029_onchain_policy_hold_id.sql

alter table public.tella_held_send
  add column if not exists onchain_hold_id bigint;

create index if not exists tella_held_send_onchain_hold_idx
  on public.tella_held_send (onchain_hold_id)
  where onchain_hold_id is not null;
