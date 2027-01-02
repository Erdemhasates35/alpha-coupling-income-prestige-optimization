/**
 * Dual-mode Flashloan opportunity engine
 * TEST: detect + simulate + log (no on-chain tx)
 * LIVE: detect + simulate + execute if profitable (requires signer + contract)
 */
import { getFlashMode, isLive, MIN_PROFIT_USD, CHAIN_ID, FLASH_ASSET } from './mode';
import { insertFlashLog, insertRevenue } from './revenue_ledger';

export type Opportunity = {
  asset: string;
  amountWei: string;
  expectedProfitUsd: number;
  expectedProfitWei: string;
  gasEstimateUsd: number;
  premiumUsd: number;
  route: string;
};

/** Stub opportunity scanner — replace with The Graph / RPC / DEX quoter */
export async function scanOpportunities(): Promise<Opportunity[]> {
  // Production: bind real quoter (Uniswap V3 / Balancer) + Aave liquidity
  const demo: Opportunity = {
    asset: FLASH_ASSET,
    amountWei: '10000000000', // 10k USDC 6dec example
    expectedProfitUsd: 4.2,
    expectedProfitWei: '4200000',
    gasEstimateUsd: 0.08,
    premiumUsd: 5, // 0.05% of 10k
    route: 'Aave->UniV3->Aave',
  };
  return [demo];
}

function netAfterCosts(o: Opportunity): number {
  return o.expectedProfitUsd - o.gasEstimateUsd - o.premiumUsd;
}

export async function runCycle(): Promise<{ mode: string; processed: number; executed: number }> {
  const mode = getFlashMode();
  const opps = await scanOpportunities();
  let executed = 0;

  for (const o of opps) {
    const net = netAfterCosts(o);
    if (net < MIN_PROFIT_USD) {
      await insertFlashLog({
        mode,
        chain_id: CHAIN_ID,
        asset: o.asset,
        amount_wei: o.amountWei,
        expected_profit_wei: o.expectedProfitWei,
        status: 'skipped',
        details: { reason: 'below_min_profit', net, min: MIN_PROFIT_USD, route: o.route },
      });
      continue;
    }

    // Always simulate first
    await insertFlashLog({
      mode,
      chain_id: CHAIN_ID,
      asset: o.asset,
      amount_wei: o.amountWei,
      expected_profit_wei: o.expectedProfitWei,
      status: 'simulated',
      details: { net, route: o.route, gasEstimateUsd: o.gasEstimateUsd, premiumUsd: o.premiumUsd },
    });

    if (!isLive()) {
      // TEST mode: record synthetic revenue for prestige metrics only
      await insertRevenue({
        source: 'flashloan',
        amount_usd: net,
        mode: 'test',
        note: 'simulated_cycle',
      });
      continue;
    }

    // LIVE path — requires external signer + contract (not embedded here)
    const liveEnabled = process.env.LIVE_EXECUTE === '1';
    if (!liveEnabled) {
      await insertFlashLog({
        mode: 'live',
        chain_id: CHAIN_ID,
        asset: o.asset,
        amount_wei: o.amountWei,
        status: 'skipped',
        details: { reason: 'LIVE_EXECUTE not set to 1' },
      });
      continue;
    }

    // Placeholder execute hook — wire to off-chain signer service
    const txHash = await executeViaSigner(o);
    if (txHash) {
      executed += 1;
      const id = await insertFlashLog({
        mode: 'live',
        chain_id: CHAIN_ID,
        asset: o.asset,
        amount_wei: o.amountWei,
        net_profit_wei: o.expectedProfitWei,
        status: 'executed',
        tx_hash: txHash,
        details: { net, route: o.route },
      });
      await insertRevenue({
        source: 'flashloan',
        amount_usd: net,
        mode: 'live',
        ref_id: id,
        note: 'onchain_execution',
      });
    } else {
      await insertFlashLog({
        mode: 'live',
        chain_id: CHAIN_ID,
        asset: o.asset,
        amount_wei: o.amountWei,
        status: 'failed',
        details: { reason: 'signer_or_rpc_failed' },
      });
    }
  }

  return { mode, processed: opps.length, executed };
}

async function executeViaSigner(_o: Opportunity): Promise<string | null> {
  const endpoint = process.env.SIGNER_SERVICE_URL;
  if (!endpoint) return null;
  // POST opportunity to private signer; returns tx hash
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.SIGNER_TOKEN || ''}` },
      body: JSON.stringify(_o),
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { txHash?: string };
    return j.txHash || null;
  } catch {
    return null;
  }
}
