import { cloudMacs, includedGb, macHours, macTraffic } from '../../data/enterprise.ts';
import type { MacModel, MacRun, Macs } from './types';

/** The time of one session, in minutes. Each entry is one 24 hours of the machine. */
type Meter = { elapsed: number; used: number[]; least: number[] };
export type MacState = { macs: Macs; meters: Record<string, Meter>; bought: number };

const HOUR = 60;
const GB = 1e9;
const WINDOW = macHours.windowHours * HOUR;
const LEAST = macHours.minPerStart * HOUR;
const iso = (minutes = 0) => new Date(Date.now() + minutes * 60_000).toISOString();
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

export const demoModels: MacModel[] = cloudMacs.map(mac => ({
  id: mac.id, region: mac.region, name: mac.name,
  dayCents: mac.daily.AUD * 100,
  discounts: macHours.discounts.map(step => ({ hours: step.hours, percent: Math.max(step.percent, macHours.minPercent[mac.id] ?? 0) })),
}));

export const newMacState = (): MacState => ({ bought: 0, meters: {}, macs: { hours: [], disks: [], runs: [] } });

const left = (macs: Macs, model: string) => macs.hours.find(item => item.model === model)?.minutesLeft ?? 0;
const take = (macs: Macs, model: string, minutes: number) => ({
  ...macs, hours: macs.hours.map(item => item.model === model ? { ...item, minutesLeft: item.minutesLeft - minutes } : item),
});
const setRun = (macs: Macs, id: string, change: Partial<MacRun>) => ({ ...macs, runs: macs.runs.map(run => run.id === id ? { ...run, ...change } : run) });
const find = (state: MacState, id: string) => state.macs.runs.find(run => run.id === id)!;
const charge = (meter: Meter) => Math.ceil(sum(meter.used.map((used, i) => Math.max(used, meter.least[i]))) - 1e-6);

/** Writes the times the cards read, as if the session had really lasted this long. */
function show(state: MacState, id: string): MacState {
  const run = find(state, id);
  const meter = state.meters[id];
  const used = sum(meter.used);
  const last = meter.used.length - 1;
  const usable = left(state.macs, run.model) + run.chargedMinutes - used;
  const windows = run.keepMachine ? Math.floor(meter.elapsed / WINDOW) + 1 : 1;
  return { ...state, macs: setRun(state.macs, id, {
    startedAt: iso(-meter.elapsed),
    usedMinutes: used,
    reservedMinutes: Math.max(0, meter.least[last] - meter.used[last]),
    windowEndsAt: iso(windows * WINDOW - meter.elapsed),
    endsAt: run.state === 'running' && usable <= 6 * HOUR ? iso(usable) : undefined,
  }) };
}

export function add(state: MacState, id: string, hours: number): MacState {
  const { region, name } = demoModels.find(model => model.id === id)!;
  const { macs } = state;
  const known = macs.hours.some(item => item.model === id);
  const minutes = hours * HOUR;
  return { ...state, bought: state.bought + hours, macs: {
    ...macs,
    traffic: { usedBytes: macs.traffic?.usedBytes ?? 0, includedBytes: includedGb(state.bought + hours) * GB },
    hours: known ? macs.hours.map(item => item.model === id ? { ...item, minutesLeft: item.minutesLeft + minutes } : item)
      : [...macs.hours, { model: id, region, name, minutesLeft: minutes }],
    runs: macs.runs.map(run => run.model === id && run.graceUntil ? { ...run, graceUntil: undefined } : run),
  } };
}

export function start(state: MacState, model: string): MacState {
  const { region, name } = demoModels.find(item => item.id === model)!;
  const id = String(state.macs.runs.length + 1);
  const run: MacRun = { id, model, region, name, state: 'starting', usedMinutes: 0, chargedMinutes: 0, reservedMinutes: 0, keepMachine: false };
  return { ...state, macs: { ...state.macs, runs: [run, ...state.macs.runs] } };
}

/** The Mac can be reached: the clock starts and the minimum is taken. */
export function ready(state: MacState, id: string): MacState {
  const run = state.macs.runs.find(item => item.id === id);
  if (run?.state !== 'starting') return state;
  const least = Math.min(LEAST, left(state.macs, run.model));
  const macs = setRun(take(state.macs, run.model, least), id, { state: 'running', chargedMinutes: least });
  return show({
    ...state,
    macs: { ...macs, disks: macs.disks.filter(disk => disk.model !== run.model) },
    meters: { ...state.meters, [id]: { elapsed: 0, used: [0], least: [least] } },
  }, id);
}

export function stop(state: MacState, id: string, stopReason: MacRun['stopReason'] = 'user'): MacState {
  const run = find(state, id);
  // Not reachable yet, so nothing was taken.
  if (run.state === 'starting') return { ...state, macs: { ...state.macs, runs: state.macs.runs.filter(item => item !== run) } };
  const { model, region, name } = run;
  const macs = setRun(state.macs, id, { state: 'stopped', endedAt: iso(), stopReason });
  return { ...state, macs: { ...macs, disks: [...macs.disks.filter(disk => disk.model !== model), { model, region, name, keepUntil: iso(macHours.keepDataDays * WINDOW) }] } };
}

const over = (state: MacState, id: string) => !find(state, id).keepMachine && state.meters[id].elapsed >= WINDOW;

export function pause(state: MacState, id: string): MacState {
  if (over(state, id)) return stop(state, id, 'held');
  return show({ ...state, macs: setRun(state.macs, id, { state: 'paused' }) }, id);
}
export const resume = (state: MacState, id: string) =>
  show({ ...state, macs: setRun(state.macs, id, { state: 'running' }) }, id);
export function keep(state: MacState, id: string, keepMachine: boolean): MacState {
  const next = show({ ...state, macs: setRun(state.macs, id, { keepMachine }) }, id);
  return find(next, id).state === 'paused' && over(next, id) ? stop(next, id, 'held') : next;
}

/** One minute of one session. */
function tick(state: MacState, id: string): MacState {
  const run = find(state, id);
  if (run.state !== 'running' && run.state !== 'paused') return state;
  const meter = state.meters[id];
  const day = Math.floor(meter.elapsed / WINDOW);
  const used = [...meter.used];
  const least = [...meter.least];
  used[day] ??= 0;
  least[day] ??= 0;
  if (run.state === 'running') used[day] += 1;
  if (day && run.keepMachine) least[day] += LEAST / WINDOW;
  const next = { elapsed: meter.elapsed + 1, used, least };
  const extra = Math.max(0, charge(next) - run.chargedMinutes);
  if (extra > left(state.macs, run.model)) {
    if (run.state === 'running') return { ...state, macs: setRun(state.macs, id, {
      state: 'paused', keepMachine: false, endsAt: undefined, graceUntil: iso(macHours.graceMinutes),
    }) };
    return { ...state, macs: setRun(state.macs, id, { keepMachine: false }) };
  }
  let macs = setRun(take(state.macs, run.model, extra), id, { chargedMinutes: run.chargedMinutes + extra });
  if (run.keepMachine && left(macs, run.model) < LEAST) macs = setRun(macs, id, { keepMachine: false });
  const after = { macs, bought: state.bought, meters: { ...state.meters, [id]: next } };
  const { state: now, graceUntil } = find(after, id);
  if (now === 'paused' && graceUntil) {
    const rest = Date.parse(graceUntil) - 60_000;
    return rest <= Date.now() ? stop(after, id, 'hours') : { ...after, macs: setRun(macs, id, { graceUntil: new Date(rest).toISOString() }) };
  }
  return now === 'paused' && over(after, id) ? stop(after, id, 'held') : after;
}

/** Data leaves a Mac. Also returns the reminder that is reached by it, in percent. */
export function send(state: MacState, gb: number): [MacState, number | undefined] {
  const traffic = state.macs.traffic!;
  const used = traffic.usedBytes + gb * GB;
  const reached = macTraffic.alertPercents.filter(percent => {
    const mark = traffic.includedBytes * percent / 100;
    return traffic.usedBytes < mark && used >= mark;
  }).at(-1);
  return [{ ...state, macs: { ...state.macs, traffic: { ...traffic, usedBytes: used } } }, reached];
}

/** Lets time pass for every Mac that is on or paused. */
export function pass(state: MacState, hours: number): MacState {
  let next = state;
  for (let minute = 0; minute < hours * HOUR; minute++) for (const run of next.macs.runs) next = tick(next, run.id);
  for (const run of next.macs.runs) if (run.state === 'running' || run.state === 'paused') next = show(next, run.id);
  return next;
}
