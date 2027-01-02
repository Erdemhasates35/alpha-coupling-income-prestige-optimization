/** Dual-mode switch: TEST (sim only) | LIVE (execute path open) */
export type FlashMode = 'test' | 'live';

export function getFlashMode(): FlashMode {
  const m = (process.env.FLASHLOAN_MODE || 'test').toLowerCase();
  return m === 'live' ? 'live' : 'test';
}

export function isLive(): boolean {
  return getFlashMode() === 'live';
}

export const MIN_PROFIT_USD = Number(process.env.MIN_PROFIT_USD || '2');
export const CHAIN_ID = Number(process.env.CHAIN_ID || '42161'); // Arbitrum default
export const FLASH_ASSET = process.env.FLASH_ASSET || 'USDC';
