import { useState, type SubmitEvent } from 'react';
import { keptPurchase } from './purchase';
import type { Billing, BillingDocument, PaymentRequest } from './api';
import { amountIn, countries, documentName, fileName, isOpen } from './billing';
import { day, money, monthName } from './text';
import type { Admin, Tools } from './types';
import { Badge, Card, Copy, Facts, Table, useLang } from './ui';

export default function BillingView({ billing, tools }: Admin) {
  const { t } = useLang();
  if (!billing) return <Card wide title={t('发票和账单', 'Billing')}><p>{t('暂未开放。', 'Not open yet.')}</p></Card>;
  return (
    <div className="mp-grid">
      {billing.requests.filter(isOpen).map(request => <Request key={request.id} request={request} tools={tools} />)}
      <Documents billing={billing} tools={tools} />
      <Profile billing={billing} tools={tools} />
    </div>
  );
}

function Request({ request, tools }: { request: PaymentRequest; tools: Tools }) {
  const { lang, t } = useLang();
  const { bank, number, currency, amountCents, receivedCents } = request;
  const overseas = request.transfer === 'overseas';
  const rows: [string, string | undefined][] = [
    [t('账户名', 'Account name'), bank?.accountName], ['BSB', bank?.bsb], [t('账号', 'Account number'), bank?.accountNumber],
    ['SWIFT', bank?.swift], [t('银行', 'Bank'), bank?.bankName], [t('银行地址', 'Bank address'), bank?.bankAddress],
  ];
  return (
    <Card wide title={t(`付款单 ${number}`, `Payment request ${number}`)} action={<Badge>{receivedCents ? t(`已到账 ${money(receivedCents)}`, `${money(receivedCents)} received`) : t('等你付款', 'Waiting for your payment')}</Badge>}>
      <strong className="mp-big">{amountIn(amountCents, currency)}</strong>
      <Facts rows={[
        ...rows.filter((row): row is [string, string] => Boolean(row[1])),
        [t('付款编号（转账时一定要写）', 'Payment reference (required)'), <b>{number}</b>],
        // A calendar day, the same everywhere.
        [t('请在这天前付款', 'Pay by'), day(request.validUntil + 'T00:00:00', lang)],
      ]} />
      <p>{t('钱到账并核对后，余额按实际收到的金额增加，发票会出现在下面。', 'Once the money has arrived and been checked, your balance goes up by the amount received and the invoice appears below.')}{' '}
        {overseas && t('转账和中间行的手续费由你承担，余额按我们收到的澳元计算。', 'You pay the transfer and intermediary bank fees. Your balance goes up by the Australian dollars we receive.')}</p>
      <div className="mp-actions-left">
        <button type="button" className="mp-button mp-main" disabled={tools.busy} onClick={() => tools.download(`/business/billing/requests/${request.id}/pdf?lang=${lang}`, t(`付款单 ${number}.pdf`, `Payment request ${number}.pdf`))}>{t('下载付款单', 'Download PDF')}</button>
        <Copy text={number} label={t('复制付款编号', 'Copy reference')} />
      </div>
    </Card>
  );
}

function Documents({ billing, tools }: { billing: Billing; tools: Tools }) {
  const { lang, t } = useLang();
  const [older, setOlder] = useState<{ documents: BillingDocument[]; more: boolean }>();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const known = new Set(billing.documents.map(document => document.id));
  const rows = [...billing.documents, ...(older?.documents ?? []).filter(document => !known.has(document.id))];
  const title = t('收据、发票和月结单', 'Receipts, invoices and statements');

  async function load() {
    setLoading(true);
    setFailed(false);
    try {
      const page = await tools.request<Billing>('/business/billing?before=' + rows.at(-1)!.id);
      setOlder({ documents: [...rows, ...page.documents], more: page.more });
    } catch { setFailed(true); }
    setLoading(false);
  }
  const save = (document: BillingDocument, type: 'pdf' | 'csv') => (
    <button type="button" className="mp-button" disabled={tools.busy} aria-label={`${type.toUpperCase()} ${document.number}`}
      onClick={() => tools.download(`/business/billing/documents/${document.id}/${type}?lang=${lang}`, fileName(document, type, lang))}>{type.toUpperCase()}</button>
  );
  return (
    <Card wide title={title}>
      {rows.length ? <Table label={title} rows={rows} id={document => document.id} columns={[
        { name: t('日期', 'Date'), cell: document => day(document.issuedAt, lang) },
        { name: t('文件', 'Document'), cell: document => <><b>{documentName(document, lang)}</b><small>{document.number}</small></> },
        { name: t('说明', 'About'), cell: document => document.month ? t(`${monthName(document.month, lang)}用掉的金额`, `Used in ${monthName(document.month, lang)}`)
          : document.original ? t(`更正 ${document.original}`, `Corrects ${document.original}`) : t('充值', 'Top-up') },
        { name: 'GST', cell: document => document.gstCents === null ? '—' : money(document.gstCents), number: true },
        { name: t('金额', 'Amount'), cell: document => money(document.amountCents), number: true },
        { name: t('下载', 'Download'), cell: document => <span className="mp-actions-left">{save(document, 'pdf')}{document.month && save(document, 'csv')}</span> },
      ]} /> : <p className="mp-empty">{t('还没有文件。充值到账后，收据或发票会出现在这里；每个月结束后出一份月结单。', 'Nothing here yet. A receipt or an invoice appears once a top-up arrives, and a statement after each month.')}</p>}
      {(older ? older.more : billing.more) && <>
        {failed && <p role="alert">{t('没有读取成功，请再试一次。', 'Could not load. Please try again.')}</p>}
        <button type="button" className="mp-button" disabled={loading} onClick={load}>{loading ? t('正在读取…', 'Loading…') : t('查看更早的文件', 'Show earlier documents')}</button>
      </>}
      <p className="mp-small">{t('月结单按悉尼时间划分月份，列出期初余额、每一笔流水和期末余额。', 'Statements follow the calendar month in Sydney, with the opening balance, every entry and the closing balance.')}</p>
    </Card>
  );
}

function Profile({ billing: { profile }, tools }: { billing: Billing; tools: Tools }) {
  const { lang, t } = useLang();
  const [country, setCountry] = useState(profile.country ?? '');
  const optional = t('（选填）', ' (optional)');
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries([...new FormData(event.currentTarget)].map(([name, value]) => [name, String(value).trim()]));
    if (await tools.act(() => tools.request('/business/billing/profile', 'PUT', data),
      profile.country ? t('开票资料已保存。', 'Your billing details are saved.') : t('开票资料已保存，可以去充值了。', 'Your billing details are saved. You can top up now.'))
      && !profile.country && keptPurchase()) tools.go({ view: 'topups' });
  }
  return (
    <Card wide title={t('开票资料', 'Billing details')}>
      <p>{t('只用在以后开的文件上，已经开出的不会变。', 'Used for documents issued from now on. Earlier ones do not change.')}</p>
      <form className="mp-form mp-two" onSubmit={submit}>
        <label>{t('开票名称', 'Billing name')}<input name="name" defaultValue={profile.name} maxLength={200} pattern=".*\S.*" autoComplete="organization" required /></label>
        <label>{t('国家或地区', 'Country or region')}<select name="country" value={country} onChange={event => setCountry(event.target.value)} required>
          <option value="">{t('请选择', 'Choose one')}</option>
          {countries(lang).map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
        </select></label>
        {country === 'AU' && <label>{'ABN' + optional}<input name="abn" defaultValue={profile.abn} maxLength={20} inputMode="numeric" /></label>}
        <label>{t('地址', 'Address') + optional}<input name="address" defaultValue={profile.address} maxLength={500} autoComplete="street-address" /></label>
        <label>{t('财务邮箱', 'Finance email') + optional}<input type="email" name="email" defaultValue={profile.email} maxLength={200} /></label>
        <p className="mp-small">{t('填了财务邮箱，发票和月结单会自动发过去。', 'With a finance email, invoices and statements are sent there as well.')}</p>
        <button className="mp-button mp-main" disabled={tools.busy}>{t('保存', 'Save')}</button>
      </form>
    </Card>
  );
}
