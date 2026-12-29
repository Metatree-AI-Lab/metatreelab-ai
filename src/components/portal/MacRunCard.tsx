import { byDay } from '../../data/enterprise';
import type { ReactNode } from 'react';
import type { Macs, MacRun } from './api';
import { barelyUsed, heldUntil, leastStart, minutesLeft, pauseEnds, runEnd, usableMinutes, usedMinutes } from './hours';
import { contactHref, dateTime, length, regionName, stateName } from './text';
import type { MacActions, Page } from './types';
import { Badge, Card, Facts, None, useLang } from './ui';

/** `buy` is missing for employees and while buying is closed. `children` shows while the Mac is running. */
type Props = { run: MacRun; macs: Macs; tools: Page; actions: MacActions; buy?: (model: string) => void; children?: ReactNode };

export default function MacRunCard({ run, macs, tools, actions, buy, children }: Props) {
  const { lang, t } = useLang();
  const { keepDiskDays, holdHours } = macs.rules;
  const minStartHours = leastStart(macs, run.model);
  const name = `${regionName(run.region, lang)} · ${run.name}`;
  const used = usedMinutes(run);
  const running = run.state === 'running';
  const paused = run.state === 'paused';
  const end = running ? runEnd(run, macs) : null;
  const held = heldUntil(run);
  const holdLeft = held ? (Date.parse(held) - Date.now()) / 60_000 : null;
  const usable = usableMinutes(macs, run);
  const canKeep = run.keepMachine !== undefined;
  const step = running ? 'ready' : run.status?.step === 'queued' ? 'queued' : 'starting';
  const more = buy && <button type="button" className="mp-link" onClick={() => buy(run.model)}>{t('加买小时数', 'Buy more hours')} →</button>;

  const again = () => run.status ? t(`预计 ${dateTime(run.status.afterStop.startAgainAt, lang)} 以后才能再开。`, `You can start again after about ${dateTime(run.status.afterStop.startAgainAt, lang)}.`)
    : t('关机后机器要清理，最长可能等 4.5 小时才能再开。', 'The machine is cleaned after a shutdown, so it may take up to 4.5 hours before you can start again.');
  const afterShutdown = () => (usedMinutes(run) < minStartHours * 60 ? t(`这次还没用满 ${minStartHours} 小时，关机仍按 ${minStartHours} 小时扣，剩余不够就扣完为止。`, `This rental is under ${minStartHours} hours, and ${minStartHours} hours are still taken, or all that is left if that is less. `) : '')
    + t(`工作盘保留 ${keepDiskDays} 天，之后清掉，重要文件请另外备份。`, `Your work disk is kept for ${keepDiskDays} days and then deleted, so back up important files. `) + again();

  async function stop() {
    if (await tools.ask({ title: t(`关机 ${name}？`, `Shut down ${name}?`), body: afterShutdown(), action: t('确认关机', 'Shut down') }))
      await tools.act(() => actions.stop(run.id), t('已关机，计时已停止。本次时长见使用记录。', 'Shut down, and the clock has stopped. See the usage records for the time.'));
  }
  async function pause() {
    let keepMachine = false;
    if (!run.keepMachine) {
      const over = pauseEnds(run, holdHours!);
      if (canKeep || over) {
        const now = usedMinutes(run);
        // The server refuses to keep a machine without the hours for one more day.
        const enough = canKeep && minutesLeft(macs, run.model) >= minStartHours * 60;
        const cost = now < minStartHours * 60 ? t(`这次用了 ${length(now, lang)}，归还时补足到 ${minStartHours} 小时，剩余不够就扣完为止。`, `You used ${length(now, lang)}; ${minStartHours} hours are taken in all when it goes back, or all that is left if that is less.`)
          : t(`这次只扣已经用的 ${length(now, lang)}，不再多扣。`, `Only the ${length(now, lang)} you used are taken, nothing more.`);
        const answer = await tools.ask({
          title: t('明天还用这台 Mac 吗？', 'Will you use this Mac tomorrow?'),
          body: <ul className="mp-points">
            {canKeep && <li>{enough ? t(`还用：机器一直留着，不用重新开机就能继续。每 24 小时最少扣 ${minStartHours} 小时，不满 24 小时按比例。`, `Yes: the machine is kept, so you can resume without a new start. At least ${minStartHours} hours are taken per 24 hours, or a proportional part.`)
              : t(`还用：要保留机器，至少得剩 ${minStartHours} 小时，请先加买。`, `Yes: keeping the machine needs at least ${minStartHours} hours left, so buy more first.`)}</li>}
            <li>{over ? t(`不用：机器已经租满 ${holdHours} 小时，现在就归还，文件保留 ${keepDiskDays} 天。`, `No: the machine’s ${holdHours} hours are over, so it goes back now. Files are kept for ${keepDiskDays} days. `)
              : t(`不用：机器留到${run.windowEndsAt ? ` ${dateTime(run.windowEndsAt, lang)}` : `租满 ${holdHours} 小时`}，这之前不用重新开机就能继续，到时没继续就归还，文件保留 ${keepDiskDays} 天。`, `No: the machine stays until ${run.windowEndsAt ? dateTime(run.windowEndsAt, lang) : `its ${holdHours} hours end`}, and until then you can resume without a new start. After that it goes back, and files are kept for ${keepDiskDays} days. `)}{cost}</li>
          </ul>,
          other: enough ? t('不用，只暂停', 'No, just pause') : undefined,
          action: enough ? t('还用，保留机器', 'Yes, keep it') : t('暂停', 'Pause'),
        });
        if (!answer) return;
        keepMachine = enough && answer === true;
      }
    }
    await tools.act(async () => {
      if (keepMachine) await actions.keep(run.id, true);
      await actions.pause(run.id);
    }, t('暂停请求已完成，不再扣小时数。机器状态见卡片。', 'Done. No more hours are taken. See the card for the status of the Mac.'));
  }
  const resume = () => tools.act(() => actions.resume(run.id), t('可以接着用了，已重新开始计时。', 'You can go on now. The clock is running again.'),
    error => error.status === 503 || error.code === 'MAC_BUSY' ? t('机器还没准备好，请过一会儿再点“继续”。', 'The Mac is not ready yet. Choose Resume again shortly.') : undefined);

  async function keep() {
    const keepMachine = !run.keepMachine;
    // Only kept because of this setting, so it goes back at once.
    const over = paused && Date.now() - Date.parse(run.startedAt!) > (holdHours! - 1) * 3_600_000;
    if (await tools.ask({
      title: keepMachine ? t('保留这台机器？', 'Keep this machine?') : t('不再保留这台机器？', 'Stop keeping this machine?'),
      body: keepMachine ? t(`满 ${holdHours} 小时后机器也不归还，第二天不用重新开机就能继续。保留期间每 24 小时最少扣 ${minStartHours} 小时，不满 24 小时按比例。剩余不足 ${minStartHours} 小时会自动取消保留。`, `The machine is not returned after ${holdHours} hours, so you can go on the next day without a new start. While it is kept, at least ${minStartHours} hours are taken per 24 hours, or a proportional part. It is no longer kept once fewer than ${minStartHours} hours are left.`)
        : over ? t(`机器已经租了约 ${holdHours} 小时或更久，取消保留可能马上关机。文件保留 ${keepDiskDays} 天。`, `This machine has been rented for about ${holdHours} hours or more, so it may be shut down at once. Files are kept for ${keepDiskDays} days.`)
        : t(`之后满 ${holdHours} 小时的时候如果正暂停着，机器会归还，文件保留 ${keepDiskDays} 天。`, `If the Mac is paused when its ${holdHours} hours end, the machine is returned. Files are kept for ${keepDiskDays} days.`),
      action: keepMachine ? t('保留机器', 'Keep machine') : t('取消保留', 'Stop keeping'),
    })) await tools.act(() => actions.keep(run.id, keepMachine), keepMachine ? t('机器会一直保留。', 'The machine will be kept.') : t('已取消保留。', 'The machine is no longer kept.'));
  }
  const least = t(`最少扣 ${minStartHours} 小时，剩余不够就扣完为止`, `at least ${minStartHours} hours are taken, or all that is left if that is less`);
  async function cancel() {
    const booked = run.state === 'scheduled';
    const free = booked ? (run.freeCancelUntil ? Date.now() < Date.parse(run.freeCancelUntil) : undefined) : run.status?.freeCancel;
    if (await tools.ask({
      title: booked ? t('取消预约？', 'Cancel the scheduled start?') : t('取消开机？', 'Cancel the start?'),
      body: free ? t('现在取消不扣小时数。', 'No hours are taken if you cancel now.')
        : free === false ? t(`机器已经租好，现在取消${least}。`, `The machine is already rented: ${least}.`)
        : t(`可能扣最少 ${minStartHours} 小时：机器已经租好就要扣，还没租到不扣。`, `At least ${minStartHours} hours may be taken: they are if the machine is already rented, and not if it is not.`),
      action: booked ? t('取消预约', 'Cancel booking') : t('取消开机', 'Cancel start'),
    })) await tools.act(() => booked ? actions.cancelBooking(run.id) : actions.stop(run.id), booked ? t('预约已取消。', 'The scheduled start has been cancelled.') : t('已取消开机。', 'The start has been cancelled.'));
  }

  return (
    <Card wide title={name} action={<Badge good={running}>{stateName(run.state, t)}</Badge>}>
      {run.state === 'scheduled' && <>
        <Facts rows={[[t('预约时间', 'Scheduled for'), run.scheduledAt ? dateTime(run.scheduledAt, lang) : <None />],
          [t('免费取消截止', 'Free cancellation until'), run.freeCancelUntil ? dateTime(run.freeCancelUntil, lang) : <None />]]} />
        <p>{t(`机器会提前租好。到了预约时间并且能连上，才开始扣小时数。到点 30 分钟没人连接会自动暂停。机器租好以后再取消，或者到点没人用，${least}。`, `The machine is rented ahead of time. Hours are taken from the scheduled time, once you can connect. If nobody connects within 30 minutes, it is paused. If you cancel after it is rented, or nobody uses it, ${least}.`)}</p>
        <button type="button" className="mp-button" disabled={tools.busy} onClick={cancel}>{t('取消预约', 'Cancel booking')}</button>
      </>}
      {run.state === 'starting' && <>
        <ol className="mp-steps">
          {[['queued', t('排队', 'Queue')], ['starting', t('开机中', 'Starting')], ['ready', t('可以使用', 'Ready')]].map(([id, label]) =>
            <li key={id} aria-current={id === step ? 'step' : undefined}>{label}</li>)}
        </ol>
        <p>{t('开机可能要几十分钟，能连上才开始计时。可以关掉这个页面，机器会继续开机。', 'A start can take tens of minutes, and the clock starts once you can connect. You can close this page; the start continues.')}{macs.access && t('好了会发邮件告诉你。', ' We will email you when it is ready.')}</p>
        <button type="button" className="mp-button" disabled={tools.busy} onClick={cancel}>{t('取消开机', 'Cancel start')}</button>
      </>}
      {run.startedAt && <Facts rows={[
        [t('已用时长', 'Time used'), length(used, lang)],
        [t('本次已扣时长', 'Hours taken so far'), length(run.chargedMinutes, lang)],
        [t('还剩小时数', 'Hours left after that'), length(minutesLeft(macs, run.model), lang)],
        ...(running ? [[t('预计用到', 'Expected to last until'), end ? dateTime(end, lang) : <None />] as [string, ReactNode]] : []),
        ...(paused ? [[t('机器还会保留', 'Machine kept for another'), run.keepMachine ? t('一直保留', 'Kept until you shut it down') : holdLeft === null ? <None /> : `${length(holdLeft, lang)}${t('（到 ', ' (until ')}${dateTime(held!, lang)}${t('）', ')')}`] as [string, ReactNode]] : []),
      ]} />}
      {running && run.endsAt && <p className="mp-warn">{holdHours ? t('小时数快用完了，用完会自动暂停，之后留一会儿给你加买，不加买就关机。', 'The hours are running out. The Mac is then paused for a short while, and shut down if you do not buy more.')
        : t('小时数快用完了，用完会自动关机。加买后会接着用。', 'The hours are running out, and the Mac shuts down when they do. Buy more to keep going.')} {more}</p>}
      {paused && run.pauseReason === 'noshow' && <p className="mp-warn">{t('到预约时间后 30 分钟没人连接，所以暂停了。', 'Paused because nobody connected within 30 minutes of the scheduled start.')}</p>}
      {paused && run.pauseReason === 'traffic' && <p className="mp-warn">{t('送的流量用完，余额也不够，所以暂停了。', 'Paused because the included traffic is used up and the balance is too low. ')}{buy ? t('充值或加买小时数后再点“继续”。', 'Top up or buy more hours, then choose Resume.') : t('请企业管理员充值或加买小时数，再点“继续”。', 'Ask your administrator to top up or buy more hours, then choose Resume.')}</p>}
      {paused && usable < 1 && <p className="mp-warn">{t('小时数用完了，所以暂停了。', 'Paused because the hours ran out. ')}{buy ? run.graceUntil ? t(`在 ${dateTime(run.graceUntil, lang)} 前加买就能继续，不加买会关机。`, `Buy more before ${dateTime(run.graceUntil, lang)} to go on, or the Mac is shut down.`) : t('加买后就能继续。', 'Buy more to go on.') : t('请企业管理员加买，再点“继续”。', 'Ask your administrator to buy more, then choose Resume.')} {more}</p>}
      {buy && (running || paused) && !byDay(run.model) && barelyUsed(run, minStartHours) && <p className="mp-small">{t(`这几天平均每天用不到 ${minStartHours} 小时。如果长期这样用，可以看看按月租的澳洲独立 Mac，不用算小时数。`, `You have used less than ${minStartHours} hours a day so far. If that is how you work, a dedicated Mac in Australia, rented by the month, does not count hours. `)} <a className="mp-link" href={contactHref(lang, 'remote-mac').replace('#', '&model=au-dedicated#')}>{t('了解澳洲独立 Mac', 'Ask about a dedicated Mac')} →</a></p>}
      {running && children}
      {(running || paused) && <>
        <div className="mp-actions-left">
          {running && holdHours && <button type="button" className="mp-button" disabled={tools.busy} onClick={pause}>{t('暂停', 'Pause')}</button>}
          {paused && <button type="button" className="mp-button mp-main" disabled={tools.busy || usable < 1 || (holdLeft !== null && holdLeft <= 0)} onClick={resume}>{t('继续', 'Resume')}</button>}
          <button type="button" className="mp-button" disabled={tools.busy} onClick={stop}>{t('关机', 'Shut down')}</button>
          {canKeep && <button type="button" className="mp-button" aria-pressed={run.keepMachine} disabled={tools.busy} onClick={keep}>{t('保留机器：', 'Keep machine: ')}{run.keepMachine ? t('开', 'on') : t('关', 'off')}</button>}
        </div>
        {holdHours && <ul className="mp-points mp-small">
          <li>{t('暂停：断开连接并锁屏，不扣小时数，不用重新开机就能继续，文件和打开的程序都在。', 'Pause: disconnects and locks the Mac. No hours are taken, you can resume without a new start, and files and open apps stay.')}
            {run.keepMachine ? '' : t(`机器租满 ${holdHours} 小时的时候，如果还暂停着就会自动关机；正在用就不打断。`, ` If the Mac is still paused when its ${holdHours} hours end, it is shut down. It is never interrupted while you are using it.`)}</li>
          {canKeep && <li>{t(`保留机器：适合连续几天都用。满 ${holdHours} 小时也不归还，每 24 小时最少扣 ${minStartHours} 小时。`, `Keep machine: for use on several days in a row. It is not returned after ${holdHours} hours, and at least ${minStartHours} hours are taken per 24 hours.`)}</li>}
          <li>{t(`关机：停止扣小时数，归还机器，最长可能等 4.5 小时才能再开。文件保留 ${keepDiskDays} 天，打开的程序会关掉。`, `Shut down: stops the clock and returns the machine. It may take up to 4.5 hours before you can start again. Files are kept for ${keepDiskDays} days and open apps are closed.`)}</li>
        </ul>}
      </>}
    </Card>
  );
}
