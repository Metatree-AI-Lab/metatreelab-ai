import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cityName, fastest, latencyText, measure, speedText, type SpeedRow, type SpeedTicket } from './speed.ts';
import { translate } from './text.ts';

const ticket: SpeedTicket = { id: 'a'.repeat(32), node: null, downBytes: 12_000, upBytes: 6_000, downPart: 4_000, upPart: 500 };
const wait = (ms: number) => new Promise(done => setTimeout(done, ms));
type Seen = { url: string; method: string; headers: unknown; bytes: number };
function line({ ping = true, down = true, up = true } = {}) {
  const seen: Seen[] = [];
  const load = (async (url: string, init: RequestInit) => {
    const body = init.body as Blob | undefined;
    seen.push({ url, method: init.method ?? 'GET', headers: init.headers, bytes: body?.size ?? 0 });
    await wait(4);
    if (url.endsWith('ping')) { if (!ping) throw new TypeError('offline'); return new Response(null, { status: 204 }); }
    if (init.method === 'POST') return new Response(null, { status: up ? 204 : 404 });
    if (!down) return new Response(null, { status: 404 });
    const bytes = Number(new URL(url).searchParams.get('bytes'));
    return new Response(new ReadableStream({
      async start(out) { for (let sent = 0; sent < bytes; sent += 1000) { await wait(3); out.enqueue(new Uint8Array(1000)); } out.close(); },
    }));
  }) as unknown as typeof fetch;
  return { load, seen };
}

test('a test measures all three, in order, and stays within what was given', async () => {
  const { load, seen } = line();
  const steps: string[] = [];
  const values = await measure('http://127.0.0.1', ticket, step => steps.push(step), load);
  assert.deepEqual(steps, ['latency', 'down', 'up']);
  assert.ok(values.latencyMs! >= 3 && values.latencyMs! < 500);
  assert.ok(values.downMbps! > 0 && values.upMbps! > 0);
  assert.equal(seen.filter(({ url }) => url.includes('?bytes=4000')).length, 3);
  assert.equal(seen.reduce((sum, { bytes }) => sum + bytes, 0), 6_000);
  // A header would make the browser ask for permission before every request.
  assert.ok(seen.every(({ headers }) => headers === undefined));
});

test('what does not get through is not measured, and never a zero', async () => {
  const values = await measure('http://127.0.0.1', ticket, () => {}, line({ ping: false, down: false, up: false }).load);
  assert.deepEqual(values, { latencyMs: null, downMbps: null, upMbps: null });
  for (const lang of ['zh', 'en'] as const) assert.match(speedText(null, translate(lang)) + latencyText(null, translate(lang)), /^(测不到测不到|Not measuredNot measured)$/);
});

test('the fastest server is only named after two were tested lately', () => {
  const now = Date.parse('2026-12-20T00:00:00Z');
  const japan = { kind: 'shared', region: 'japan' } as const, korea = { kind: 'shared', region: 'korea' } as const, singapore = { kind: 'shared', region: 'singapore' } as const;
  const row = (node: SpeedRow['node'], downMbps: number | null, at = '2026-12-19T00:00:00Z'): SpeedRow => ({ id: at, at, node, country: null, city: null, latencyMs: 1, downMbps, upMbps: 1 });
  const nodes = [japan, korea, singapore];
  assert.equal(fastest({ nodes, tests: [row(japan, 50), row(null, 900)] }, now), null);
  assert.equal(fastest({ nodes, tests: [row(japan, 50), row(korea, 80), row(japan, 500)] }, now), korea);
  assert.equal(fastest({ nodes, tests: [row(japan, 50), row(korea, 80, '2026-10-01T00:00:00Z')] }, now), null);
  assert.equal(fastest({ nodes, tests: [row(japan, 50), row(singapore, null)] }, now), null);
});

test('the city is written in the language of the page', () => {
  assert.equal(cityName({ city: 'Melbourne', country: 'AU' }, 'en'), 'Melbourne, Australia');
  assert.equal(cityName({ city: 'Melbourne', country: 'AU' }, 'zh'), 'Melbourne，澳大利亚');
  assert.equal(cityName({ city: null, country: null }, 'zh'), '—');
});
