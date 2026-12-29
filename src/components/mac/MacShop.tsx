import { useId, useState, type ReactNode } from 'react';
import type { Locale } from '../../config/site';
import { byDay, macAmount, macDayRule, macHours, macRegions, macUses } from '../../data/enterprise';
import { macLook, macPhotoCredit } from '../../data/mac-photos';
import { cheaperHours, percentFor } from '../demo/hours';
import './mac-shop.css';

export type ShopModel = {
  id: string; region: string; name: string; dayCents: number;
  discounts: { hours: number; percent: number }[];
};
export type Choice = { model: string; hours: string };
type Props = {
  lang: Locale;
  models: ShopModel[];
  choice: Choice;
  choose: (choice: Choice) => void;
  minHours: number;
  /** The price of this many hours, in the currencies of the page around it. The unit goes right after the amount. */
  price: (model: ShopModel, hours: number, unit?: string) => ReactNode;
  /** The same price for one hour. */
  hourly: (model: ShopModel, hours: number) => ReactNode;
  /** The main button and what happens after it. */
  children: ReactNode;
};

const placeName = (region: string, lang: Locale) => macRegions[region as keyof typeof macRegions]?.[lang] ?? region;
export const wholeHours = (text: string, minHours: number) => /^\d{1,5}$/.test(text) && Number(text) >= minHours ? Number(text) : 0;
/** Models sold by the day only take whole days. */
export function fitChoice({ model, hours }: Choice): Choice {
  return { model, hours: byDay(model) && /^\d{1,5}$/.test(hours) ? String(Math.ceil(Number(hours) / 24) * 24) : hours };
}
/** "Mac mini · M4 · Germany" */
export function macTitle(model: { name: string; region: string }, lang: Locale) {
  const chip = model.name.replace(/ \d+ GB$/, '');
  return `${macLook(chip).machine} · ${chip} · ${placeName(model.region, lang)}`;
}

const flags: Record<string, string> = { singapore: 'sg', sydney: 'au', us: 'us', canada: 'ca', germany: 'de', ireland: 'ie' };

/** Country, then machine, then hours. The total stays in view. */
export default function MacShop({ lang, models, choice, choose: chosen, minHours, price, hourly, children }: Props) {
  const t = (zh: string, en: string) => lang === 'zh' ? zh : en;
  const choose = (next: Choice) => chosen(fitChoice(next));
  // The walkthrough further down the page has choices of its own.
  const group = useId();
  const [daily, setDaily] = useState('');
  const [days, setDays] = useState('');
  const model = models.find(item => item.id === choice.model) ?? models[0];
  if (!model) return null;
  const sold = [...new Set(models.map(item => item.region))];
  const known = Object.keys(macRegions).filter(id => sold.includes(id));
  const regions = [...known, ...sold.filter(id => !known.includes(id))];
  const inRegion = (region: string) => models.filter(item => item.region === region).sort((a, b) => a.dayCents - b.dayCents);
  const hours = wholeHours(choice.hours, minHours);
  const better = hours ? cheaperHours(model, hours) : null;
  const off = (percent: number) => percent < 100 ? t(`${percent % 10 ? percent : percent / 10} 折`, `${100 - percent}% off`) : '';
  const day = byDay(model.id);
  const amount = (count: number) => macAmount(lang, model.id, count);
  const each = (item: ShopModel, count: number) => byDay(item.id) ? <>{t('每天 24 小时随便用', 'use it all 24 hours of the day')}</> : <>{t('约 ', 'about ')}{hourly(item, count)}{t(' / 小时', ' an hour')}</>;
  const setHours = (text: string) => choose({ model: model.id, hours: text });
  function fromUsage(nextDaily: string, nextDays: string) {
    setDaily(nextDaily);
    setDays(nextDays);
    const [perDay, count] = [Number(nextDaily), Number(nextDays)];
    if (Number.isInteger(perDay) && perDay >= 1 && perDay <= 24 && Number.isInteger(count) && count >= 1 && count <= 999)
      setHours(String(Math.max(minHours, Math.max(perDay, macHours.minPerStart) * count)));
  }

  return (
    <div className="ms">
      <div className="ms-steps">
        <fieldset>
          <legend>{t('1. 选国家', '1. Choose a country')}</legend>
          <div className="ms-places">
            {regions.map(region => {
              const here = inRegion(region);
              return (
                <button key={region} type="button" aria-pressed={region === model.region} onClick={() => region !== model.region && choose({ model: here[0].id, hours: choice.hours })}>
                  {flags[region] && <img className="ms-flag" src={`/flags/${flags[region]}.svg`} alt="" width="40" height="30" />}
                  <b>{region === 'sydney' ? t('澳大利亚悉尼', 'Sydney, Australia') : placeName(region, lang)}</b>
                  <small>{t(`${here.length} 款`, here.length === 1 ? '1 model' : `${here.length} models`)}</small>
                </button>
              );
            })}
          </div>
        </fieldset>
        <fieldset>
          <legend>{t('2. 选 Mac', '2. Choose a Mac')}</legend>
          <div className="ms-cards">
            {inRegion(model.region).map(item => {
              const [, chip, memory] = item.name.match(/^(.+) (\d+) GB$/) ?? ['', item.name, ''];
              const look = macLook(chip);
              return (
                <label key={item.id} className="ms-card">
                  <input type="radio" name={group + 'mac'} checked={item.id === model.id} onChange={() => choose({ model: item.id, hours: choice.hours })} />
                  <img src={look.photo} alt={look.alt[lang]} width="960" height="720" loading="lazy" decoding="async" />
                  <span className="ms-about">
                    <small>{look.machine}</small>
                    <b>{chip}{memory && t(` · ${memory} GB 内存`, ` · ${memory} GB memory`)}</b>
                    <span>{macUses[chip]?.[lang]}</span>
                    <strong>{price(item, minHours, t(` / ${minHours} 小时`, ` / ${minHours} hours`))}</strong>
                    <span className="ms-each">{each(item, minHours)}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <fieldset>
          <legend>{day ? t('3. 用几天', '3. How many days?') : t('3. 选小时数', '3. Choose the hours')}</legend>
          <p className="ms-rule">{day ? macDayRule[lang] : t(`最少买 ${minHours} 小时，可以分几天用，每次开机最少扣 ${macHours.minPerStart} 小时。`, `Buy at least ${minHours} hours and use them over several days. Each start uses at least ${macHours.minPerStart} hours.`)}</p>
          <div className="ms-hours">
            {[minHours, ...model.discounts.map(step => step.hours)].map(value => (
              <label key={value}>
                <input type="radio" name={group + 'hours'} checked={hours === value} onChange={() => setHours(String(value))} />
                <b>{amount(value)}</b>
                <span className="ms-sum">{price(model, value)}</span>
                {!day && <span className="ms-each">{each(model, value)}</span>}
                <small>{off(percentFor(model, value))}</small>
              </label>
            ))}
          </div>
          <details>
            <summary>{day ? t('自己填天数', 'Enter another number') : t('自己填小时数', 'Enter another number')}</summary>
            {day ? <div className="ms-usage">
              <label>{t('用几天', 'Number of days')}<input type="number" inputMode="numeric" min="1" max="999" value={Number(choice.hours) / 24 || ''} onChange={event => setHours(/^\d{1,3}$/.test(event.target.value) ? String(Number(event.target.value) * 24) : '')} /></label>
            </div> : <div className="ms-usage">
              <label>{t(`小时数（${minHours} 起）`, `Hours (${minHours} or more)`)}<input type="number" inputMode="numeric" min={minHours} max={99_999} value={choice.hours} onChange={event => setHours(event.target.value)} /></label>
              <label>{t('或者：每天用几小时', 'Or: hours a day')}<input type="number" inputMode="numeric" min="1" max="24" value={daily} onChange={event => fromUsage(event.target.value, days)} /></label>
              <label>{t('用几天', 'Number of days')}<input type="number" inputMode="numeric" min="1" max="999" value={days} onChange={event => fromUsage(daily, event.target.value)} /></label>
            </div>}
          </details>
        </fieldset>
        <p className="ms-credit">{t('M1、M2 机身照片：', 'Photo of the M1 and M2 body: ')}<a href={macPhotoCredit.photo} target="_blank" rel="noopener">{macPhotoCredit.author}</a>{t('，', ', ')}<a href={macPhotoCredit.licence} target="_blank" rel="noopener">CC BY 4.0</a>{t('，已裁剪和调色', ', cropped and toned')}</p>
      </div>
      <aside className="ms-total">
        <div aria-live="polite">
          <p>{macTitle(model, lang)}</p>
          {hours ? <>
            <p className="ms-count">{amount(hours)}{t('，一共', ', total')}</p>
            <strong>{price(model, hours)}</strong>
            <p>{each(model, hours)}{off(percentFor(model, hours)) && ` · ${off(percentFor(model, hours))}`}</p>
            {better && <button type="button" className="ms-better" onClick={() => setHours(String(better))}>{t(`改成 ${amount(better)}更便宜`, `${amount(better)} cost less`)}</button>}
          </> : <p className="ms-wrong">{day ? t('天数要填整数，最少 1 天。', 'Enter a whole number of days, 1 or more.') : t(`小时数要填整数，最少 ${minHours}。`, `Enter a whole number of hours, ${minHours} or more.`)}</p>}
        </div>
        {children}
      </aside>
    </div>
  );
}
