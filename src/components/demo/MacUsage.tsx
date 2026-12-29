import { overagePrice } from '../../data/enterprise';
import { dateTime, length, macName, stateName } from './text';
import type { MacRun, MacTraffic } from './types';
import { Badge, Card, Facts, PriceText, Table, useLang } from './ui';

const gb = (bytes: number) => (bytes / 1e9).toLocaleString('en-AU', { maximumFractionDigits: 1 }) + ' GB';

export function Traffic({ traffic: { includedBytes: included, usedBytes: used } }: { traffic: MacTraffic }) {
  const { t } = useLang();
  const left = Math.max(0, included - used);
  return (
    <Card title={t('网络流量', 'Network traffic')}>
      <Facts rows={[
        [t('已用', 'Used'), gb(used)],
        [t('剩余', 'Left'), `${gb(left)} / ${gb(included)}`],
        ...(used > included ? [[t('超出', 'Beyond the included traffic'), gb(used - included)] as [string, string]] : []),
      ]} />
      <progress max={included} value={included - left} aria-label={t('已用流量', 'Traffic used')} />
      {left <= 0 ? <p className="dm-warn"><PriceText text={t(`送的流量用完了，之后每 GB ${overagePrice}，从余额扣。余额不够时 Mac 会暂停，不会欠费。`, `The included traffic is used up. Each further GB is ${overagePrice}, taken from the balance. If the balance is too low, the Mac pauses, so nothing is owed.`)} /></p>
        : left <= included * 0.2 && <p className="dm-warn">{t('送的流量已经用了 80% 以上。', 'More than 80% of the included traffic is used.')}</p>}
      <p className="dm-small">{t('只算从 Mac 传出去的数据，包括桌面画面。小时数越多，送的流量按比例越多。', 'Only data sent out of the Mac counts, including the desktop picture. More hours come with more traffic, in proportion.')}</p>
    </Card>
  );
}

/** The finished sessions. */
export function Records({ runs }: { runs: MacRun[] }) {
  const { lang, t } = useLang();
  const reasons = { user: '', hours: t('小时数用完，自动关机', 'Shut down because the hours ran out'), held: t('暂停到期，自动关机', 'Shut down because the pause ended') };
  return (
    <Card title={t('使用记录', 'Usage records')}>
      <Table label={t('使用记录', 'Usage records')} rows={runs} columns={[
        { name: t('机房和机型', 'Region and model'), cell: run => <b>{macName(run, lang)}</b> },
        { name: t('状态', 'Status'), cell: run => <><Badge>{stateName(run.state, t)}</Badge>{reasons[run.stopReason!] && <small>{reasons[run.stopReason!]}</small>}</> },
        { name: t('开机时间', 'Started'), cell: run => dateTime(run.startedAt!, lang) },
        { name: t('使用时长', 'Time used'), cell: run => length(run.usedMinutes, lang) },
        { name: t('扣除时长', 'Hours taken'), cell: run => length(run.chargedMinutes, lang), number: true },
      ]} />
    </Card>
  );
}
