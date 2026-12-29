import { type ReactNode, type SubmitEvent } from 'react';
import type { Macs } from './api';
import { leastStart } from './hours';
import { dateTime, length, regionName } from './text';
import type { MacActions, Page } from './types';
import { appleTerms, Card, useLang } from './ui';

/** The hours the company has, with the start button. */
export default function MacHours({ macs, tools, actions, admin, children }: { macs: Macs; tools: Page; actions: MacActions; admin: boolean; children?: ReactNode }) {
  const { lang, t } = useLang();
  const { keepDiskDays, holdHours, scheduling } = macs.rules;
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
    const least = length(Math.min(minutes, leastStart(macs, model) * 60), lang);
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
                {item.minutesLeft > 0 && item.minutesLeft < leastStart(macs, item.model) * 60 && <small className="mp-block">{t(`不到 ${leastStart(macs, item.model)} 小时也能开机，开机时会全部扣掉。`, `You can still start with less than ${leastStart(macs, item.model)} hours. All of it is taken at the start.`)}</small>}
                {admin && macs.available && item.minutesLeft > 0 && Boolean(item.swapTo?.length) && <span className="mp-block">{t('这款机器一直没有空机，可以免费换成：', 'This model has not been free for a while. Change to one of these at no charge:')}
                  <span className="mp-actions-left">{macs.models.filter(model => item.swapTo!.includes(model.id)).map(model =>
                    <button key={model.id} type="button" className="mp-button" disabled={tools.busy} onClick={() => swap(item, model)}>{regionName(model.region, lang)} · {model.name}</button>)}</span></span>}
              </span>
              {macs.available && <button type="button" className="mp-button mp-main" disabled={tools.busy || busy || Boolean(waiting) || !item.minutesLeft}
                aria-label={t('开机 ', 'Start ') + regionName(item.region, lang) + ' ' + item.name} onClick={() => start(item)}>{t('开机', 'Start')}</button>}
            </li>
          );
        })}
      </ul> : <p className="mp-empty">{admin ? t('还没有小时数。先买小时数，付款后就能开机。', 'No hours yet. Buy hours first; you can start a Mac once they are paid.') : t('还没有小时数，请企业管理员购买。', 'No hours yet. Ask your administrator to buy some.')}</p>}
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
