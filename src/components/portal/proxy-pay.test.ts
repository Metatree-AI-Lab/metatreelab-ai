import assert from 'node:assert/strict';
import { test } from 'node:test';
import { proxyPayActions } from './actions.ts';
import { ApiError, type Entry, type Request } from './api.ts';
import { spending } from './ledger.ts';
import { calendarDay, covers, placeNames, subscriptionState, tierFor, waitingFor, type ProxyPeriod, type ProxySubscription, type ProxyTier } from './proxy-pay.ts';
import { dropPurchase, keepPurchase, keptPurchase, placeOf } from './purchase.ts';
import { describe } from './statement.ts';
import { translate } from './text.ts';

const tiers: ProxyTier[] = [100, 150, 200, 300, 400].map(usd => ({ usd, feeUsd: 60, allowanceUsd: usd - 60, cents: Math.round(usd * 100 / 0.6519) }));
const period = (state: ProxyPeriod['state']) => ({ number: 1, state } as ProxyPeriod);
const item = (change: Partial<ProxySubscription>): ProxySubscription => ({
  id: 'a', provider: 'claude', email: 'me@company.com', plan: 'claude-pro', planName: 'Claude Pro', planUsd: 20, country: 'AU', state: 'active',
  pausedWhy: null, endedWhy: null, stoppedAt: null, autoRenew: true, cancelAsked: false, renewsAt: null, next: tiers[0], periods: [period('paid')], ...change,
});

test('a plan needs a tier that covers it after our fee', () => {
  assert.equal(tierFor(tiers, 20)?.usd, 100);
  // US$100 for the plan is not the US$100 tier: only US$40 of that goes to the provider.
  assert.equal(covers(tiers[0], { usd: 100 }), false);
  assert.equal(tierFor(tiers, 100)?.usd, 200);
  assert.equal(tierFor([...tiers].reverse(), 200)?.usd, 300);
  assert.equal(tierFor(tiers, 500), undefined);
});

test('an order is sent once under one ID, until the server has refused it for certain', async () => {
  const sent: { requestId: string; confirmed: boolean }[] = [];
  const answers = [new ApiError(0), new ApiError(402), undefined];
  const request = (async (_path: string, _method?: string, body?: object) => {
    sent.push(body as typeof sent[0]);
    const answer = answers.shift();
    if (answer) throw answer;
  }) as Request;
  const { buy } = proxyPayActions({ request, requestIds: {}, consented: send => send() });
  const order = { provider: 'claude', usd: 100, plan: 'claude-pro', email: 'me@company.com', country: 'AU' } as const;
  await assert.rejects(buy(order, 15340));
  await assert.rejects(buy(order, 15340));
  await buy(order, 15340);
  assert.equal(sent[0].requestId, sent[1].requestId);
  assert.notEqual(sent[1].requestId, sent[2].requestId);
  assert.ok(sent.every(one => one.confirmed));
});

test('what waits for the customer: a question, a pause and a renewal the balance does not cover', () => {
  const now = Date.parse('2027-01-20T00:00:00Z');
  const renews = item({ periods: [period('done')], renewsAt: '2027-01-25T00:00:00.000Z' });
  const why = (one: ProxySubscription, balance = 0) => waitingFor([one], balance, now)[0]?.why;
  assert.equal(why(item({ periods: [period('action')] })), 'action');
  assert.equal(why(item({ state: 'paused' })), 'paused');
  assert.equal(why(renews, 15339), 'short');
  assert.equal(why(renews, 15340), undefined);
  assert.equal(why({ ...renews, autoRenew: false }), undefined);
  assert.equal(why({ ...renews, renewsAt: '2027-01-28T00:00:00.000Z' }), undefined);
  assert.equal(why(item({ state: 'ended', periods: [period('action')] })), undefined);
});

test('days are shown as they were entered, in every time zone', () => {
  assert.match(calendarDay('2027-01-25T00:00:00.000Z', 'en'), /25/);
  assert.match(subscriptionState(item({ periods: [period('done')], renewsAt: '2027-01-25T00:00:00.000Z' }), 'zh', translate('zh')).text, /1月25日 续订/);
});

test('countries have a name in both languages', () => {
  assert.deepEqual(placeNames(['SG', 'AU'], 'en'), [{ code: 'AU', name: 'Australia' }, { code: 'SG', name: 'Singapore' }]);
  assert.equal(placeNames(['AU'], 'zh')[0].name, '澳大利亚');
});

test('the order is still there after topping up', () => {
  const kept = new Map<string, string>();
  Object.assign(globalThis, { sessionStorage: { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value), removeItem: (key: string) => kept.delete(key) } });
  const order = { provider: 'chatgpt', usd: 200, plan: 'chatgpt-pro-100', email: 'me@company.com', country: 'NZ' } as const;
  keepPurchase({ proxy: { name: 'ChatGPT Pro 100', usd: 200, cents: 30680, order }, missingCents: 680 });
  assert.deepEqual(keptPurchase()?.proxy?.order, order);
  assert.deepEqual(placeOf(keptPurchase()!), { view: 'proxy-pay' });
  dropPurchase();
  assert.equal(keptPurchase(), null);
});

test('the charge has its own name and filter in the records', () => {
  const entry = { id: '1', kind: 'charge', item: 'proxy-subscription', amountCents: -15340, balanceAfterCents: 0, at: '2027-01-01T00:00:00.000Z' } as Entry;
  assert.equal(describe(entry, 'zh').product, '代付订阅');
  assert.equal(describe(entry, 'en').product, 'Subscription payment');
  assert.equal(spending([entry], 'proxy-pay').length, 1);
  assert.equal(spending([entry], 'ai').length, 0);
});

test('five tiers use the smallest sufficient charge, including the payment minimum', async () => {
  const { matchesTier, subscriptionTopUp } = await import('./proxy-pay.ts');
  const { creditFor } = await import('./payment.ts');
  const full = [15340, 23010, 30680, 46019, 61359];
  const cny = [66824, 100237, 133650, 200471, 267297];
  for (const [i, tier] of tiers.entries()) {
    assert.equal(tier.cents, full[i]);
    assert.ok(matchesTier(tier, { currency: 'USD', rate: 0.6519 }));
    assert.ok(!matchesTier(tier, { currency: 'USD', rate: 0.65 }));
    assert.equal(subscriptionTopUp(tier.cents, 0.6519, 50), tier.usd * 100);
    assert.equal(subscriptionTopUp(tier.cents, 4.3563, 50), cny[i]);
    for (const rate of [1, 0.6519, 4.3563]) {
      for (let gap = 1; gap <= tier.cents; gap++) {
        const pay = subscriptionTopUp(gap, rate, 50);
        assert.ok(pay >= 50 && creditFor(pay, rate) >= Math.max(50, gap));
        assert.ok(pay === 50 || creditFor(pay - 1, rate) < Math.max(50, gap));
      }
    }
  }
});
