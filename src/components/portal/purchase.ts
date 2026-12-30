import type { AiPlanId, AiTerm } from './ai';
import type { Person, PlanId } from './api';
import type { ProxyOrder } from './proxy-pay';

/** A plan someone was opening when the balance ran short. Kept for this tab, because paying leads away from the portal. */
export type Purchase = ({ plan: PlanId; ai?: undefined; proxy?: undefined } | { plan?: undefined; ai: { plan: AiPlanId; name: string; term: AiTerm }; proxy?: undefined } | { plan?: undefined; ai?: undefined; proxy: ProxyWish }) & { seats?: number; /** Light plan: the chosen country. */ region?: string; cents?: number; attempt?: string; topUpId?: string; missingCents?: number; /** The money for it has arrived, so it opens by itself. */ paid?: boolean };
/** A subscription we are to pay for: a new one, or the one with this ID after a pause. At another price it waits for the customer. */
export type ProxyWish = { name: string; usd: number; cents: number } & ({ order: ProxyOrder; resume?: undefined } | { order?: undefined; resume: string });
const KEY = 'metatree-vpn-purchase';
/** Where it goes on. */
export const placeOf = ({ plan, ai, proxy }: Purchase): Record<string, string> => (proxy ? { view: 'proxy-pay' } : ai ? { view: 'ai-seats' } : { view: 'vpn', plan: plan! });

export function keepPurchase(purchase: Purchase) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...purchase, attempt: purchase.attempt ?? crypto.randomUUID(), at: Date.now() })); } catch { /* Without storage only the way back is lost. */ }
}
export function keptPurchase(): Purchase | null {
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as (Purchase & { at: number }) | null;
    // Old intentions must not spend money that was added for something else.
    return kept && Date.now() - kept.at < 2 * 3_600_000 ? kept : null;
  } catch { return null; }
}

/** Only the payment opened for this pending purchase can authorize it. */
export function bindPurchaseTopUp(id: string, attempt?: string) {
  const purchase = keptPurchase();
  if (attempt && purchase?.attempt === attempt && purchase.missingCents && !purchase.paid)
    keepPurchase({ ...purchase, topUpId: id });
}

export function purchaseForTopUp(id: string) {
  const purchase = keptPurchase();
  const missingCents = purchase?.missingCents;
  return purchase && missingCents && purchase.topUpId === id ? { ...purchase, missingCents } : null;
}
export function dropPurchase() {
  try { sessionStorage.removeItem(KEY); } catch { /* Nothing was kept. */ }
}

/** Another account must not go on with it: a plan that was paid for opens by itself. */
export function forgetPurchase() {
  dropPurchase();
  try { sessionStorage.removeItem('metatree-applicant'); } catch { /* Nothing was kept. */ }
}

/** What the portal already knows, so nobody types it again on the contact page. Left out of the address. */
export function keepApplicant(applicant: { email?: string; company?: string }) {
  try { sessionStorage.setItem('metatree-applicant', JSON.stringify(applicant)); } catch { /* Then it is typed again. */ }
}

/** The administrator, while nobody else works here: a single seat can only be for them. */
export function onlyUser(people: Person[] | null): Person | undefined {
  const active = (people ?? []).filter(person => person.status === 'active');
  return active.length === 1 && active[0].role === 'admin' ? active[0] : undefined;
}

/** Buys, then hands the seat over. The purchase counts even if that fails: the seat is there and can still be given by hand. */
export async function buyFor<R>(buy: () => Promise<R>, give?: (bought: R) => Promise<unknown>): Promise<boolean> {
  const bought = await buy();
  if (!give) return false;
  try {
    await give(bought);
    return true;
  } catch { return false; }
}
