import { runCycle } from '../../src/flashloan/dual_mode_engine';

export const config = { runtime: 'edge' };

export default async function handler(req: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 });
  }
  try {
    const result = await runCycle();
    return Response.json({ ok: true, ...result, ts: new Date().toISOString() });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'error';
    return Response.json({ ok: false, error: msg }, { status: 500 });
  }
}
