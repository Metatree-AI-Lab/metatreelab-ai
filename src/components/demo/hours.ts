import type { MacModel, MacRun, Macs } from './types';

export const percentFor = (model: MacModel, hours: number) => model.discounts.filter(step => hours >= step.hours).at(-1)?.percent ?? 100;
/** Whole dollars, rounded up once at the end. */
export const hoursCents = (model: MacModel, hours: number) => Math.ceil(((model.dayCents / 100) * hours * percentFor(model, hours)) / 2400) * 100;
/** A larger amount that costs less, because it reaches the next discount. */
export function cheaperHours(model: MacModel, hours: number) {
  const next = model.discounts.find(step => step.hours > hours)?.hours;
  return next && hoursCents(model, next) < hoursCents(model, hours) ? next : null;
}

export const minutesLeft = (macs: Macs, model: string) => macs.hours.find(item => item.model === model)?.minutesLeft ?? 0;
/** What a paused Mac can still use, including the time already taken for it. */
export const usableMinutes = (macs: Macs, run: MacRun) => minutesLeft(macs, run.model) + run.reservedMinutes;
/** When a paused Mac goes back. A kept one has no such time. */
export const heldUntil = (run: MacRun) => run.keepMachine ? undefined : run.graceUntil ?? run.windowEndsAt;
/** Whether pausing now would return the machine, because its 24 hours are over. */
export const pauseEnds = (run: MacRun) => !run.keepMachine && Date.now() >= Date.parse(run.windowEndsAt!);
