import { useState, type ReactNode, type SubmitEvent } from 'react';
import type { Macs } from './api';
import { cheaperHours, hoursCents, minutesLeft, percentFor } from './hours';
import { applyText, contactHref, dateTime, length, money, regionName } from './text';
import type { MacActions, Page } from './types';
import { appleTerms, Badge, Card, Shortage, useLang } from './ui';

/** The hours the company has, with the start button. */
export default function MacHours({ macs, tools, actions, admin, children }: { macs: Macs; tools: Page; actions: MacActions; admin: boolean; children?: ReactNode }) {
  const { lang, t } = useLang();
  const { minStartHours, keepDiskDays, holdHours, scheduling } = macs.rules;
  const ready = macs.hours.filter(item => item.minutesLeft > 0);

  function schedule(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const at = new Date(String(data.get('start')));
    const item = ready.find(one => one.model === data.get('machine'));
    if (item && at.getTime() > Date.now()) void start(item, at);
  }
  async function swap(from: Macs['hours'][number], to: Macs['models'][number]) {
    const target = `${regionName(to.region, lang)} · ${to.name}`;
    if (await tools.ask({
      title: t(`换成 ${target}？`, `Change to ${target}?`),
      body: t(`${from.name} 剩余的 ${length(from.minutesLeft, lang)}会全部换过去，时长不变，不另外收费，也不退差价。`, `All ${length(from.minutesLeft, lang)} left for ${from.name} move over. The time stays the same, at no charge and with no refund of a price difference.`),
      action: t('确认更换', 'Change model'),
    })) await tools.act(() => actions.swap(from.model, to.id), t(`小时数已换成 ${target}。`, `The hours are now for ${target}.`));
  }

  async function start({ model, region, name: machine, minutesLeft: minutes }: Macs['hours'][number], at?: Date) {
    const name = `${regionName(region, lang)} · ${machine}`;
    const least = length(Math.min(minutes, minStartHours * 60), lang);
    const terms = macs.access?.terms;
    if (!await tools.ask({
      title: at ? t(`预约 ${dateTime(at.toISOString(), lang)} 开机 ${name}？`, `Start ${name} at ${dateTime(at.toISOString(), lang)}?`) : t(`开机 ${name}？`, `Start ${name}?`),
      body: (macs.runs.some(run => run.model === model && run.state === 'paused') ? t('你有一台同款已暂停，点“继续”就能接着用，不用重新开机。这里会另开一台。', 'You have a paused Mac of this model, and Resume brings it back without a new start. This starts another one. ') : '')
        + (at ? t(`机器会提前租好，从预约时间开始算。租好之前可以免费取消，之后取消最少扣 ${least}。`, `The machine is rented ahead of time, and time counts from the scheduled start. You can cancel for free until it is rented; after that, at least ${least} are taken. `) : '')
        + t(`能连上才开始计时。这次最少扣 ${least}，之后按实际时间扣。现在剩 ${length(minutes, lang)}，用完会自动${holdHours ? '暂停' : '关机'}。没开起来不扣时长。`,
        `The clock starts once you can connect. This start takes at least ${least}, then the actual time. You have ${length(minutes, lang)} left, and the Mac ${holdHours ? 'is paused' : 'shuts down'} when they run out. Nothing is taken if it does not start.`),
      agree: terms?.accepted ? undefined : appleTerms(t),
      action: at ? t('确认预约', 'Schedule start') : t('确认开机', 'Start Mac'),
    })) return;
    // The answer can take as long as the start itself, so show the progress meanwhile.
    const progress = setTimeout(() => void tools.refresh().catch(() => {}), 1500);
    await tools.act(
      async () => {
        if (terms && !terms.accepted) await actions.acceptTerms(terms.version);
        await actions.start(model, at);
      },
      at ? t(`已预约 ${name}，好了会在上面显示。`, `${name} is scheduled. See it above.`) : t(`${name} 的开机请求已收到，进度见上面的卡片。`, `The start of ${name} was accepted. See its progress above.`),
      error => error.code === 'MAC_UNAVAILABLE' ? t('现在没有这款空机，没有扣小时数。', 'No Mac of this model is free right now. No hours were taken. ') + (scheduling ? t('可以过一会儿再试，或者预约开机。', 'Try again later, or schedule a start.') : t('请过一会儿再试。', 'Try again later.'))
        : error.status === 503 ? t('没有开机成功，扣掉的时长会退回。', 'The Mac did not start. The hours taken for it are returned.')
        : [0, 500, 502, 504].includes(error.status) ? t('还没有收到开机结果，请看机器状态。再点一次开机不会重复扣时长。', 'The result has not arrived yet. Check the status of the Mac. Starting again will not take the hours twice.') : undefined,
      true,
    );
    clearTimeout(progress);
  }
  return (
    <Card wide title={t('我的小时数', 'My hours')}>
      {macs.hours.length ? <ul className="mp-list">
        {macs.hours.map(item => {
          const runs = macs.runs.filter(run => run.model === item.model);
          const busy = runs.some(run => ['starting', 'stopping', 'aborting'].includes(run.state));
          // The next start takes the disk that was used last, which is the one being cleaned.
          const cleaning = runs[0]?.status?.startAgainAt;
          const waiting = cleaning && Date.parse(cleaning) > Date.now();
          return (
            <li key={item.model}>
              <span>
                <b>{regionName(item.region, lang)} · {item.name}</b> {t('剩余 ', 'Left: ')}{length(item.minutesLeft, lang)}
                {macs.disks.filter(disk => disk.model === item.model).map(disk => <small key={disk.id} className="mp-block">{t(`工作盘保留到 ${dateTime(disk.keepUntil, lang)}，之后清掉。`, `Work disk kept until ${dateTime(disk.keepUntil, lang)}, then deleted.`)}</small>)}
                {waiting && <small className="mp-block mp-warn">{t(`上次关机后还在清理，预计 ${dateTime(cleaning, lang)} 以后可以再开。`, `Still being cleaned after the last shutdown. You can start again after about ${dateTime(cleaning, lang)}.`)}</small>}
                {!item.minutesLeft && <small className="mp-block mp-warn">{t('没有剩余小时数，加买后才能开机。', 'No hours left. Buy more to start this Mac.')}</small>}
                {item.minutesLeft > 0 && item.minutesLeft < minStartHours * 60 && <small className="mp-block">{t(`不到 ${minStartHours} 小时也能开机，开机时会全部扣掉。`, `You can still start with less than ${minStartHours} hours. All of it is taken at the start.`)}</small>}
                {admin && macs.available && item.minutesLeft > 0 && Boolean(item.swapTo?.length) && <span className="mp-block">{t('这款机器一直没有空机，可以免费换成：', 'This model has not been free for a while. Change to one of these at no charge:')}
                  <span className="mp-actions-left">{macs.models.filter(model => item.swapTo!.includes(model.id)).map(model =>
                    <button key={model.id} type="button" className="mp-button" disabled={tools.busy} onClick={() => swap(item, model)}>{regionName(model.region, lang)} · {model.name}</button>)}</span></span>}
              </span>
              {macs.available && <button type="button" className="mp-button mp-main" disabled={tools.busy || busy || Boolean(waiting) || !item.minutesLeft}
                aria-label={t('开机 ', 'Start ') + regionName(item.region, lang) + ' ' + item.name} onClick={() => start(item)}>{t('开机', 'Start')}</button>}
            </li>
          );
        })}
      </ul> : <p className="mp-empty">{admin && !macs.available ? t('还没有小时数。申请开通后会显示在这里。', 'No hours yet. They appear here once your Mac is set up.') : admin ? t('还没有小时数。先买小时数，付款后就能开机。', 'No hours yet. Buy hours first; you can start a Mac once they are paid.') : t('还没有小时数，请企业管理员购买。', 'No hours yet. Ask your administrator to buy some.')}</p>}
      {scheduling && macs.available && ready.length > 0 && <form className="mp-form mp-inline" onSubmit={schedule}>
        <label>{t('预约开机时间', 'Schedule a start')}<input type="datetime-local" name="start" required /></label>
        <label>{t('机器', 'Mac')}<select name="machine">{ready.map(item => <option key={item.model} value={item.model}>{regionName(item.region, lang)} · {item.name}</option>)}</select></label>
        <button className="mp-button" disabled={tools.busy}>{t('预约开机', 'Schedule start')}</button>
      </form>}
      {children}
      <p className="mp-small">{t(`没用完的小时数留着下次用。关机后工作盘保留 ${keepDiskDays} 天。`, `Unused hours stay for next time. The work disk is kept for ${keepDiskDays} days after a shutdown.`)}</p>
    </Card>
  );
}

export function BuyHours({ macs, balance, tools, actions, chosen, choose }: { macs: Macs; balance: number; tools: Page; actions: MacActions; chosen: string; choose: (model: string) => void }) {
  const { lang, t } = useLang();
  const { minHours, minStartHours, holdHours } = macs.rules;
  const regions = [...new Set(macs.models.map(model => model.region))];
  const model = macs.models.find(item => item.id === chosen) ?? macs.models[0];
  const [text, setText] = useState(String(minHours));
  if (!model) return null;
  const { region } = model;
  const models = macs.models.filter(item => item.region === region);

  const hours = Number(text);
  const valid = Number.isSafeInteger(hours) && hours >= minHours;
  const cost = hoursCents(model, hours);
  const percent = percentFor(model, hours);
  const better = valid ? cheaperHours(model, hours) : null;
  const name = `${regionName(model.region, lang)} · ${model.name}`;
  // 95 percent of the price is 95 折 in Chinese and 5% off in English.
  const off = (value: number) => value < 100 ? t(`${value % 10 ? value : value / 10}\u00a0折`, `${100 - value}%\u00a0off`) : '';

  async function buy() {
    if (!await tools.ask({
      title: t(`买 ${hours} 小时 ${name}？`, `Buy ${hours} hours of ${name}?`),
      body: t(`现在从余额扣 ${money(cost)}。小时数只能用在这个机房的这款机型，没用完留着下次用，不退款。`, `${money(cost)} is taken from your balance now. The hours are for this model in this region. Unused hours stay for next time and are not refunded.`),
      action: t('确认购买', 'Buy hours'),
    })) return;
    await tools.act(
      () => actions.buy(model.id, hours),
      t(`已买 ${hours} 小时，现在就能用。`, `${hours} hours added and ready to use.`),
    );
  }
  return (
    <Card wide id="buy-hours" title={macs.available ? t('买小时数', 'Buy hours') : t('申请云端 Mac', 'Request a cloud Mac')}>
      <p>{t(`最少买 ${minHours} 小时，用多少扣多少，用完自动${holdHours ? '暂停' : '关机'}，可以随时加买。每次开机最少扣 ${minStartHours} 小时，剩余不够就扣完为止。`, `Buy at least ${minHours} hours. Time is taken as you use it, and the Mac ${holdHours ? 'is paused' : 'shuts down'} when it runs out. You can add more at any time. Each start takes at least ${minStartHours} hours, or all that is left if that is less.`)}</p>
      <p className="mp-small">{t('自己的 iPhone 不能用数据线插到云端 Mac 上，测试请用模拟器或 TestFlight。', 'You cannot plug your own iPhone into a cloud Mac. Test with the simulator or TestFlight.')}</p>
      <fieldset className="mp-choice">
        <legend>{t('机房', 'Region')}</legend>
        <div className="mp-tabs">{regions.map(id => <button key={id} type="button" aria-pressed={id === region} onClick={() => choose(macs.models.find(item => item.region === id)!.id)}>{regionName(id, lang)}</button>)}</div>
      </fieldset>
      <fieldset className="mp-choice">
        <legend>{t('机型', 'Model')}</legend>
        <div className="mp-options">
          {models.map(item => (
            <label key={item.id} className="mp-option">
              <input type="radio" name="model" checked={item.id === model.id} onChange={() => choose(item.id)} />
              <span><b>{item.name}</b><small>{t(`${minHours} 小时 ${money(hoursCents(item, minHours))}`, `${money(hoursCents(item, minHours))} for ${minHours} hours`)}
                {minutesLeft(macs, item.id) > 0 && t(`，还剩 ${length(minutesLeft(macs, item.id), lang)}`, `, ${length(minutesLeft(macs, item.id), lang)} left`)}</small></span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="mp-choice">
        <legend>{t('小时数', 'Hours')}</legend>
        <div className="mp-options mp-packs">
          {[minHours, ...model.discounts.map(step => step.hours)].map(value => (
            <label key={value} className="mp-option">
              <input type="radio" name="hours" checked={hours === value} onChange={() => setText(String(value))} />
              <span><b>{value} {t('小时', 'hours')}</b><small>{[money(hoursCents(model, value)), off(percentFor(model, value))].filter(Boolean).join(' · ')}</small></span>
            </label>
          ))}
        </div>
      </fieldset>
      {macs.available ? <>
        <label className="mp-short">{t(`或者自己填（${minHours} 小时起）`, `Or enter your own (from ${minHours})`)}
          <input type="number" inputMode="numeric" min={minHours} step="1" value={text} onChange={event => setText(event.target.value)} /></label>
        {valid ? <>
          <p>{name} · {t(`${hours} 小时`, `${hours} hours`)}{off(percent) && ' · ' + off(percent)} · <b className="mp-strong">{money(cost)}</b></p>
          {better && <p className="mp-warn">{t(`买 ${better} 小时更便宜，只要 ${money(hoursCents(model, better))}。`, `${better} hours cost less: ${money(hoursCents(model, better))}.`)}{' '}
            <button type="button" className="mp-link" onClick={() => setText(String(better))}>{t(`改成 ${better} 小时`, `Change to ${better} hours`)}</button></p>}
          <Shortage need={cost} balance={balance} topUp={() => tools.go({ view: 'topups' })} />
        </> : <p className="mp-warn">{t(`请填写不少于 ${minHours} 的整数。`, `Enter a whole number of at least ${minHours}.`)}</p>}
        <button type="button" className="mp-button mp-main" disabled={tools.busy || !valid || balance < cost} onClick={buy}>{t('买小时数', 'Buy hours')}</button>
      </> : <>
        <p>{applyText(t)}</p>
        <a className="mp-button mp-main" href={contactHref(lang, 'remote-mac')}>{t('联系我们开通', 'Request a cloud Mac')}</a>
      </>}
    </Card>
  );
}
