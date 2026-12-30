import assert from 'node:assert/strict';
import { test } from 'node:test';
import { creditFor, nextCheck, paidText, paymentText, priceFor, providerName } from './payment.ts';
import { bindPurchaseTopUp, keepPurchase, keptPurchase, purchaseForTopUp } from './purchase.ts';

test('a payment is asked about often at first, then less, then no more', () => {
  assert.deepEqual([0, 59_000, 60_000, 19 * 60_000, 20 * 60_000].map(nextCheck), [5_000, 5_000, 20_000, 20_000, null]);
});
test('only a paid payment is said to be in the balance', () => {
  const texts = (['pending', 'paid', 'failed', 'review'] as const).map(status => paymentText({ status, amountCents: 5000 }, (_, en) => en, cents => 'A$' + cents / 100));
  assert.deepEqual(texts.map(text => text.includes('has been added')), [false, true, false, false]);
  assert.match(texts[1], /^A\$50 /);
});
test('a payment in another tab is not said to be under way before it is paid', () => {
  const pending = { status: 'pending' as const, amountCents: 0 };
  assert.match(paymentText(pending, (_, en) => en, String, 'airwallex'), /after you pay/);
  assert.match(paymentText(pending, (_, en) => en, String), /confirming your payment/);
});
test('the price in another currency always covers what is missing', () => {
  assert.equal(creditFor(10_000, 0.6519), 15_340);
  for (const rate of [1, 0.6519, 4.3563]) for (const cents of [1, 50, 1900, 7_601, 123_457]) {
    const price = priceFor(cents, rate);
    assert.ok(creditFor(price, rate) >= cents, `${cents} at ${rate}`);
    assert.ok(price === 0 || creditFor(price - 1, rate) < cents, `${cents} at ${rate} is the lowest`);
  }
});
test('the history says what was paid only when that differs', () => {
  const zh = (text: string) => text;
  assert.equal(paidText({ amountCents: 10_000 }, zh), '');
  assert.equal(paidText({ amountCents: 10_000, discountCents: 10_000 }, zh), '实付 A$0.00，优惠 A$100.00');
  assert.equal(paidText({ amountCents: 15_340, paidIn: { currency: 'USD', cents: 10_000 } }, zh), '实付 US$100.00');
});
test('only the payment methods that the account has are named', () => {
  assert.equal(providerName('airwallex', text => text, ['card', 'alipaycn', 'other']), 'Airwallex，支付宝、银行卡');
});

test('a top-up can only resume the intent that started it', t => {
  const storage = new Map<string, string>();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => { storage.set(key, value); },
  } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original);
    else Reflect.deleteProperty(globalThis, 'sessionStorage');
  });
  keepPurchase({ plan: 'team-vpn', seats: 2, cents: 3800, missingCents: 3800 });
  const prior = keptPurchase()!.attempt;
  keepPurchase({ plan: 'light-vpn', region: 'japan', cents: 900, missingCents: 900 });
  bindPurchaseTopUp('first-payment', prior);
  assert.equal(purchaseForTopUp('first-payment'), null);
  bindPurchaseTopUp('second-payment', keptPurchase()!.attempt);
  const resumed = purchaseForTopUp('second-payment');
  assert.equal(resumed?.plan, 'light-vpn');
  assert.equal(resumed?.region, 'japan');
  assert.equal(resumed?.cents, 900);
});
