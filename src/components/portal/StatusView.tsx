import { useEffect, useState } from 'react';
import { describe, ours, serviceName, stateText, type Maintenance, type Outage, type Region, type ServiceStatus } from './status';
import { dateTime } from './text';
import type { Tools } from './types';
import { Badge, Card, Table, useLang } from './ui';

const REFRESH = 60_000;

export default function StatusView({ tools: { request } }: { tools: Pick<Tools, 'request'> }) {
  const { lang, t } = useLang();
  // Undefined while loading, null when it could not be read: an old "working" must not stay on the page.
  const [status, setStatus] = useState<ServiceStatus | null>();
  useEffect(() => {
    let stopped = false;
    const load = () => request<ServiceStatus>('/service-status').then(ours, () => null).then(next => { if (!stopped) setStatus(next); });
    load();
    const timer = setInterval(load, REFRESH);
    return () => { stopped = true; clearInterval(timer); };
  }, [request]);
  if (!status) return <p role="status">{status === undefined ? t('正在读取…', 'Loading…') : t('暂时读不到状态，过一分钟会自动再试。', 'The status can’t be loaded right now. We’ll try again in a minute.')}</p>;

  const time = (iso: string) => dateTime(iso, lang);
  const list = (items: (Outage | Maintenance)[], empty: string) => items.length ? <ul className="mp-incidents">{items.map((item, i) => {
    const { title, lines } = describe(item, lang, t, time);
    return <li key={i}><strong>{title}</strong>{lines.map(line => <p key={line}>{line}</p>)}</li>;
  })}</ul> : <p className="mp-empty">{empty}</p>;
  return (
    <div className="mp-grid">
      <Card wide title={t('各地区', 'Locations')}>
        {status.regions.length ? <Table<Region> label={t('各地区状态', 'Status by location')} rows={status.regions} id={r => r.service + r.region} columns={[
          { name: t('服务', 'Service'), cell: r => serviceName(r.service, lang) },
          { name: t('地区', 'Location'), cell: r => r.name[lang] },
          { name: t('状态', 'Status'), cell: r => <Badge good={r.state === 'ok'}>{stateText(r.state, t)}</Badge> },
          { name: t('检查时间', 'Checked'), cell: r => r.checkedAt ? time(r.checkedAt) : '—' },
        ]} /> : <p className="mp-empty">{t('还没有检查结果。', 'There are no check results yet.')}</p>}
        <p>{t(
          `每 ${status.checkEveryMinutes} 分钟检查一次：VPN 查服务器能不能连，云端 Mac 查远程桌面的入口，不包括还有没有机器可租。`,
          `Checked every ${status.checkEveryMinutes} minutes: whether each VPN server can be reached, and whether the remote desktop entrance for Macs responds. It does not show whether a Mac is free to rent.`,
        )}</p>
      </Card>
      <Card wide title={t('正在处理和计划中的', 'Current and planned')}>
        {list([...status.current, ...status.maintenance], t('现在没有故障，也没有安排维护。', 'There are no outages and no maintenance is planned.'))}
      </Card>
      <Card wide title={t(`最近 ${status.historyDays} 天的记录`, `Last ${status.historyDays} days`)}>
        {list(status.history, t('没有故障或维护记录。', 'No outages or maintenance on record.'))}
        {status.recordedSince && <p>{t(`记录从 ${time(status.recordedSince)} 开始。`, `Records start on ${time(status.recordedSince)}.`)}</p>}
      </Card>
    </div>
  );
}
