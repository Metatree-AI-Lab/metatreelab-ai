import assert from 'node:assert/strict';
import { test } from 'node:test';
import { byDay, cloudMacs, gbLabel, includedGb, macHours, macHoursQuote } from '../../data/enterprise.ts';
import { hoursCents, usableMinutes } from './hours.ts';
import { add, demoModels, keep, newMacState, pass, pause, ready, resume, send, start, stop, type MacState } from './mac.ts';

const on = (hours: number) => ready(start(add(newMacState(), 'm4', hours), 'm4'), '1');
const facts = (state: MacState) => {
  const [run] = state.macs.runs;
  return [run.state, run.usedMinutes / 60, run.chargedMinutes / 60, state.macs.hours[0].minutesLeft / 60];
};

test('the demo asks the same price as the price list', () => {
  for (const mac of cloudMacs) for (const hours of byDay(mac.id) ? [24, 144, 168, 336, 360, 720, 1008] : [24, 25, 159, 160, 359, 360, 720, 1000])
    assert.equal(hoursCents(demoModels.find(model => model.id === mac.id)!, hours), macHoursQuote('en', mac.id, String(hours))!.cost.AUD * 100);
});
test('nothing is taken before the Mac can be reached', () => {
  const starting = start(add(newMacState(), 'm4', 24), 'm4');
  assert.equal(starting.macs.hours[0].minutesLeft, 24 * 60);
  const cancelled = stop(starting, '1');
  assert.equal(cancelled.macs.runs.length, 0);
  assert.equal(ready(cancelled, '1'), cancelled);
});
test('three hours cost the minimum, and pauses add up', () => {
  let state = pause(pass(on(24), 3), '1');
  assert.deepEqual(facts(state), ['paused', 3, 8, 16]);
  state = pass(state, 2);
  assert.deepEqual(facts(state), ['paused', 3, 8, 16]);
  assert.equal(usableMinutes(state.macs, state.macs.runs[0]), 21 * 60);
  state = pass(resume(state, '1'), 5);
  assert.deepEqual(facts(state), ['running', 8, 8, 16]);
  assert.deepEqual(facts(pass(state, 2)), ['running', 10, 10, 14]);
  assert.deepEqual(facts(stop(state, '1')), ['stopped', 8, 8, 16]);
});
test('an M1 takes a whole day at the start, and nothing more within it', () => {
  const m1 = ready(start(add(newMacState(), 'sg-m1', 48), 'sg-m1'), '1');
  assert.deepEqual(facts(pause(pass(m1, 3), '1')), ['paused', 3, 24, 24]);
  assert.deepEqual(facts(pass(m1, 24)), ['running', 24, 24, 24]);
  assert.deepEqual(facts(stop(pass(m1, 1), '1')), ['stopped', 1, 24, 24]);
});
test('an M1 is sold in whole days at one price everywhere', () => {
  for (const id of cloudMacs.map(mac => mac.id).filter(byDay)) {
    const total = (days: number) => macHoursQuote('en', id, String(days * 24))!.total.split(' / ')[0];
    // 7, 15 and 30 days at 95, 92 and 88 percent, rounded up to whole dollars.
    assert.deepEqual([1, 7, 15, 30].map(total), ['A$69', 'A$459', 'A$953', 'A$1,822']);
    assert.equal(macHoursQuote('en', id, '25'), null);
  }
});
test('a paused Mac shuts down after 24 hours, one in use does not', () => {
  assert.deepEqual(facts(pass(pause(pass(on(48), 3), '1'), 24)), ['stopped', 3, 8, 40]);
  const long = pass(on(48), 30);
  assert.deepEqual(facts(long), ['running', 30, 30, 18]);
  assert.equal(facts(pause(long, '1'))[0], 'stopped');
});
test('five working days with the machine kept take 40 hours', () => {
  let state = keep(on(80), '1', true);
  for (let day = 1; day <= 5; day++) {
    state = pass(state, 8);
    if (day < 5) state = resume(pass(pause(state, '1'), 16), '1');
  }
  assert.deepEqual(facts(stop(state, '1')), ['stopped', 40, 40, 40]);
});
test('a kept day without use takes the minimum, and a part of it a proportional share', () => {
  const state = pause(pass(keep(on(80), '1', true), 8), '1');
  assert.deepEqual(facts(pass(state, 40)), ['paused', 8, 16, 64]);
  assert.deepEqual(facts(pass(state, 28)), ['paused', 8, 12, 68]);
});
test('without hours the Mac pauses, then shuts down unless more are bought', () => {
  const empty = pass(on(24), 24);
  assert.deepEqual(facts(empty), ['running', 24, 24, 0]);
  const state = pass(empty, 0.25);
  assert.ok(state.macs.runs[0].graceUntil);
  assert.equal(facts(pass(state, 1))[0], 'stopped');
  assert.deepEqual(facts(pass(resume(add(state, 'm4', 24), '1'), 2)), ['running', 26, 26, 22]);
  assert.equal(macHours.graceMinutes, 30);
});
test('traffic comes with the hours, and each reminder is given once', () => {
  assert.deepEqual([24, 36, 160].map(hours => gbLabel(includedGb(hours))), ['20 GB', '30 GB', '133.3 GB']);
  let state = on(24);
  const reminders = [15, 1, 3, 1, 10].map(gb => {
    const [next, reached] = send(state, gb);
    state = next;
    return reached;
  });
  assert.deepEqual(reminders, [undefined, 80, undefined, 100, undefined]);
  assert.deepEqual(add(state, 'm4', 24).macs.traffic, { usedBytes: 30e9, includedBytes: 40e9 });
});

test('the hourly price is the total divided by the hours, after the discount', () => {
  const quote = (id: string, hours: number) => macHoursQuote('en', id, String(hours))!;
  assert.equal(quote('m2', 160).total.split(' / ')[0], 'A$773');
  assert.equal(quote('m2', 160).hourly.split(' / ')[0], 'A$4.83');
  // For the smallest purchase it is the hourly price on the price list.
  for (const mac of cloudMacs) assert.equal(quote(mac.id, macHours.min).hourly, mac.hourly, mac.id);
});
