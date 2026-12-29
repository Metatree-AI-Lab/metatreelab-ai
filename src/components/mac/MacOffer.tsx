import { useEffect, useState } from 'react';
import type { Locale } from '../../config/site';
import { startLink } from '../../data/apply';
import { byDay, macHours, macHoursQuote } from '../../data/enterprise';
import { macModels } from '../../data/mac-models';
import { PriceText } from '../demo/ui';
import MacShop, { wholeHours, type Choice } from './MacShop';

/** The shop on the public page. Prices follow the currency chosen there. */
export default function MacOffer({ locale }: { locale: Locale }) {
  const [choice, choose] = useState<Choice>({ model: 'sg-m1', hours: String(macHours.min) });
  const hours = wholeHours(choice.hours, macHours.min);
  // The rules further down the page are those of the chosen model.
  const plan = byDay(choice.model) ? 'day' : 'hour';
  useEffect(() => { document.querySelector<HTMLElement>('.mac-rates')!.dataset.plan = plan; }, [plan]);
  const start = startLink(locale, 'remote-mac', choice.model, hours || macHours.min);
  return (
    <MacShop lang={locale} models={macModels} choice={choice} choose={choose} minHours={macHours.min}
      price={(model, count, unit) => <><PriceText text={macHoursQuote(locale, model.id, String(count))!.total} />{unit && <small>{unit}</small>}</>}
      hourly={(model, count) => <PriceText text={macHoursQuote(locale, model.id, String(count))!.hourly} />}>
      <a className="btn-primary ms-go" href={start.href}>{start.label} →</a>
      {start.note && <p>{start.note}</p>}
    </MacShop>
  );
}
