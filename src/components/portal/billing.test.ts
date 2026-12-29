import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchFile, type BillingDocument, type Entry, type MacRun, type PaymentRequest } from './api.ts';
import { amountIn, countries, documentName, fileName, isOpen } from './billing.ts';
import { barelyUsed } from './hours.ts';
import { describe } from './statement.ts';

const statement = { kind: 'statement', number: 'ST-000001', month: '2026-12', gstCents: null } as BillingDocument;

test('files get a name people recognise, in the language of the page', () => {
  assert.equal(fileName(statement, 'csv', 'zh'), '月结单 ST-000001 2026-12.csv');
  assert.equal(fileName({ ...statement, kind: 'receipt', number: 'INV-000001', month: null }, 'pdf', 'en'), 'Receipt INV-000001.pdf');
  assert.equal(documentName({ kind: 'statement', gstCents: 100 }, 'en'), 'Tax invoice and monthly statement');
  assert.equal(documentName({ kind: 'later' as BillingDocument['kind'], gstCents: null }, 'en'), 'Other document');
});

test('money asked for is shown in its own currency', () => {
  assert.deepEqual([amountIn(123_456, 'USD'), amountIn(100, 'AUD'), amountIn(100, 'JPY')], ['US$1,234.56', 'A$1.00', 'JPY 1.00']);
  assert.deepEqual((['open', 'part-paid', 'paid', 'expired'] as const).map(status => isOpen({ status } as PaymentRequest)), [true, true, false, false]);
});

test('every country has a name in both languages', () => {
  for (const lang of ['zh', 'en'] as const) assert.deepEqual(countries(lang).filter(({ code, name }) => code === name), []);
  for (const { name } of countries('en')) assert.doesNotMatch(name, /[\u4e00-\u9fff]/);
});

test('a returned top-up and one that came back are told apart', () => {
  const entry = { kind: 'reversal', item: 'top-up' } as Entry;
  assert.equal(describe({ ...entry, amountCents: -1 }, 'zh').type, '充值撤回');
  assert.equal(describe({ ...entry, amountCents: 1 }, 'en').type, 'Top-up restored');
  assert.equal(describe({ ...entry, item: 'cloud-mac-hours', amountCents: 1 }, 'zh').type, '退回余额');
});

test('a Mac by the month is suggested only after days of little use', () => {
  const hour = 3_600_000, now = Date.parse('2026-12-29T00:00:00Z');
  const run = (days: number, used: number) => ({ state: 'paused', startedAt: new Date(now - days * 24 * hour).toISOString(), usedMinutes: used * 60 }) as MacRun;
  assert.equal(barelyUsed(run(1.9, 1), 8, now), false);
  assert.equal(barelyUsed(run(2, 15), 8, now), true);
  assert.equal(barelyUsed(run(2, 16), 8, now), false);
  assert.equal(barelyUsed({ state: 'starting' } as MacRun, 8, now), false);
});

test('a file is fetched with the sign-in, and a refusal keeps its reason', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('%PDF'));
  assert.equal(await (await fetchFile('https://x.test/a', 'token')).text(), '%PDF');
  assert.deepEqual((fetch.mock.calls[0].arguments as unknown as [string, RequestInit])[1].headers, { Authorization: 'Bearer token' });
  fetch.mock.mockImplementation(async () => Response.json({ message: 'FILE_NOT_READY' }, { status: 503 }));
  await assert.rejects(fetchFile('https://x.test/a', 'token'), { status: 503, code: 'FILE_NOT_READY' });
  fetch.mock.mockImplementation(async () => { throw new TypeError('offline'); });
  await assert.rejects(fetchFile('https://x.test/a', 'token'), { status: 0 });
});
