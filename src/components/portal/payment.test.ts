import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextCheck, paymentText } from './payment.ts';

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
