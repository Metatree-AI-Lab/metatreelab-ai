import { useState } from 'react';
import { selfService } from '../../data/apply';
import { byDay, macAmount, macDayRule, macHours, macHoursQuote, macRegions, startHours } from '../../data/enterprise';
import { cheaperHours, percentFor } from './hours';
import { demoModels as models } from './mac';
import { dateTime, length, macName } from './text';
import type { MacActions, Macs, Tools } from './types';
import { Card, PriceText, useLang } from './ui';

const { min, minPerStart, keepDataDays } = macHours;

/** The hours that are left, with the start button. */
export function MyHours({ macs, tools, actions }: { macs: Macs; tools: Tools; actions: MacActions }) {
  const { lang, t } = useLang();
  async function start(item: Macs['hours'][number]) {
    const name = macName(item, lang);
    const least = length(Math.min(item.minutesLeft, startHours(item.model) * 60), lang);
    if (await tools.ask({
      title: t(`开机 ${name}？`, `Start ${name}?`),
      body: (macs.runs.some(run => run.model === item.model && run.state === 'paused') ? t('你有一台同款已暂停，点“继续”就能接着用。这里会另开一台。', 'You have a paused Mac of this model, and Resume brings it back. This starts another one. ') : '')
        + t(`能连上才开始计时。这次最少扣 ${least}，之后按实际时间扣。现在剩 ${length(item.minutesLeft, lang)}，用完会自动暂停。没开起来不扣。`, `The clock starts once you can connect. This start takes at least ${least}, then the actual time. You have ${length(item.minutesLeft, lang)} left, and the Mac pauses when they run out. Nothing is taken if it does not start.`),
      action: t('开机', 'Start Mac'),
    })) actions.start(item.model);
  }
  return (
    <Card title={t('剩余小时数', 'Hours left')}>
      <ul className="dm-list">
        {macs.hours.map(item => (
          <li key={item.model}>
            <span>
              <b>{macName(item, lang)}</b> {t('剩余 ', 'Left: ')}{length(item.minutesLeft, lang)}
              {macs.disks.filter(disk => disk.model === item.model).map(disk => <small key={disk.model} className="dm-block">{t(`文件保留到 ${dateTime(disk.keepUntil, lang)}，之后清掉。`, `Files kept until ${dateTime(disk.keepUntil, lang)}, then deleted.`)}</small>)}
              {item.minutesLeft > 0 && item.minutesLeft < startHours(item.model) * 60 && <small className="dm-block">{t(`不到 ${startHours(item.model)} 小时也能开机，开机时会全部扣掉。`, `You can still start with less than ${startHours(item.model)} hours. All of it is taken at the start.`)}</small>}
            </span>
            <button type="button" className="dm-button dm-main" disabled={!item.minutesLeft || macs.runs.some(run => run.model === item.model && run.state === 'starting')}
              aria-label={t('开机 ', 'Start ') + macName(item, lang)} onClick={() => start(item)}>{t('开机', 'Start')}</button>
          </li>
        ))}
      </ul>
      <p className="dm-small">{t(`没用完的小时数留着下次用。关机后文件保留 ${keepDataDays} 天。`, `Unused hours stay for next time. Files are kept for ${keepDataDays} days after a shutdown.`)}</p>
    </Card>
  );
}

export function ChooseHours({ tools, actions, chosen, choose }: { tools: Tools; actions: MacActions; chosen: string; choose: (model: string) => void }) {
  const { lang, t } = useLang();
  const [text, setText] = useState(String(min));
  const model = models.find(item => item.id === chosen)!;
  const hours = Number(text);
  const day = byDay(model.id);
  const amount = (count: number) => macAmount(lang, model.id, count);
  const valid = Number.isSafeInteger(hours) && hours >= min && hours <= 99_999 && (!day || hours % 24 === 0);
  const price = (id: string, count: number) => macHoursQuote(lang, id, String(count))!.total;
  // Whole days only on the models sold by the day.
  const pick = (id: string) => { if (byDay(id) && hours > 0) setText(String(Math.ceil(hours / 24) * 24)); choose(id); };
  const percent = percentFor(model, hours);
  const better = valid ? cheaperHours(model, hours) : null;
  // 95 percent of the price is 95 折 in Chinese and 5% off in English.
  const off = (value: number) => value < 100 ? t(`${value % 10 ? value : value / 10}\u00a0折`, `${100 - value}%\u00a0off`) : '';

  return (
    <Card title={selfService ? t('买小时数', 'Buy hours') : t('选机型和小时数', 'Choose a model and hours')}>
      <p>{day ? macDayRule[lang] : t(`${min} 小时起，用多少扣多少，用完自动暂停。每次开机最少扣 ${minPerStart} 小时，剩余不够就扣完为止。`, `From ${min} hours. Time is taken as you use it, and the Mac pauses when it runs out. Each start takes at least ${minPerStart} hours, or all that is left if that is less.`)}</p>
      <fieldset className="dm-choice">
        <legend>{t('机房', 'Region')}</legend>
        <div className="dm-tabs">{[...new Set(models.map(item => item.region))].map(id =>
          <button key={id} type="button" aria-pressed={id === model.region} onClick={() => pick(models.find(item => item.region === id)!.id)}>{macRegions[id as keyof typeof macRegions][lang]}</button>)}</div>
      </fieldset>
      <fieldset className="dm-choice">
        <legend>{t('机型', 'Model')}</legend>
        <div className="dm-options">
          {models.filter(item => item.region === model.region).map(item => (
            <label key={item.id} className="dm-option">
              {/* Clicking the model that is already chosen counts as choosing it. */}
              <input type="radio" name="model" checked={item === model} onChange={() => pick(item.id)} onClick={() => pick(item.id)} />
              <span><b>{item.name}</b><small><PriceText text={t(`${min} 小时 ${price(item.id, min)}`, `${price(item.id, min)} for ${min} hours`)} /></small></span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="dm-choice">
        <legend>{day ? t('用几天', 'Days') : t('小时数', 'Hours')}</legend>
        <div className="dm-options dm-packs">
          {[min, ...model.discounts.map(step => step.hours)].map(value => (
            <label key={value} className="dm-option">
              <input type="radio" name="hours" checked={hours === value} onChange={() => setText(String(value))} />
              <span><b>{amount(value)}</b><small><PriceText text={[price(model.id, value), off(percentFor(model, value))].filter(Boolean).join(' · ')} /></small></span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="dm-short">{day ? t('或者自己填天数', 'Or enter your own number of days') : t(`或者自己填（${min} 小时起）`, `Or enter your own (from ${min})`)}
        <input type="number" inputMode="numeric" min={day ? 1 : min} max={day ? 999 : 99_999} step="1" value={day ? hours / 24 || '' : text} onChange={event => setText(day ? String(Number(event.target.value) * 24) : event.target.value)} /></label>
      {valid ? <>
        <p>{macName(model, lang)} · {amount(hours)}{off(percent) && ' · ' + off(percent)} · <b><PriceText text={price(model.id, hours)} /></b></p>
        {better && <p className="dm-warn"><PriceText text={t(`${amount(better)}更便宜，只要 ${price(model.id, better)}。`, `${amount(better)} cost less: ${price(model.id, better)}.`)} />{' '}
          <button type="button" className="dm-link" onClick={() => setText(String(better))}>{t(`改成 ${amount(better)}`, `Change to ${amount(better)}`)}</button></p>}
      </> : <p className="dm-warn" role="alert">{day ? t('天数要填整数，最少 1 天。', 'Enter a whole number of days, 1 or more.') : t(`请填写不少于 ${min} 的整数。`, `Enter a whole number of at least ${min}.`)}</p>}
      <button type="button" className="dm-button dm-main" disabled={!valid} onClick={() => {
        actions.add(model.id, hours);
        tools.say(t(`${amount(hours)}已经放进来了，接着往下走。`, `Added: ${amount(hours)}. Carry on below.`));
      }}>{t(`用 ${amount(valid ? hours : min)}往下走`, `Carry on with ${amount(valid ? hours : min)}`)}</button>
    </Card>
  );
}
