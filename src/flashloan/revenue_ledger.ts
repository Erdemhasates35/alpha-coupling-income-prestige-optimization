import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export function getSupabaseAdmin() {
  if (!url || !key) throw new Error('SUPABASE_URL / SERVICE_ROLE_KEY missing');
  return createClient(url, key, { auth: { persistSession: false } });
}

export type LogRow = {
  mode: 'test' | 'live';
  chain_id: number;
  asset: string;
  amount_wei: string | number;
  expected_profit_wei?: string | number;
  net_profit_wei?: string | number;
  gas_used?: number;
  gas_cost_wei?: string | number;
  premium_wei?: string | number;
  status: 'detected' | 'simulated' | 'executed' | 'skipped' | 'failed' | 'reverted';
  tx_hash?: string;
  details?: Record<string, unknown>;
};

export async function insertFlashLog(row: LogRow) {
  const sb = getSupabaseAdmin();
  const { data, error } = await sb.from('flashloan_logs').insert(row).select('id').single();
  if (error) throw error;
  return data?.id as string;
}

export async function insertRevenue(opts: {
  source: 'flashloan' | 'stripe_pro' | 'honeycomb_api' | 'sponsors' | 'other';
  amount_usd: number;
  mode?: 'test' | 'live';
  ref_id?: string;
  note?: string;
}) {
  const sb = getSupabaseAdmin();
  const { error } = await sb.from('revenue_ledger').insert({
    source: opts.source,
    amount_usd: opts.amount_usd,
    mode: opts.mode,
    ref_id: opts.ref_id,
    note: opts.note,
  });
  if (error) throw error;
}
