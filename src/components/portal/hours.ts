import { byDay, startHours } from '../../data/enterprise.ts';
import type { MacModel, MacRun, Macs } from './api';

type Priced = Pick<MacModel, 'dayCents' | 'discounts'>;
export const percentFor = (model: Priced, hours: number) =>
  model.discounts.filter(step => hours >= step.hours).at(-1)?.percent ?? 100;
/** Whole dollars, rounded up once at the end, exactly like the server. */
export const hoursCents = (model: Priced, hours: number) =>
  Math.ceil(((model.dayCents / 100) * hours * percentFor(model, hours)) / 2400) * 100;

/** What a paused run can still use, including the time already taken for it. */
export const usableMinutes = (macs: Macs, run: MacRun) =>
  minutesLeft(macs, run.model) + (run.reservedMinutes ?? Math.max(0, run.chargedMinutes - usedMinutes(run)));
export const minutesLeft = (macs: Macs, model: string) => macs.hours.find(item => item.model === model)?.minutesLeft ?? 0;

/** The least a start takes: a whole day on the models sold by the day. */
export const leastStart = (macs: Macs, model: string) => byDay(model) ? startHours(model) : macs.rules.minStartHours;

/** When a Mac stops by itself. Only certain while no other one shares its hours. */
export function runEnd(run: MacRun, macs: Macs) {
  if (run.endsAt) return run.endsAt;
  const alone = macs.runs.filter(other => other.state === 'running' && other.model === run.model).length === 1;
  if (!run.paidUntil || !alone) return null;
  return new Date(Date.parse(run.paidUntil) + minutesLeft(macs, run.model) * 60_000).toISOString();
}

/** Time on the clock: all parts of a run added up, without its pauses. */
export function usedMinutes(run: MacRun, now = Date.now()) {
  if (!run.startedAt) return 0;
  const since = (from: string, to: number) => Math.max(0, to - Date.parse(from)) / 60_000;
  if (run.state === 'running') return (run.usedMinutes ?? 0) + since(run.resumedAt ?? run.startedAt, now);
  return run.usedMinutes ?? (run.endedAt ? since(run.startedAt, Date.parse(run.endedAt)) : 0);
}
/** A larger purchase that costs less, because it reaches the next discount. */
export function cheaperHours(model: MacModel, hours: number) {
  const next = model.discounts.find(step => step.hours > hours)?.hours;
  return next && hoursCents(model, next) < hoursCents(model, hours) ? next : null;
}
/** Two days or more on one machine, and less than the minimum used per day: a Mac by the month may fit better. */
export const barelyUsed = (run: MacRun, minHours: number, now = Date.now()) => {
  const days = run.startedAt ? Math.floor((now - Date.parse(run.startedAt)) / 86_400_000) : 0;
  return days >= 2 && usedMinutes(run, now) < days * minHours * 60;
};
/** When a paused Mac goes back. A kept one has no such time. */
export const heldUntil = (run: MacRun) => run.keepMachine ? null : run.graceUntil ?? run.heldUntil ?? run.status?.heldUntil ?? run.windowEndsAt ?? null;
/** Whether pausing now would return the machine, because its 24 hours are over. */
export function pauseEnds(run: MacRun, holdHours: number, now = Date.now()) {
  if (run.keepMachine) return false;
  if (run.windowEndsAt && now >= Date.parse(run.windowEndsAt)) return true;
  // Without the exact end: the machine was rented a little before the clock started.
  return now - Date.parse(run.startedAt!) > (holdHours - (run.windowEndsAt ? 0 : 1)) * 3_600_000;
}
