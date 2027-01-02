-- Production schema: flashloan + revenue ledger (min cost, max observability)
create extension if not exists "pgcrypto";

create table if not exists public.flashloan_logs (
  id uuid primary key default gen_random_uuid(),
  mode text not null check (mode in ('test','live')),
  chain_id int not null default 42161,
  asset text not null,
  amount_wei numeric not null,
  expected_profit_wei numeric,
  net_profit_wei numeric,
  gas_used bigint,
  gas_cost_wei numeric,
  premium_wei numeric,
  status text not null check (status in ('detected','simulated','executed','skipped','failed','reverted')),
  tx_hash text,
  details jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_flashloan_logs_created on public.flashloan_logs (created_at desc);
create index if not exists idx_flashloan_logs_mode_status on public.flashloan_logs (mode, status);

create table if not exists public.revenue_ledger (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('flashloan','stripe_pro','honeycomb_api','sponsors','other')),
  amount_usd numeric not null,
  currency text not null default 'USD',
  mode text check (mode in ('test','live')),
  ref_id uuid,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_revenue_ledger_created on public.revenue_ledger (created_at desc);

alter table public.flashloan_logs enable row level security;
alter table public.revenue_ledger enable row level security;

-- Service role full (edge/cron); public read optional later for prestige dashboard
drop policy if exists "service_role_flashloan" on public.flashloan_logs;
create policy "service_role_flashloan" on public.flashloan_logs for all using (true) with check (true);

drop policy if exists "service_role_revenue" on public.revenue_ledger;
create policy "service_role_revenue" on public.revenue_ledger for all using (true) with check (true);
