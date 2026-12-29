import type { Locale } from '../../config/site';
import { nameOf, translate, vpnRegion, type T } from './text.ts';

export type SpeedNode = { kind: 'dedicated' | 'shared'; region: string };
export type SpeedValues = { latencyMs: number | null; downMbps: number | null; upMbps: number | null };
/** `node` is null without the company's VPN. The city comes from the IP address, and only then. */
export type SpeedRow = SpeedValues & { id: string; at: string; node: SpeedNode | null; country: string | null; city: string | null };
export type SpeedTeamRow = SpeedRow & { userId: string; name: string | null; tests: number };
export type Speed = {
  place: string; node: SpeedNode | null; left: number;
  limits: { perDay: number; everySeconds: number; megabytes: number };
  nodes: SpeedNode[]; tests: SpeedRow[];
  /** Administrators only: the last result per person and server. */
  team?: SpeedTeamRow[];
};
export type SpeedTicket = { id: string; node: SpeedNode | null; downBytes: number; upBytes: number; downPart: number; upPart: number };
export type SpeedStep = 'latency' | 'down' | 'up';

const PINGS = 8;
const SECONDS = 8;
const LANES = 3;

/**
 * Measures the way to the test point. What does not get through stays null; nothing is estimated.
 * The requests carry no headers, or the browser would ask for permission first and that would be measured as well.
 */
export async function measure(base: string, ticket: SpeedTicket, onStep: (step: SpeedStep) => void, load: typeof fetch = fetch): Promise<SpeedValues> {
  const url = base + '/business/speed-transfer/';
  const plain = { cache: 'no-store', credentials: 'omit', redirect: 'error' } as const;

  onStep('latency');
  const times: number[] = [];
  for (let n = 0; n < PINGS; n++) {
    const from = performance.now();
    const ok = await load(url + 'ping', { ...plain, signal: AbortSignal.timeout(3000) }).then(answer => answer.ok, () => false);
    // The first ones also open the connection.
    if (ok && n > 1) times.push(performance.now() - from);
  }

  onStep('down');
  let downMbps: number | null = null;
  {
    let first = 0, last = 0, bytes = 0;
    const signal = AbortSignal.timeout(SECONDS * 1000);
    const parts = Array.from({ length: Math.floor(ticket.downBytes / ticket.downPart) });
    await Promise.all(parts.map(async () => {
      try {
        const answer = await load(`${url}${ticket.id}?bytes=${ticket.downPart}`, { ...plain, signal });
        if (!answer.ok || !answer.body) return;
        const reader = answer.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          last = performance.now();
          // Counting starts with the first piece, so waiting for it is not taken for a slow line.
          if (first) bytes += value.length; else first = last;
        }
      } catch { /* Time is up, or the line broke. What came through until then counts. */ }
    }));
    downMbps = mbps(bytes, last - first);
  }

  onStep('up');
  let upMbps: number | null = null;
  {
    const body = new Uint8Array(ticket.upPart);
    for (let at = 0; at < body.length; at += 65_536) crypto.getRandomValues(body.subarray(at, at + 65_536));
    const from = performance.now();
    const until = from + SECONDS * 1000;
    const signal = AbortSignal.timeout(SECONDS * 1500);
    let last = 0, bytes = 0, left = Math.floor(ticket.upBytes / ticket.upPart);
    await Promise.all(Array.from({ length: LANES }, async () => {
      while (left > 0 && performance.now() < until) {
        left--;
        // Without a type there is no permission request in front of it.
        const ok = await load(url + ticket.id, { ...plain, method: 'POST', body: new Blob([body]), signal }).then(answer => answer.ok, () => false);
        if (!ok) return;
        last = performance.now();
        bytes += body.length;
      }
    }));
    upMbps = mbps(bytes, last - from);
  }
  return { latencyMs: times.length > 2 ? median(times) : null, downMbps, upMbps };
}
const mbps = (bytes: number, ms: number) => (bytes && ms > 0 ? (bytes * 8) / 1000 / ms : null);
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b), middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

export const sameNode = (a: SpeedNode | null, b: SpeedNode | null) => a?.kind === b?.kind && a?.region === b?.region;
/** Newest first, as the server sends them. */
export const lastOn = (tests: SpeedRow[], node: SpeedNode | null) => tests.find(test => sameNode(test.node, node));

const MONTH = 30 * 86_400_000;
/** The server with the fastest download among those this person tested lately; nothing with fewer than two to compare. */
export function fastest({ nodes, tests }: Pick<Speed, 'nodes' | 'tests'>, now = Date.now()) {
  const known = nodes.map(node => ({ node, test: lastOn(tests, node) }))
    .filter(({ test }) => test?.downMbps != null && now - Date.parse(test.at) < MONTH);
  return known.length > 1 ? known.reduce((best, one) => (one.test!.downMbps! > best.test!.downMbps! ? one : best)).node : null;
}

export function nodeName(node: SpeedNode | null, lang: Locale) {
  const t = translate(lang);
  if (!node) return t('没走公司的 VPN', 'Not on the company VPN');
  return `${vpnRegion(node.region, lang)} · ${node.kind === 'dedicated' ? t('企业专属 VPN', 'Dedicated VPN') : t('基础 VPN', 'Basic VPN')}`;
}
export const placeName = (place: string, t: T) => nameOf({ sydney: t('澳大利亚悉尼', 'Sydney, Australia') }, place, place);
export function cityName({ city, country }: Pick<SpeedRow, 'city' | 'country'>, lang: Locale) {
  const land = country && new Intl.DisplayNames([lang === 'zh' ? 'zh-CN' : 'en-AU'], { type: 'region', fallback: 'code' }).of(country);
  return [city, land].filter(Boolean).join(lang === 'zh' ? '，' : ', ') || '—';
}
export const speedText = (value: number | null, t: T) => (value === null ? t('测不到', 'Not measured') : (value < 10 ? value.toFixed(1) : Math.round(value)) + ' Mbps');
export const latencyText = (value: number | null, t: T) => (value === null ? t('测不到', 'Not measured') : Math.round(value) + t(' 毫秒', ' ms'));

export function speedErrors(t: T): Record<string, string> {
  return {
    SPEED_BUSY: t('现在测速的人比较多，请过一分钟再试。', 'Several people are testing right now. Try again in a minute.'),
    SPEED_TOO_SOON: t('两次测速之间要隔 20 秒，请等一下再测。', 'Leave 20 seconds between two tests, then try again.'),
    SPEED_USED_UP: t('今天的测速次数用完了，请明天再测。', 'You have used all of today’s tests. Try again tomorrow.'),
    SPEED_COMPANY_USED_UP: t('今天测速的总次数用完了，请明天再测。', 'All tests for today have been used. Try again tomorrow.'),
    SPEED_CONNECTION_CHANGED: t('测速时网络连接变了，这次结果不算，请重新测。', 'Your connection changed during the test, so the result was not kept. Please test again.'),
  };
}
