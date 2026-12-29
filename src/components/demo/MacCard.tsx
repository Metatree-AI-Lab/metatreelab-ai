import { byDay, macHours, startHours } from '../../data/enterprise';
import { selfService } from '../../data/apply';
import { heldUntil, minutesLeft, pauseEnds, usableMinutes } from './hours';
import { dateTime, length, macName, stateName } from './text';
import type { MacActions, MacRun, Macs, Tools } from './types';
import { Badge, Card, Facts, useLang } from './ui';

const { keepDataDays: days, windowHours, graceMinutes } = macHours;

/** One Mac that is on or paused. `more` leads to where hours are added. */
export default function MacCard({ run, macs, tools, actions, more }: { run: MacRun; macs: Macs; tools: Tools; actions: MacActions; more: () => void }) {
  const { lang, t } = useLang();
  const name = macName(run, lang);
  const used = run.usedMinutes;
  const least = startHours(run.model);
  const day = byDay(run.model);
  const paused = run.state === 'paused';
  const held = heldUntil(run);
  const usable = usableMinutes(macs, run);
  const addMore = <button type="button" className="dm-link" onClick={more}>{selfService ? t('加买小时数', 'Buy more hours') : t('再加小时数', 'Add more hours')} →</button>;

  async function stop() {
    if (await tools.ask({
      title: t(`关机 ${name}？`, `Shut down ${name}?`),
      body: (used < least * 60 ? day ? t('这一天还没用完，现在关机也算用掉一天。', 'This day is not over. Shutting down now still uses the whole day. ') : t(`这次还没用满 ${least} 小时，关机仍按 ${least} 小时扣，剩余不够就扣完为止。`, `This session is under ${least} hours, and ${least} hours are still taken, or all that is left if that is less. `) : '')
        + t(`文件保留 ${days} 天，之后清掉。`, `Your files are kept for ${days} days and then deleted.`),
      action: t('确认关机', 'Shut down'),
    })) { actions.stop(run.id); tools.say(t('已关机，计时停了。用了多久见使用记录。', 'Shut down, and the clock has stopped. See the usage records for the time.')); }
  }
  async function pause() {
    let keep = false;
    if (!run.keepMachine) {
      const over = pauseEnds(run);
      const enough = minutesLeft(macs, run.model) >= least * 60;
      const cost = used < least * 60 ? t(`这次用了 ${length(used, lang)}，机器归还时补足到 ${least} 小时，剩余不够就扣完为止。`, `You used ${length(used, lang)}; ${least} hours are taken in all when the Mac goes back, or all that is left if that is less.`)
        : t(`这次只扣已经用的 ${length(used, lang)}。`, `Only the ${length(used, lang)} you used are taken.`);
      const answer = await tools.ask({
        title: t('明天还用这台 Mac 吗？', 'Will you use this Mac tomorrow?'),
        body: <ul className="dm-points">
          <li>{enough ? t(`还用：机器一直留着，不用重新开机就能继续。${day ? '每天扣一天' : `每 ${windowHours} 小时最少扣 ${least} 小时`}，不满 ${windowHours} 小时按比例。`, `Yes: the Mac is kept, and you can resume without a new start. ${day ? 'One day is taken per day' : `At least ${least} hours are taken per ${windowHours} hours`}, or a proportional part.`)
            : t(`还用：要保留机器，至少得剩 ${least} 小时，请先加小时数。`, `Yes: keeping the Mac needs at least ${least} hours left, so add more first.`)}</li>
          <li>{over ? t(`不用：机器已经满 ${windowHours} 小时，现在就归还，文件保留 ${days} 天。`, `No: the Mac’s ${windowHours} hours are over, so it goes back now. Files are kept for ${days} days. `)
            : t(`不用：机器留到 ${dateTime(run.windowEndsAt!, lang)}，这之前不用重新开机就能继续。到时没继续就归还，文件保留 ${days} 天。`, `No: the Mac stays until ${dateTime(run.windowEndsAt!, lang)}, and until then you can resume without a new start. After that it goes back, and files are kept for ${days} days. `)}{cost}</li>
        </ul>,
        other: enough ? t('不用，只暂停', 'No, just pause') : undefined,
        action: enough ? t('还用，保留机器', 'Yes, keep it') : t('暂停', 'Pause'),
      });
      if (!answer) return;
      keep = enough && answer === true;
    }
    if (keep) actions.keep(run.id, true);
    actions.pause(run.id);
    tools.say(t('暂停了，不再扣小时数。', 'Paused. No more hours are taken.'));
  }
  async function keep() {
    const on = !run.keepMachine;
    const over = paused && pauseEnds({ ...run, keepMachine: false });
    if (await tools.ask({
      title: on ? t('保留这台机器？', 'Keep this Mac?') : t('不再保留这台机器？', 'Stop keeping this Mac?'),
      body: on ? t(`满 ${windowHours} 小时也不归还，第二天不用重新开机就能继续。保留期间${day ? '每天扣一天' : `每 ${windowHours} 小时最少扣 ${least} 小时`}，不满 ${windowHours} 小时按比例。剩余不足 ${least} 小时会自动取消保留。`, `The Mac is not returned after ${windowHours} hours, so you can go on the next day without a new start. While it is kept, ${day ? 'one day is taken per day' : `at least ${least} hours are taken per ${windowHours} hours`}, or a proportional part. It is no longer kept once fewer than ${least} hours are left.`)
        : over ? t(`机器已经满 ${windowHours} 小时，取消保留就会关机。文件保留 ${days} 天。`, `The Mac’s ${windowHours} hours are over, so it is shut down. Files are kept for ${days} days.`)
        : t(`之后满 ${windowHours} 小时的时候如果正暂停着，机器会归还，文件保留 ${days} 天。`, `If the Mac is paused when its ${windowHours} hours end, it is returned. Files are kept for ${days} days.`),
      action: on ? t('保留机器', 'Keep machine') : t('取消保留', 'Stop keeping'),
    })) { actions.keep(run.id, on); tools.say(on ? t('机器会一直保留。', 'The Mac will be kept.') : t('已取消保留。', 'The Mac is no longer kept.')); }
  }

  return (
    <Card title={name} action={<Badge good={run.state === 'running'}>{stateName(run.state, t)}</Badge>}>
      {run.state === 'starting' ? <p>{t('机器正在准备，能连上才开始计时。', 'The Mac is getting ready. The clock starts once you can connect.')}</p> : <>
        <Facts rows={[
          [t('已用时长', 'Time used'), length(used, lang)],
          [t('本次已扣时长', 'Hours taken so far'), length(run.chargedMinutes, lang)],
          [t('还剩小时数', 'Hours left after that'), length(minutesLeft(macs, run.model), lang)],
          ...(paused ? [[t('机器保留到', 'Mac kept until'), held ? dateTime(held, lang) : t('你关机为止', 'You shut it down')] as [string, string]] : []),
        ]} />
        {run.endsAt && <p className="dm-warn">{t('小时数快用完了，用完会自动暂停。', 'The hours are running out, and the Mac pauses when they do.')} {addMore}</p>}
        {paused && usable < 1 && <p className="dm-warn">{t(`小时数用完了，所以暂停了。${graceMinutes} 分钟内加小时数就能继续，不加就关机。`, `Paused because the hours ran out. Add more within ${graceMinutes} minutes to go on, or the Mac is shut down.`)} {addMore}</p>}
        <div className="dm-actions">
          {paused ? <button type="button" className="dm-button dm-main" disabled={usable < 1} onClick={() => { actions.resume(run.id); tools.say(t('接着用，重新开始计时。', 'You can go on. The clock is running again.')); }}>{t('继续', 'Resume')}</button>
            : <button type="button" className="dm-button" onClick={pause}>{t('暂停', 'Pause')}</button>}
          <button type="button" className="dm-button" onClick={stop}>{t('关机', 'Shut down')}</button>
          <button type="button" className="dm-button" aria-pressed={run.keepMachine} onClick={keep}>{t('保留机器：', 'Keep machine: ')}{run.keepMachine ? t('开', 'on') : t('关', 'off')}</button>
        </div>
        <ul className="dm-points dm-small">
          <li>{t('暂停：不扣小时数，不用重新开机就能继续。', 'Pause: no hours are taken, and you can resume without a new start.')}
            {run.keepMachine ? '' : t(`满 ${windowHours} 小时的时候，如果还暂停着就会自动关机；正在用就不打断。`, ` If the Mac is still paused when its ${windowHours} hours end, it is shut down. It is never interrupted while you are using it.`)}</li>
          <li>{t(`保留机器：适合连续几天都用。满 ${windowHours} 小时也不归还，${day ? '每天扣一天' : `每 ${windowHours} 小时最少扣 ${least} 小时`}。`, `Keep machine: for use on several days in a row. It is not returned after ${windowHours} hours, and ${day ? 'one day is taken per day' : `at least ${least} hours are taken per ${windowHours} hours`}.`)}</li>
          <li>{t(`关机：停止扣小时数，归还机器，清理完才能再开。文件保留 ${days} 天。`, `Shut down: stops the clock and returns the Mac, which is cleaned before it can start again. Files are kept for ${days} days.`)}</li>
        </ul>
      </>}
    </Card>
  );
}
