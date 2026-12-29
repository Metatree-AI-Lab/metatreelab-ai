import type { MacRun } from './api';
import { usedMinutes } from './hours';
import { dateTime, length, regionName, stateName, stopText } from './text';
import { Badge, Card, None, Table, useLang } from './ui';

const on = ['scheduled', 'starting', 'running', 'pausing', 'paused', 'resuming', 'stopping', 'aborting'];
export const ongoing = (run: MacRun) => on.includes(run.state);

/** The finished sessions. */
export default function MacRecords({ runs, minStartHours }: { runs: MacRun[]; minStartHours: number }) {
  const { lang, t } = useLang();
  const past = runs.filter(run => !ongoing(run));
  return (
    <Card wide title={t('使用记录', 'Usage records')}>
      {past.length ? <Table label={t('使用记录', 'Usage records')} rows={past} id={run => run.id} columns={[
        { name: t('机房和机型', 'Region and model'), cell: run => <b>{regionName(run.region, lang)} · {run.name}</b> },
        { name: t('状态', 'Status'), cell: run => <>
          <Badge>{stateName(run.state, t)}</Badge>
          {stopText(run.stopReason, t) && <small>{stopText(run.stopReason, t)}</small>}
        </> },
        { name: t('开机时间', 'Started'), cell: run => run.startedAt ? dateTime(run.startedAt, lang) : <None /> },
        { name: t('使用时长', 'Time used'), cell: run => run.startedAt && run.endedAt ? length(usedMinutes(run), lang) : <None /> },
        { name: t('扣除时长', 'Hours taken'), cell: run => run.state === 'failed' ? length(0, lang) : length(run.chargedMinutes, lang), number: true },
      ]} /> : <p className="mp-empty">{t('还没有结束的记录。', 'No finished sessions yet.')}</p>}
      <p className="mp-small">{t(`最多显示最近 20 次开机。每次开机最少扣 ${minStartHours} 小时，剩余不够就扣完为止。`, `Up to the latest 20 starts are shown. Each start takes at least ${minStartHours} hours, or all that is left if that is less.`)}</p>
    </Card>
  );
}
