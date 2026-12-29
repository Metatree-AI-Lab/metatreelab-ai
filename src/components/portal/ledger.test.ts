import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Entry, MacModel, MacRun, Macs } from './api.ts';
import { Ledger, monthOf, recentMonths, spending, spentCents, toCsv } from './ledger.ts';
import { cheaperHours, heldUntil, hoursCents, pauseEnds, runEnd, usedMinutes } from './hours.ts';

const at = (year: number, month: number, day: number) => new Date(year, month - 1, day, 12).toISOString();
/** Oldest first here; newest first in the result, as the server returns them. */
function history(changes: [Entry['item'], Entry['kind'], number, string][]) {
  let balanceAfterCents = 0;
  return changes.map(([item, kind, amountCents, time], i): Entry => {
    balanceAfterCents += amountCents;
    return { id: String(i).padStart(24, '0'), item, kind, amountCents, balanceAfterCents, at: time };
  }).reverse();
}
const source = { entries: [] as Entry[], reads: 0 };
async function page(before?: string) {
  source.reads++;
  const rest = before ? source.entries.filter(entry => entry.id < before) : source.entries;
  return { balanceCents: source.entries[0]?.balanceAfterCents ?? 0, more: rest.length > 2, entries: rest.slice(0, 2), topUp: null };
}
const all = history([
  ['top-up', 'topup', 100000, at(2026, 10, 30)],
  ['team-vpn', 'charge', -3800, at(2026, 10, 31)],
  ['dedicated-vpn', 'charge', -30600, at(2026, 11, 1)],
  ['cloud-mac-hours', 'charge', -9100, at(2026, 11, 2)],
  ['cloud-mac-hours', 'reversal', 9100, at(2026, 11, 2)],
  ['cloud-mac-hours', 'charge', -60700, at(2026, 11, 3)],
  ['top-up', 'topup', 5000, at(2026, 12, 1)],
  ['cloud-mac-hours', 'charge', -379, at(2026, 12, 2)],
]);

test('spending leaves out top-ups and subtracts returned charges', () => {
  assert.equal(spentCents(spending(all, 'mac', '2026-11')), 60700);
  assert.equal(spentCents(spending(all, 'vpn', '2026-11')), 30600);
  assert.equal(spentCents(spending(all, 'all')), 3800 + 30600 + 60700 + 379);
  assert.ok(Object.is(spentCents([]), 0));
});

test('a month is complete only once an older entry has been read', async () => {
  Object.assign(source, { entries: all, reads: 0 });
  const ledger = new Ledger(page);
  await ledger.refresh();
  assert.equal(ledger.covers('2026-12'), false);
  await ledger.loadUntil(() => ledger.covers('2026-12'));
  assert.equal(source.reads, 2);
  await ledger.loadUntil(() => ledger.covers());
  assert.deepEqual(ledger.entries, all);
});

test('a refresh adds every new entry once, also across pages and next to older reads', async () => {
  Object.assign(source, { entries: all.slice(5), reads: 0 });
  const ledger = new Ledger(page);
  await ledger.refresh();
  source.entries = all;
  await Promise.all([ledger.refresh(), ledger.loadUntil(() => ledger.covers()), ledger.refresh()]);
  assert.deepEqual(ledger.entries, all);
  assert.equal(ledger.balanceCents, all[0].balanceAfterCents);
});

test('a failed page does not lose or repeat entries', async () => {
  source.entries = all;
  let fail = false;
  const ledger = new Ledger(before => (fail ? Promise.reject(new Error('offline')) : page(before)));
  await ledger.refresh();
  fail = true;
  await assert.rejects(ledger.loadUntil(() => ledger.covers()));
  assert.equal(ledger.covers(), false);
  fail = false;
  await ledger.loadUntil(() => ledger.covers());
  assert.deepEqual(ledger.entries, all);
});

test('months go back over a new year', () => {
  assert.deepEqual(recentMonths(3, new Date(2027, 0, 31)), ['2027-01', '2026-12', '2026-11']);
  assert.equal(monthOf(new Date(2026, 0, 1)), '2026-01');
});

test('CSV keeps numbers, quotes text and never runs a formula', () => {
  assert.equal(toCsv([['a,"b"', -9.5, '=1+1']]), '\ufeff"a,""b""",-9.5,\'=1+1\r\n');
});

const steps = (high: boolean) => [160, 360, 720].map((hours, i) => ({ hours, percent: high ? 95 : [95, 92, 88][i] }));
const model = (id: string, dayCents: number, high = false): MacModel => ({ id, region: 'us', name: id, hourCents: 0, dayCents, discounts: steps(high) });
test('hour prices match the published table', () => {
  const table: [number, boolean, number[]][] = [
    [106, false, [106, 672, 1463, 2799]], [152, false, [152, 963, 2098, 4013]], [198, false, [198, 1254, 2733, 5228]],
    [260, false, [260, 1647, 3588, 6864]], [91, false, [91, 577, 1256, 2403]], [122, false, [122, 773, 1684, 3221]],
    [168, false, [168, 1064, 2319, 4436]], [597, true, [597, 3781, 8508, 17015]], [751, true, [751, 4757, 10702, 21404]],
    [1502, true, [1502, 9513, 21404, 42807]],
  ];
  for (const [daily, high, expected] of table)
    assert.deepEqual([24, 160, 360, 720].map(hours => hoursCents(model('m', daily * 100, high), hours) / 100), expected);
});

test('pauses are left out of the time used', () => {
  const hour = 3_600_000, start = Date.parse(at(2026, 12, 1));
  const iso = (hours: number) => new Date(start + hours * hour).toISOString();
  const run = { state: 'running', startedAt: iso(0) } as MacRun;
  assert.equal(usedMinutes(run, start + 2 * hour), 120);
  assert.equal(usedMinutes({ ...run, usedMinutes: 150, resumedAt: iso(20) }, start + 21 * hour), 210);
  assert.equal(usedMinutes({ ...run, state: 'paused', usedMinutes: 210 }, start + 90 * hour), 210);
  assert.equal(usedMinutes({ ...run, state: 'stopped', usedMinutes: 210, endedAt: iso(24) }), 210);
  assert.equal(usedMinutes({ ...run, state: 'stopped', endedAt: iso(3) }), 180);
  assert.equal(usedMinutes({ state: 'starting' } as MacRun), 0);
});

test('a paused Mac goes back when its 24 hours end, unless it is kept', () => {
  const hour = 3_600_000, start = Date.parse(at(2026, 12, 1));
  const iso = (hours: number) => new Date(start + hours * hour).toISOString();
  const run = { state: 'running', startedAt: iso(0), windowEndsAt: iso(23.5) } as MacRun;
  assert.equal(pauseEnds(run, 24, start + 23.4 * hour), false);
  assert.equal(pauseEnds(run, 24, start + 23.5 * hour), true);
  // A new 24 hours may have begun while the Mac was in use; pausing still returns it.
  assert.equal(pauseEnds({ ...run, windowEndsAt: iso(47.5) }, 24, start + 30 * hour), true);
  assert.equal(pauseEnds({ ...run, keepMachine: true }, 24, start + 30 * hour), false);
  assert.equal(pauseEnds({ ...run, windowEndsAt: undefined }, 24, start + 22 * hour), false);
  assert.equal(pauseEnds({ ...run, windowEndsAt: undefined }, 24, start + 23.1 * hour), true);
  assert.equal(heldUntil(run), iso(23.5));
  assert.equal(heldUntil({ ...run, heldUntil: iso(23), graceUntil: iso(9.5) }), iso(9.5));
  assert.equal(heldUntil({ ...run, keepMachine: true }), null);
});

test('a larger purchase is suggested only when it costs less', () => {
  const m1 = model('m1', 9100);
  assert.equal(cheaperHours(m1, 155), 160);
  assert.equal(cheaperHours(m1, 100), null);
  assert.equal(cheaperHours(m1, 160), null);
  assert.equal(cheaperHours(m1, 720), null);
});

test('a Mac ends when its paid block and the remaining hours are used', () => {
  const run = { id: '1', model: 'm1', state: 'running', paidUntil: at(2026, 12, 1) } as MacRun;
  const macs = { hours: [{ model: 'm1', minutesLeft: 90 }], runs: [run] } as unknown as Macs;
  assert.equal(runEnd(run, macs), new Date(Date.parse(run.paidUntil!) + 90 * 60_000).toISOString());
  assert.equal(runEnd(run, { ...macs, runs: [run, { ...run, id: '2' }] }), null);
});
