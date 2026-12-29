import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countryOf, latencyText, latencyTo, quickest } from './speed.ts';
import { translate } from './text.ts';

const wait = (ms: number) => new Promise(done => setTimeout(done, ms));
const line = (answers: (n: number) => boolean) => {
  const seen: { url: string; init: RequestInit }[] = [];
  const load = (async (url: string, init: RequestInit) => {
    seen.push({ url, init });
    await wait(5);
    if (!answers(seen.length)) throw new TypeError('offline');
    return new Response('healthy');
  }) as unknown as typeof fetch;
  return { load, seen };
};

test('each country is measured at the data centre its servers stand in, without extra headers', async () => {
  for (const [country, centre] of [['singapore', 'ap-southeast-1'], ['japan', 'ap-northeast-1'], ['korea', 'ap-northeast-2'], ['australia', 'ap-southeast-2']]) {
    const { load, seen } = line(() => true);
    const ms = await latencyTo(country, load);
    assert.ok(ms! >= 4 && ms! < 200, String(ms));
    assert.ok(seen.every(({ url, init }) => new URL(url).hostname.includes(`.${centre}.`) && !init.headers && init.credentials === 'omit'));
  }
});

test('what does not answer stays empty, and nothing is made up', async () => {
  const silent = line(() => false);
  assert.equal(await latencyTo('japan', silent.load), null);
  assert.equal(silent.seen.length, 2, 'an unreachable country is not asked again and again');
  assert.equal(await latencyTo('japan', line(n => n < 5).load), null, 'two answers are too few');
  const nowhere = line(() => true);
  assert.equal(await latencyTo('mars', nowhere.load), null);
  assert.equal(nowhere.seen.length, 0);
});

test('the quickest country needs at least two to compare', () => {
  assert.equal(quickest({ singapore: 90, japan: 120, korea: null }), 'singapore');
  assert.equal(quickest({ singapore: 90, japan: null }), null);
  assert.equal(quickest({}), null);
});

test('numbers and names as shown', () => {
  const zh = translate('zh');
  assert.equal(latencyText(null, zh), '没测到');
  assert.equal(latencyText(87.6, zh), '88 毫秒');
  assert.equal(countryOf('japan2'), 'japan');
});
