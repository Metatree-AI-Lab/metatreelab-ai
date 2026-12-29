import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leftOf, seen, type AiOwn, type Usage } from './ai.ts';
import type { Entry } from './api.ts';
import { spending } from './ledger.ts';
import { describe } from './statement.ts';
import { group, lastDays, linesOf, sorted, usageCsv, alertText, activityText } from './usage.ts';

const people = [
  { id: 'a', name: 'Ann', email: 'ann@north.example' }, { id: 'b', name: '', email: 'ben@north.example' },
] as Usage['people'];
const usage: Pick<Usage, 'ai' | 'macs' | 'vpn'> = {
  ai: [
    { userId: 'a', day: '2026-12-01', model: 'GPT-6 Luna', from: 'portal', requests: 3, credits: 900 },
    { userId: 'a', day: '2026-12-01', model: 'GPT-6 Luna', from: 'key', requests: 1, credits: 100 },
    { userId: 'b', day: '2026-12-02', model: 'GPT Image 2', from: 'portal', requests: 1, credits: 40000 },
  ],
  macs: [{ id: 'm', userId: null, mac: 'M4', region: null, state: 'stopped', startedAt: new Date(2026, 11, 3, 9).toISOString(), endedAt: null, usedMinutes: 50, chargedMinutes: 60, trafficBytes: 2e9 }],
  vpn: [{ day: '2026-12-02', region: 'sydney', inbound: 1e9, outbound: 5e8 }],
};

test('usage adds up the same however it is grouped', () => {
  const lines = linesOf(usage, 'en');
  assert.equal(new Set(lines.map(line => line.key)).size, lines.length);
  for (const by of ['none', 'person', 'service', 'day'] as const) {
    const total = group(lines, by).reduce((sum, line) => [sum[0] + line.credits, sum[1] + line.minutes, sum[2] + line.bytes], [0, 0, 0]);
    assert.deepEqual(total, [41000, 60, 3.5e9], by);
  }
  // Company VPN data and the runs of a deleted employee are never put on somebody's line.
  assert.deepEqual(group(lines, 'person').map(line => line.key).sort(), ['a', 'b', 'company', 'gone']);
  assert.equal(sorted(lines, 'credits', false)[0].userId, 'b');
  assert.equal(sorted(lines, 'day', true)[0].day, '2026-12-01');
});

test('the export names people, and the VPN as the whole company', () => {
  const rows = usageCsv(linesOf(usage, 'en'), people, 'en').trim().split('\n');
  assert.equal(rows.length, 6);
  assert.ok(rows.some(row => row.includes('Whole company') && row.includes('1.5')));
  assert.ok(rows.some(row => row.includes('ben@north.example') && row.includes('40000')));
  assert.ok(rows.some(row => row.includes('Deleted employee')));
});

test('a range covers the days asked for', () => {
  const { from, to } = lastDays(7, new Date(2026, 2, 3, 0, 5));
  assert.deepEqual([from, to], ['2026-02-25', '2026-03-03']);
});

test('what is left is the smaller of the seat and the personal limit', () => {
  const own = { credits: 1000, used: 400, limit: null, ownUsed: 300 } as AiOwn;
  assert.equal(leftOf(own), 600);
  assert.equal(leftOf({ ...own, limit: 500 }), 200);
  assert.equal(leftOf({ ...own, limit: 200 }), 0);
});

test('English texts have no Chinese in them and unknown kinds get a general name', () => {
  const texts = [
    ...['ai-credits', 'ai-spike', 'vpn-spike', 'ai-seat-idle', 'ai-seat-free', 'vpn-seat-idle', 'ai-key-refused', 'later'].map(kind => alertText({ kind, userId: 'a', value: 80, region: 'sydney', plan: 'team-vpn' }, people, 'en')),
    ...['user-added', 'vpn-invited', 'ai-bought', 'ai-assigned', 'ai-freed', 'ai-limit', 'ai-renewal', 'later'].map(action => activityText({ id: '1', by: 'Ann', action, target: null, facts: { plan: 'plus', seats: 1, credits: null, from: 5 }, at: '' }, 'en')),
    ...Object.values(seen('en')).flat(), ...Object.values(seen('en', true)).flat(),
  ];
  for (const text of texts) assert.doesNotMatch(text, /[\u3400-\u9fff]|undefined|NaN/, text);
  assert.equal(alertText({ kind: 'later', value: 1 }, people, 'en'), 'Some usage needs a look');
});

test('AI seats show as their own kind of spending', () => {
  const entry: Entry = { id: '1', item: 'ai-membership', kind: 'charge', amountCents: -5460, balanceAfterCents: 0, quantity: 1, at: new Date(2026, 11, 2).toISOString() };
  assert.equal(spending([entry], 'ai', '2026-12').length, 1);
  assert.equal(spending([entry], 'vpn', '2026-12').length, 0);
  assert.deepEqual([describe(entry, 'en').product, describe(entry, 'en').unit], ['AI membership', 'seat']);
});
