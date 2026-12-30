import { monthOf, recentMonths, spending, spentCents, type Group } from './ledger';
import { describe, spendingCsv } from './statement';
import { dateTime, day, money, monthName, signed } from './text';
import type { Admin } from './types';
import { Card, Table, useLang } from './ui';
import { useMonth } from './useMonth';

export default function SpendingView({ company, ledger, proxyPay, query, tools }: Admin) {
  const { lang, t } = useLang();
  const asked = query.get('month') ?? '';
  const chosen = asked === 'all' || /^\d{4}-(0[1-9]|1[0-2])$/.test(asked) ? asked : monthOf(new Date());
  const month = chosen === 'all' ? undefined : chosen;
  const type = query.get('type');
  const group: Group = type === 'vpn' || type === 'mac' || type === 'ai' || type === 'proxy-pay' ? type : 'all';
  const { ready, failed, retry } = useMonth(ledger, month);
  const rows = ready ? spending(ledger.entries, group, month) : [];
  const months = [...new Set([...recentMonths(12), ...(month ? [month] : [])])];
  const period = month ? monthName(month, lang) : t('全部时间', 'All time');
  const groups: [Group, string][] = [['all', t('全部', 'All')], ['vpn', 'VPN'], ['mac', t('云端 Mac', 'Cloud Mac')], ['ai', 'AI'], ...(proxyPay || group === 'proxy-pay' ? [['proxy-pay', t('代付订阅', 'Subscriptions')] as [Group, string]] : [])];
  const filter = (next: { month?: string; type?: string }) => tools.go({ view: 'spending', month: chosen, type: group, ...next }, true);

  function download() {
    const url = URL.createObjectURL(new Blob([spendingCsv(rows, lang)], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    const kind = group === 'all' ? '' : ' ' + groups.find(([id]) => id === group)![1];
    link.href = url;
    link.download = `${company} ${t('消费明细', 'spending')}${kind} ${month ?? t('全部时间', 'all time')}.csv`.replace(/[\\/:*?"<>|]/g, '-');
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
  return (
    <div className="mp-grid">
      <div className="mp-filters mp-wide">
        <div className="mp-tabs" role="group" aria-label={t('消费类型', 'Spending type')}>
          {groups.map(([id, name]) => <button key={id} type="button" aria-pressed={id === group} onClick={() => filter({ type: id })}>{name}</button>)}
        </div>
        <label>{t('月份', 'Month')}
          <select value={chosen} onChange={event => filter({ month: event.target.value })}>
            {months.map(value => <option key={value} value={value}>{monthName(value, lang)}</option>)}
            <option value="all">{t('全部时间', 'All time')}</option>
          </select>
        </label>
        <button type="button" className="mp-button" disabled={!rows.length} onClick={download}>{t('导出 CSV', 'Export CSV')}</button>
      </div>
      <Card wide title={period} action={ready && <strong className="mp-big" data-total={spentCents(rows)}>{money(spentCents(rows))}</strong>}>
        {!ready ? (failed
          ? <p role="alert">{t('流水没有读完整，暂时不能合计。', 'The records were not fully loaded, so there is no total yet.')} <button type="button" className="mp-link" onClick={retry}>{t('重试', 'Try again')}</button></p>
          : <p role="status">{t(`正在读取流水，已读 ${ledger.entries.length} 条…`, `Loading records, ${ledger.entries.length} so far…`)}</p>)
          : rows.length ? <Table label={t('消费明细', 'Spending details')} rows={rows} id={entry => entry.id} columns={[
            { name: t('时间', 'Time'), cell: entry => dateTime(entry.at, lang) },
            { name: t('类型', 'Type'), cell: entry => describe(entry, lang).type },
            { name: t('项目', 'Item'), cell: entry => {
              const about = describe(entry, lang);
              return [about.product, about.region, about.model].filter(Boolean).join(' · ');
            } },
            { name: t('数量', 'Quantity'), cell: entry => entry.quantity === undefined ? '—' : `${entry.quantity} ${describe(entry, lang).unit}` },
            { name: t('账期', 'Period'), cell: entry => !entry.periodStart || !entry.periodEnd ? '—'
              : `${day(entry.periodStart, lang)} – ${day(entry.periodEnd, lang)}` },
            { name: t('金额', 'Amount'), cell: entry => signed(entry.amountCents), number: true },
            { name: t('余额', 'Balance'), cell: entry => money(entry.balanceAfterCents), number: true },
          ]} /> : <p className="mp-empty">{t('这段时间没有消费。', 'No spending in this period.')}</p>}
      </Card>
      <p className="mp-wide mp-small">{t('合计为扣费减去退回余额的金额，不含充值和余额调整，这两项在“充值”页。时间和月份按你所在的时区显示。', 'The total is charges minus amounts returned to your balance. Top-ups and balance adjustments are not included; they are on the Top-ups page. Times and months are in your time zone.')}</p>
    </div>
  );
}
