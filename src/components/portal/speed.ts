import { sharedVpnRegions } from '../../data/enterprise.ts';
import { vpnRegion, type T } from './text.ts';
import type { Locale } from '../../config/site';

export type SpeedNode = { kind: 'dedicated' | 'shared'; region: string };
/** The part of the server's answer this page uses. `node` is the company VPN this visit comes through, if any. */
export type Speed = { node: SpeedNode | null; nodes: SpeedNode[] };
/** Milliseconds per country; null where nothing came back. Missing while it is being measured. */
export type Latencies = Record<string, number | null>;

/** The data centre each country's VPN servers stand in. It answers a small request itself, so the wait is the real way there and back. */
const centres: Record<string, string> = { singapore: 'ap-southeast-1', japan: 'ap-northeast-1', korea: 'ap-northeast-2', australia: 'ap-southeast-2' };
/** Servers of one country are numbered: japan, japan2. */
export const countryOf = (region: string) => region.replace(/\d+$/, '');

const PINGS = 8;
/** The way to one country and back. Requests carry no headers, or the browser would ask for permission first. */
export async function latencyTo(country: string, load: typeof fetch = fetch): Promise<number | null> {
  const centre = centres[country];
  if (!centre) return null;
  const times: number[] = [];
  for (let n = 0; n < PINGS; n++) {
    const from = performance.now();
    const ok = await load(`https://dynamodb.${centre}.amazonaws.com/ping`, { cache: 'no-store', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(4000) })
      .then(async answer => { await answer.text(); return answer.ok; }, () => false);
    const took = performance.now() - from;
    // The first ones also open the connection.
    if (n < 2) { if (!ok && n === 1) return null; continue; }
    if (ok) times.push(took);
  }
  return times.length > 2 ? median(times) : null;
}
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b), middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

/** The quickest of the four shared countries, once at least two of them answered. */
export function quickest(latencies: Latencies) {
  const known = sharedVpnRegions.filter(country => latencies[country] != null);
  return known.length > 1 ? known.reduce((best, one) => (latencies[one]! < latencies[best]! ? one : best)) : null;
}
export const latencyText = (value: number | null, t: T) => (value === null ? t('没测到', 'No answer') : Math.max(1, Math.round(value)) + t(' 毫秒', ' ms'));
export const nodeName = (node: SpeedNode, lang: Locale) => vpnRegion(countryOf(node.region), lang);
