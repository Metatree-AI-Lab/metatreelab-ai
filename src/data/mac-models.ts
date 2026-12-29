import { cloudMacs, discountsOf, macHours } from './enterprise.ts';

/** The price list in the form the server sends it. */
export const macModels = cloudMacs.map(mac => ({
  id: mac.id as string, region: mac.region as string, name: mac.name,
  dayCents: mac.daily.AUD * 100,
  discounts: discountsOf(mac.id).map(step => ({ hours: step.hours, percent: Math.max(step.percent, macHours.minPercent[mac.id] ?? 0) })),
}));
