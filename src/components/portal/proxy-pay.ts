import type { Locale } from '../../config/site';
import type { Offer } from './api';
import { creditFor, priceFor } from './payment.ts';
import type { T } from './text';

export type ProxyProvider = 'claude' | 'chatgpt' | 'gemini' | 'midjourney';
export type ProxyPlan = { id: string; provider: ProxyProvider; name: string; /** What the provider asks for a month, without tax. */ usd: number };
/** What a customer pays a month. The rest after our fee is the most we pay the provider. `cents` is taken from the balance. */
export type ProxyTier = { usd: number; feeUsd: number; allowanceUsd: number; cents: number };
export type ProxyPeriod = {
  number: number;
  state: 'paid' | 'processing' | 'action' | 'done' | 'returned';
  usd: number;
  feeUsd: number;
  allowanceUsd: number;
  cents: number;
  at: string;
  /** Why we need the customer, or why the money went back. */
  reason: string | null;
  paidOn: string | null;
  until: string | null;
  officialUsdCents: number | null;
  returnedCents: number;
};
export type ProxySubscription = {
  id: string;
  provider: ProxyProvider;
  email: string;
  plan: string;
  planName: string;
  planUsd: number;
  country: string;
  state: 'active' | 'paused' | 'ended';
  pausedWhy: 'balance' | 'price' | 'company' | null;
  endedWhy: 'cancelled' | 'returned' | null;
  stoppedAt: string | null;
  autoRenew: boolean;
  cancelAsked: boolean;
  renewsAt: string | null;
  next: ProxyTier;
  /** Newest first. */
  periods: ProxyPeriod[];
};
export type ProxyOverview = {
  open: boolean;
  /** The day the official prices were last compared. */
  checkedOn: string;
  /** What the provider charges less than the allowance goes back to the balance. */
  returnUnused: boolean;
  plans: ProxyPlan[];
  tiers: ProxyTier[];
  /** Where we accept orders for each provider, by ISO code. */
  places: Record<ProxyProvider, string[]>;
  balanceCents: number;
  subscriptions: ProxySubscription[];
};
export type ProxyOrder = { provider: ProxyProvider; usd: number; plan: string; email: string; country: string };
export type ProxyPayActions = {
  buy: (order: ProxyOrder, cents: number) => Promise<unknown>;
  autoRenew: (id: string, on: boolean) => Promise<unknown>;
  cancel: (id: string) => Promise<{ status: 'returned' | 'asked' | 'ended' }>;
  answer: (id: string, change: { email: string; plan: string }) => Promise<unknown>;
  resume: (id: string, usd: number, cents: number) => Promise<unknown>;
};

export const providerName = (provider: ProxyProvider) => ({ claude: 'Claude', chatgpt: 'ChatGPT', gemini: 'Gemini', midjourney: 'Midjourney' })[provider];
export const usd = (value: number) => 'US$' + (Number.isInteger(value) ? value : value.toFixed(2));
// A saved subscription or a new exchange rate can differ from the current
// top-up quote. Never offer a USD payment at a different full-tier price.
export function matchesTier(tier: Pick<ProxyTier, 'usd' | 'cents'>, offer: Pick<Offer, 'currency' | 'rate'>) {
  return offer.currency !== 'USD' || (creditFor(tier.usd * 100, offer.rate) === tier.cents && priceFor(tier.cents, offer.rate) === tier.usd * 100);
}

export function subscriptionTopUp(missing: number, rate: number, minimum: number) {
  // Both the charge and the credit must meet the existing top-up minimum.
  return Math.max(minimum, priceFor(Math.max(missing, minimum), rate));
}

/** These dates are whole days, stored at midnight UTC. In the visitor's own time zone they could show the day before. */
export const calendarDay = (iso: string, lang: Locale) =>
  new Date(iso).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-AU', { dateStyle: 'medium', timeZone: 'UTC' });

export const covers = (tier: Pick<ProxyTier, 'allowanceUsd'>, plan: Pick<ProxyPlan, 'usd'>) => plan.usd <= tier.allowanceUsd;
/** The cheapest tier that pays for the plan. None for a plan that is more than all of them. */
export const tierFor = (tiers: ProxyTier[], price: number) => [...tiers].sort((a, b) => a.usd - b.usd).find(tier => price <= tier.allowanceUsd);

/** The countries of one provider by name. Ordered as people look for them in that language. */
export function placeNames(codes: string[], lang: Locale) {
  const tag = lang === 'zh' ? 'zh-CN' : 'en-AU';
  const names = new Intl.DisplayNames([tag], { type: 'region' });
  return codes.map(code => ({ code, name: names.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name, tag));
}

/** Subscriptions that wait for the customer: a question, a pause, or a renewal the balance does not cover. */
export function waitingFor(subscriptions: ProxySubscription[], balanceCents: number, now = Date.now()) {
  return subscriptions.flatMap((item): { item: ProxySubscription; why: 'action' | 'paused' | 'short' }[] => {
    if (item.state === 'paused') return [{ item, why: 'paused' }];
    if (item.state !== 'active') return [];
    if (item.periods[0]?.state === 'action') return [{ item, why: 'action' }];
    const soon = item.autoRenew && item.renewsAt && Date.parse(item.renewsAt) - now < 7 * 86_400_000;
    return soon && item.next.cents > balanceCents ? [{ item, why: 'short' }] : [];
  });
}

/** One line for a list. */
export function subscriptionState(item: ProxySubscription, lang: Locale, t: T): { text: string; good: boolean } {
  const state = item.periods[0]?.state;
  if (item.state === 'paused') return { text: t('已暂停', 'Paused'), good: false };
  if (item.state === 'ended') return { text: item.endedWhy === 'returned' ? t('已取消，钱已退回', 'Cancelled, money returned') : t('已停止', 'Stopped'), good: false };
  if (state === 'action') return { text: t('需要你处理', 'Needs you'), good: false };
  if (state === 'processing') return { text: t('客服处理中', 'We are paying it'), good: true };
  if (state === 'done' && item.renewsAt) return { text: item.autoRenew ? t(`已代付，${calendarDay(item.renewsAt, lang)} 续订`, `Paid, renews ${calendarDay(item.renewsAt, lang)}`) : t(`已代付，用到 ${calendarDay(item.renewsAt, lang)}`, `Paid, ends ${calendarDay(item.renewsAt, lang)}`), good: true };
  return { text: t('已付款', 'Paid to us'), good: true };
}
