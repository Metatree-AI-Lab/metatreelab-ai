import { useEffect, useRef, useState } from 'react';
import type { Locale } from '../../config/site';
import { selfService, startLink } from '../../data/apply';
import { byDay, macHours, startHours } from '../../data/enterprise';
import * as mac from './mac';
import MacCard from './MacCard';
import { ChooseHours, MyHours } from './MacHours';
import { Records, Traffic } from './MacUsage';
import { length } from './text';
import type { MacActions } from './types';
import { Lang, useLang } from './ui';
import { Guide, usePage } from './usePage';
import './demo.css';

export default function MacDemo({ locale }: { locale: Locale }) {
  const [round, setRound] = useState(0);
  return <Lang.Provider value={locale}><Demo key={round} restart={() => setRound(round + 1)} /></Lang.Provider>;
}

function Demo({ restart }: { restart: () => void }) {
  const { lang, t } = useLang();
  const [state, setState] = useState(mac.newMacState);
  const latest = useRef(state);
  const change = (next: (state: mac.MacState) => mac.MacState) => setState(latest.current = next(latest.current));
  const [model, setModel] = useState('m4');
  const [picked, setPicked] = useState(false);
  const [adding, setAdding] = useState(false);
  const { tools, status, dialog, clear } = usePage();
  const { macs } = state;
  const [run] = macs.runs;
  const starting = macs.runs.find(item => item.state === 'starting')?.id;

  useEffect(() => {
    if (!starting) return;
    const timer = setTimeout(() => { clear(); change(now => mac.ready(now, starting)); }, 2000);
    return () => clearTimeout(timer);
  }, [starting]);

  const actions: MacActions = {
    add: (id, hours) => { change(now => mac.add(now, id, hours)); setAdding(false); },
    start: id => { clear(); change(now => mac.start(now, id)); },
    pause: id => change(now => mac.pause(now, id)),
    resume: id => change(now => mac.resume(now, id)),
    stop: id => change(now => mac.stop(now, id)),
    keep: (id, on) => change(now => mac.keep(now, id, on)),
  };
  const send = (gb: number) => {
    const [next, reached] = mac.send(latest.current, gb);
    clear();
    change(() => next);
    if (reached) tools.say(reached < 100
      ? t(`提醒：送的流量已经用了 ${reached}%。`, `Reminder: ${reached}% of the included traffic is used.`)
      : t('提醒：送的流量用完了，之后从余额扣。', 'Reminder: the included traffic is used up. More is taken from the balance.'));
  };

  const least = startHours(run?.model ?? model);
  const minutes = run?.usedMinutes ?? 0;
  const taken = run?.chargedMinutes ?? 0;
  const rest = run ? macs.hours.find(item => item.model === run.model)?.minutesLeft ?? 0 : 0;
  const finished = run && (run.state === 'paused' || run.state === 'stopped');
  const step = !state.bought ? (picked ? 1 : 0) : !run || run.state === 'starting' ? 2 : finished ? 4 : 3;
  const guide: [string, string][] = [
    [t('先选机房和机型', 'Choose a location and a model'), t('选一款你想用的机型，价格跟着变。', 'Pick the model you would use, and the prices follow.')],
    [t('再定小时数', 'Now choose the hours'), t(`最少 ${macHours.min} 小时。这里不收钱，也不会提交申请。`, `The minimum is ${macHours.min} hours. Nothing is charged here, and no application is sent.`)],
    run ? [t('正在开机', 'The Mac is starting'), t('能连上之前，不扣小时数。', 'Nothing is taken until you can connect.')]
      : [t('点“开机”', 'Press Start'), selfService ? '' : t('自助开机还没开放，这一步是让你看清小时数从哪一刻开始扣。', 'You cannot start a Mac yourself yet. This step shows the moment your hours begin to count.')],
    [t('用一会儿，然后点“暂停”', 'Use it for a while, then press Pause'), t(`能连上了，开始算时间。${byDay(run?.model ?? model) ? '每次开机算一整天' : `每次最少扣 ${least} 小时`}，所以先扣了这些。让时间往前走，看小时数怎么扣；也可以传出一些数据，看流量怎么算。`, `You can connect, so the clock is running. ${byDay(run?.model ?? model) ? 'Each start takes one full day' : `Each session takes at least ${least} hours`}, which is why that much is already gone. Move the time forward and watch the hours, or send some data and watch the traffic.`)],
    run?.state === 'stopped' ? [t('已经关机', 'The Mac is shut down'), t(`文件保留 ${macHours.keepDataDays} 天，剩下的小时数下次接着用。`, `Your files are kept for ${macHours.keepDataDays} days, and the hours left are there for next time.`)]
      : [t('已经暂停，不再扣小时数', 'Paused, and no more hours are taken'), minutes < least * 60
        ? t(`你用了 ${length(minutes, lang)}，${byDay(run?.model ?? model) ? '按一整天扣' : `按最少 ${least} 小时扣`}。还没用到的 ${length(taken - minutes, lang)}，点“继续”可以接着用，不会多扣。`, `You used ${length(minutes, lang)}, and ${byDay(run?.model ?? model) ? 'one full day' : `the minimum of ${least} hours`} was taken. Press Resume to use the other ${length(taken - minutes, lang)} without paying again.`)
        : t(`点“继续”就接着扣。让时间再往前走，也可以看看满 ${macHours.windowHours} 小时会怎样。`, `Press Resume and the clock runs again. Or move the time forward to see what happens after ${macHours.windowHours} hours.`)],
  ];
  const [title, text] = guide[step];
  const next = startLink(lang, 'remote-mac', run?.model ?? model, state.bought || macHours.min);

  return (
    <div className="dm">
      <Guide label={t('云端 Mac 计费步骤', 'How cloud Mac hours work')} step={step} title={title} restart={state.bought ? restart : undefined}
        steps={[t('选机型', 'Model'), t('定小时数', 'Hours'), t('开机', 'Start'), t('使用和暂停', 'Use and pause'), t('看扣了多少', 'See what was taken')]}>
        {text && <p>{text}</p>}
        {run && run.state !== 'starting' && <dl className="dm-figures" aria-live="polite">
          <div><dt>{t('一共', 'In all')}</dt><dd>{length(state.bought * 60, lang)}</dd></div>
          <div><dt>{t('用了', 'Used')}</dt><dd>{length(minutes, lang)}</dd></div>
          <div><dt>{t('扣了', 'Taken')}</dt><dd>{length(taken, lang)}</dd></div>
          <div><dt>{t('还剩', 'Left')}</dt><dd>{length(rest, lang)}</dd></div>
        </dl>}
        {run && (run.state === 'running' || run.state === 'paused') && <div className="dm-actions" role="group" aria-label={t('让时间往前走', 'Move the time forward')}>
          <span>{t('让时间过去：', 'Let time pass: ')}</span>
          {[1, 3, 8, 24].map(hours => <button key={hours} type="button" className="dm-button" onClick={() => { clear(); change(now => mac.pass(now, hours)); }}>{length(hours * 60, lang)}</button>)}
        </div>}
        {run?.state === 'running' && <div className="dm-actions" role="group" aria-label={t('从 Mac 传出数据', 'Send data from the Mac')}>
          <span>{t('从 Mac 传出：', 'Send from the Mac: ')}</span>
          {[1, 5, 10].map(gb => <button key={gb} type="button" className="dm-button" onClick={() => send(gb)}>{gb} GB</button>)}
        </div>}
        {finished && <>
          <a className="dm-button dm-main" href={next.href}>{next.label} →</a>
          {next.note && <p className="dm-small">{next.note}</p>}
        </>}
      </Guide>
      {macs.runs.filter(item => item.state !== 'stopped').map(item => <MacCard key={item.id} run={item} macs={macs} tools={tools} actions={actions} more={() => { setModel(item.model); setAdding(true); }} />)}
      {state.bought > 0 && <MyHours macs={macs} tools={tools} actions={actions} />}
      {macs.traffic && <Traffic traffic={macs.traffic} />}
      {(!state.bought || adding) && <ChooseHours tools={tools} actions={actions} chosen={model} choose={id => { setModel(id); setPicked(true); }} />}
      {macs.runs.some(item => item.state === 'stopped') && <Records runs={macs.runs.filter(item => item.state === 'stopped')} />}
      {status}
      {dialog}
    </div>
  );
}
