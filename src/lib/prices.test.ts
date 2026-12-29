import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cloudMacs, dedicatedQuote, macTrafficRule, priceFrom, sharedVpnQuote } from '../data/enterprise.ts';
import { inCurrency, splitPrices } from './prices.ts';

test('a price is shown in one currency, and the text around it stays', () => {
  assert.equal(inCurrency('Pay A$1,502 / US$979 / ¥6,549, then A$0.46 / US$0.30 / ¥2.00.', 'CNY'), 'Pay ¥6,549, then ¥2.00.');
  assert.deepEqual(splitPrices('No price'), ['No price']);
});
test('every published price can be switched', () => {
  const texts = [
    ...cloudMacs.flatMap(mac => [mac.hourly, mac.starting]),
    ...(['zh', 'en'] as const).flatMap(lang => [sharedVpnQuote(lang), dedicatedQuote(lang), macTrafficRule[lang], ...Object.values(priceFrom).map(price => price[lang])]),
  ];
  for (const text of texts) {
    assert.ok(!/US\$|¥/.test(inCurrency(text, 'AUD')), text);
    assert.ok(!/A\$/.test(inCurrency(text, 'CNY')), text);
  }
});
