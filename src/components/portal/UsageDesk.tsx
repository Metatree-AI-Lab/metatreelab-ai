import { useState, type ReactNode } from 'react';
import { count, seatFee, seen, type Activity, type Usage as Data, type UsageRange } from './ai';
import { day, dateTime, money, vpnRegion } from './text';
import { Badge, Card, Table, useLang, type Column } from './ui';
import { activityText, aiPlanName, alertText, gigabytes, group, lastDays, linesOf, personName, serviceName, sorted, time, usageCsv, type By, type Line, type Service, type SortKey } from './usage';

const PAGE = 50;
const PERIODS = [7, 30, 90, 365];

function save(csv: string, name: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name.replace(/[\\/:*?"<>|]/g, '-');
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Who used what. With `own` it is one person's view of themselves. No requests in here. */
export default function UsageDesk({ data, range, setRange, company, own, activity, more, loading, children }: {
  data: Data; range: UsageRange; setRange: (range: UsageRange) => void; company: string; own?: boolean; loading?: boolean;
  activity?: Activity[]; more?: () => void; children?: ReactNode;
}) {
  const { lang, t } = useLang();
  const [by, setBy] = useState<By>(own ? 'none' : 'person');
  const [service, setService] = useState<Service | 'all'>('all');
  const [who, setWho] = useState('all');
  const [sort, setSort] = useState<[SortKey, boolean]>(['day', false]);
  const [shown, setShown] = useState(PAGE);
  const all = linesOf(data, lang);
  const lines = all.filter(line => (service === 'all' || line.service === service) && (who === 'all' || line.userId === who));
  const rows = sorted(group(lines, by), by === 'none' || by === 'day' || sort[0] !== 'day' ? sort[0] : 'credits', sort[1]);
  const days = PERIODS.find(n => lastDays(n).from === range.from && lastDays(n).to === range.to);
  const total = (field: 'credits' | 'minutes' | 'bytes' | 'count', of?: Service) => all.filter(line => !of || line.service === of).reduce((sum, line) => sum + line[field], 0);

  const first: Record<By, Column<Line>> = {
    person: { name: t('员工', 'Employee'), cell: line => line.key === 'company' ? t('整家公司的专属 VPN', 'Dedicated VPN of the company') : <b>{personName(data.people, line.userId, lang)}</b> },
    service: { name: t('服务', 'Service'), cell: line => <b>{serviceName(line.service, lang)}</b> },
    day: { name: t('日期', 'Date'), cell: line => line.day },
    none: { name: t('日期', 'Date'), cell: line => line.day },
  };
  const columns: Column<Line>[] = [
    first[by],
    ...(by === 'none' ? [
      ...(own ? [] : [{ name: t('员工', 'Employee'), cell: (line: Line) => line.service === 'vpn' ? t('整家公司', 'Whole company') : personName(data.people, line.userId, lang) }]),
      { name: t('服务', 'Service'), cell: (line: Line) => serviceName(line.service, lang) },
      { name: t('用了什么', 'What'), cell: (line: Line) => line.item },
    ] : []),
    { name: t('次数', 'Count'), number: true, cell: line => line.count ? count(line.count) : '—' },
    { name: t('AI 积分', 'AI credits'), number: true, cell: line => line.credits ? count(line.credits) : '—' },
    { name: t('Mac 扣时', 'Mac time'), number: true, cell: line => time(line.minutes, lang) },
    { name: t('流量', 'Data'), number: true, cell: line => line.bytes ? gigabytes(line.bytes) : '—' },
  ];
  const pick = (next: Partial<UsageRange>) => {
    const { from, to } = { ...range, ...next };
    if (from && to && from <= to) { setRange({ ...range, from, to }); setShown(PAGE); }
  };
  const sorts: [SortKey, string][] = [...(by === 'none' || by === 'day' ? [['day', t('日期', 'Date')] as [SortKey, string]] : []), ['credits', t('AI 积分', 'AI credits')], ['count', t('次数', 'Count')], ['minutes', t('Mac 扣时', 'Mac time')], ['bytes', t('流量', 'Data')]];
  const { yes, no } = seen(lang, own);
  return (
    <div className="mp-grid">
      {!own && data.alerts.length > 0 && <Card wide title={t('需要留意', 'Needs a look')}>
        <ul className="mp-list">{data.alerts.map((alert, n) => <li key={n}><span>{alertText(alert, data.people, lang)}</span>{alert.at && <span className="mp-small">{dateTime(alert.at, lang)}</span>}</li>)}</ul>
      </Card>}
      <div className="mp-filters mp-wide">
        <div className="mp-tabs" role="group" aria-label={t('时间', 'Period')}>
          {PERIODS.map(n => <button key={n} type="button" aria-pressed={n === days} disabled={loading} onClick={() => pick(lastDays(n))}>{t(`${n} 天`, `${n} days`)}</button>)}
        </div>
        <label>{t('从', 'From')}<input type="date" value={range.from} max={range.to} onChange={event => pick({ from: event.target.value })} /></label>
        <label>{t('到', 'To')}<input type="date" value={range.to} min={range.from} max={lastDays(1).to} onChange={event => pick({ to: event.target.value })} /></label>
      </div>
      <div className="mp-tiles mp-wide">
        {([
          [t('AI 积分', 'AI credits'), count(total('credits'))], [t('AI 次数', 'AI requests'), count(total('count', 'ai'))],
          [t('云端 Mac 扣时', 'Cloud Mac time'), time(total('minutes'), lang)], own ? [t('云端 Mac 流量', 'Cloud Mac data'), gigabytes(total('bytes', 'mac'))] : [t('专属 VPN 流量', 'Dedicated VPN data'), gigabytes(total('bytes', 'vpn'))],
        ] as const).map(([name, value]) => <section key={name} className="mp-card"><h2>{name}</h2><strong className="mp-big">{value}</strong></section>)}
      </div>
      {!own && <Card wide title={t('员工', 'Employees')}>
        <Table label={t('员工', 'Employees')} rows={data.people} id={person => person.id} columns={[
          { name: t('员工', 'Employee'), cell: person => <><b>{person.name || person.email}</b><small>{person.active ? person.email : t('账号已停用', 'Account disabled')}</small></> },
          { name: t('AI 席位', 'AI seat'), cell: person => person.ai ? <><b>{aiPlanName(person.ai.plan)}</b><small>{t(`每月 ${money(seatFee(person))}`, `${money(seatFee(person))} a month`)}</small></> : '—' },
          { name: t('本月积分和上限', 'Credits and limit this month'), number: true, cell: person => person.ai ? `${count(person.ai.used)} / ${count(person.aiLimit === null ? person.ai.credits : Math.min(person.aiLimit, person.ai.credits))}` : '—' },
          { name: t('密钥最近使用', 'Key last used'), cell: person => person.aiKeyUsedAt ? dateTime(person.aiKeyUsedAt, lang) : '—' },
          { name: 'VPN', cell: person => person.vpn.length ? person.vpn.map(seat => <span key={seat.plan} className="mp-block">{{
            invited: t('等本人接受', 'Invitation open'), accepted: t('还没领配置', 'No configuration yet'),
            configured: seat.configuredAt ? t(`${day(seat.configuredAt, lang)} 领了配置`, `Configured ${day(seat.configuredAt, lang)}`) : t('已领配置', 'Configured'), paused: t('套餐暂停中', 'Plan paused'),
          }[seat.state]}（{vpnRegion(seat.region, lang)}）</span>) : '—' },
        ]} />
      </Card>}
      <Card wide title={t('用量', 'Usage')} action={<button type="button" className="mp-button" disabled={!lines.length} onClick={() => save(usageCsv(lines, data.people, lang), `${company} ${t('用量', 'usage')} ${range.from} ${range.to}.csv`)}>{t('导出 CSV', 'Export CSV')}</button>}>
        <div className="mp-filters">
          {!own && <div className="mp-tabs" role="group" aria-label={t('怎么汇总', 'Group by')}>
            {([['person', t('按员工', 'By employee')], ['service', t('按服务', 'By service')], ['day', t('按日期', 'By date')], ['none', t('明细', 'Details')]] as [By, string][]).map(([id, name]) => <button key={id} type="button" aria-pressed={id === by} onClick={() => { setBy(id); setSort([id === 'none' || id === 'day' ? 'day' : 'credits', false]); setShown(PAGE); }}>{name}</button>)}
          </div>}
          <label>{t('服务', 'Service')}<select value={service} onChange={event => setService(event.target.value as Service | 'all')}>
            <option value="all">{t('全部', 'All')}</option>{(own ? ['ai', 'mac'] as const : ['ai', 'mac', 'vpn'] as const).map(id => <option key={id} value={id}>{serviceName(id, lang)}</option>)}
          </select></label>
          {!own && <label>{t('员工', 'Employee')}<select value={who} onChange={event => setWho(event.target.value)}>
            <option value="all">{t('全部', 'All')}</option>{data.people.map(person => <option key={person.id} value={person.id}>{person.name || person.email}</option>)}
          </select></label>}
          <label>{t('排序', 'Sort')}<select value={`${sort[0]} ${sort[1] ? 'up' : 'down'}`} onChange={event => { const [key, way] = event.target.value.split(' '); setSort([key as SortKey, way === 'up']); }}>
            {sorts.flatMap(([key, name]) => [
              <option key={key} value={key + ' down'}>{name} {key === 'day' ? t('从新到旧', 'newest first') : t('从多到少', 'highest first')}</option>,
              <option key={key + 'up'} value={key + ' up'}>{name} {key === 'day' ? t('从旧到新', 'oldest first') : t('从少到多', 'lowest first')}</option>,
            ])}
          </select></label>
        </div>
        {rows.length ? <Table label={t('用量', 'Usage')} rows={rows.slice(0, shown)} id={line => line.key} columns={columns} /> : <p className="mp-empty">{t('这段时间没有使用。', 'Nothing was used in this period.')}</p>}
        {rows.length > shown && <button type="button" className="mp-button" onClick={() => setShown(shown + PAGE * 2)}>{t(`再看一些（共 ${count(rows.length)} 行）`, `Show more (${count(rows.length)} rows)`)}</button>}
        <p className="mp-small">{t('日期按你所在的时区算，专属 VPN 的流量按 UTC 日期算。', 'Dates are in your time zone. Dedicated VPN data is counted by UTC date.')}</p>
      </Card>
      {!own && <Card wide title={t('VPN 能看到什么', 'What is known about the VPN')}>
        <p>{t('VPN 只有整台服务器的流量，没有每个人的流量，也没有每个人最近一次连接的时间。因为我们不记访问日志，服务器分不出流量是谁的。这里能看到的是谁有席位、有没有领配置。', 'For the VPN there is only the data of the server as a whole. There is no data per person and no time of their last connection, because we keep no access logs and the server does not tell people apart. You can see who has a seat and whether they collected their configuration.')}</p>
      </Card>}
      {children}
      {data.older.length > 0 && <Card wide title={t('一年以前的每月汇总', 'Monthly totals from over a year ago')}>
        <Table label={t('每月汇总', 'Monthly totals')} rows={data.older.slice(0, 200)} id={row => [row.month, row.service, row.userId, row.item].join()} columns={[
          { name: t('月份', 'Month'), cell: row => row.month },
          ...(own ? [] : [{ name: t('员工', 'Employee'), cell: (row: Data['older'][number]) => row.service === 'vpn' ? t('整家公司', 'Whole company') : personName(data.people, row.userId, lang) }]),
          { name: t('服务', 'Service'), cell: row => serviceName(row.service, lang) },
          { name: t('AI 积分', 'AI credits'), number: true, cell: row => row.credits ? count(row.credits) : '—' },
          { name: t('Mac 扣时', 'Mac time'), number: true, cell: row => time(row.minutes, lang) },
          { name: t('流量', 'Data'), number: true, cell: row => row.bytes ? gigabytes(row.bytes) : '—' },
        ]} />
      </Card>}
      {activity && <Card wide title={t('操作记录', 'Activity')}>
        {activity.length ? <Table label={t('操作记录', 'Activity')} rows={activity} id={row => row.id} columns={[
          { name: t('时间', 'Time'), cell: row => dateTime(row.at, lang) },
          { name: t('谁', 'Who'), cell: row => row.by },
          { name: t('做了什么', 'What'), cell: row => activityText(row, lang) },
        ]} /> : <p className="mp-empty">{t('还没有记录。以后谁加了员工、改了席位或上限，都会记在这里。', 'Nothing yet. When somebody adds an employee or changes a seat or a limit, it appears here.')}</p>}
        {more && <button type="button" className="mp-button" onClick={more}>{t('再看一些', 'Show more')}</button>}
      </Card>}
      <Card wide title={own ? t('公司能看到你的什么', 'What your company can see about you') : t('这里记录什么', 'What is recorded here')}>
        <div className="mp-seen">
          <div><h3><Badge good>{own ? t('能看到', 'Can see') : t('记录', 'Recorded')}</Badge></h3><ul className="mp-points">{yes.map(text => <li key={text}>{text}</li>)}</ul></div>
          <div><h3><Badge>{own ? t('看不到，我们也不记录', 'Cannot see, and we do not record it') : t('不记录', 'Not recorded')}</Badge></h3><ul className="mp-points">{no.map(text => <li key={text}>{text}</li>)}</ul></div>
        </div>
        <p className="mp-small">{t('明细保留 12 个月，之后只留每人每月的合计。', 'Details are kept for 12 months. After that, only monthly totals per person remain.')}</p>
        {!own && <p>{t('开始使用前，请先书面告诉员工公司会看到哪些数据。有些地方的法律要求提前通知，比如澳洲新州要求至少提前 14 天，具体请问你们的律师。', 'Tell your employees in writing what the company can see before you start. Some places require notice in advance; New South Wales in Australia, for example, asks for at least 14 days. Check with your lawyer.')}</p>}
      </Card>
    </div>
  );
}
