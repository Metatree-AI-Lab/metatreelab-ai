import { useEffect, useState, type SubmitEvent } from 'react';
import { prepayment } from '../../data/enterprise';
import { legalVersions } from './actions';
import type { Provider } from './api';
import { isOpen } from './billing';
import Consent from './Consent';
import { isSpending } from './ledger';
import { providerName } from './payment';
import PaymentStatus from './PaymentStatus';
import { describe } from './statement';
import { contactHref, dateTime, money, signed } from './text';
import type { Admin } from './types';
import { Card, Table, useLang } from './ui';

export default function TopUpsView({ ledger, billing, query, tools }: Admin) {
  const { lang, t } = useLang();
  const [payment, setPayment] = useState<{ url: string; id: string; cents: number; provider: Provider }>();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  // Kept after it leaves the address, so the result stays on the page.
  const paid = query.get('paid');
  const via: Provider = query.get('via') === 'airwallex' ? 'airwallex' : 'stripe';
  const [following, setFollowing] = useState(paid ? { id: paid, via } : null);
  useEffect(() => { if (paid) setFollowing({ id: paid, via }); }, [paid, via]);
  const providers = ledger.topUp?.providers?.length ? ledger.topUp.providers : ['stripe' as const];
  const [chosen, setChosen] = useState<Provider>();
  const provider = chosen && providers.includes(chosen) ? chosen : providers[0];
  // Followed and no longer in the address: it is settled, so it must not be paid again.
  const settled = !!payment && following?.id === payment.id && paid !== payment.id;
  const rows = ledger.entries.filter(entry => !isSpending(entry));
  const noRefund = t('没用完的余额不退，只能继续使用。法律另有规定的除外。', 'Unused balance is not refunded and can only be used for our services, except where the law requires otherwise.');
  const oldest = ledger.entries.at(-1);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const cents = Math.round(Number(new FormData(form).get('amount')) * 100);
    setPayment(undefined);
    await tools.act(async () => {
      const { url, id } = await tools.request<{ url: string; id: string }>('/business/balance/top-ups', 'POST', {
        // A server that does not offer a choice does not know the field.
        amountCents: cents, locale: lang, ...(ledger.topUp?.providers ? { provider } : {}), ...legalVersions,
      });
      setPayment({ url, id, cents, provider });
      form.reset();
    });
  }
  // Other records can lie between two of these, so keep reading until one more turns up.
  async function older() {
    setLoading(true);
    setFailed(false);
    const count = () => ledger.entries.filter(entry => !isSpending(entry)).length;
    const before = count();
    try { await ledger.loadUntil(() => count() > before); }
    catch { setFailed(true); }
    setLoading(false);
  }
  return (
    <div className="mp-grid">
      {following && <PaymentStatus key={following.id} id={following.id} provider={following.via} tools={tools} />}
      {query.has('new') && ledger.balanceCents <= 0 && <Card wide title={t('账号已建好，先充值', 'Your account is ready. Top up first')}>
        <p>{t('VPN 和云端 Mac 都从余额里扣款。充值到账后，就可以开通套餐、购买小时数。', 'VPN and Cloud Mac are both paid from your balance. Once the money arrives, you can open a plan or buy hours.')}</p>
      </Card>}
      <Card wide title={t('余额', 'Balance')}>
        <strong className="mp-huge">{money(ledger.balanceCents)}</strong>
        {ledger.heldCents > 0 && <p className="mp-small">{t(`另有 ${money(ledger.heldCents)} 已冻结，用于正在开通的专属 VPN。`, `Another ${money(ledger.heldCents)} is held for the dedicated VPN being set up.`)}</p>}
        <p>{prepayment[lang]}</p>
      </Card>
      <Card wide title={t('充值', 'Top up')}>
        {ledger.topUp && billing && !billing.profile.country ? <>
          <p>{t('先填开票名称和国家，再来充值。每笔充值都会开收据或发票，开出后不能改。', 'Enter your billing name and country first. Every top-up gets a receipt or an invoice, which cannot be changed later.')}</p>
          <button type="button" className="mp-button mp-main" onClick={() => tools.go({ view: 'billing' })}>{t('去填开票资料', 'Enter billing details')}</button>
        </> : ledger.topUp ? <>
          <form className="mp-form mp-pay" onSubmit={submit}>
            <label>{t('充值金额（澳元）', 'Amount (AUD)')}
              <input type="number" name="amount" step="0.01" min={ledger.topUp.min / 100} max={ledger.topUp.max / 100} inputMode="decimal" required />
            </label>
            {providers.length > 1 && <fieldset className="mp-choice">
              <legend>{t('怎么付', 'How to pay')}</legend>
              <div className="mp-options">{providers.map(one => (
                <label key={one} className="mp-option"><input type="radio" name="provider" checked={one === provider} onChange={() => { setChosen(one); setPayment(undefined); }} /><span>{providerName(one, t)}</span></label>
              ))}</div>
            </fieldset>}
            <p>{noRefund}</p>
            <Consent name="terms" />
            <button className="mp-button mp-main" disabled={tools.busy}>{t('下一步', 'Continue')}</button>
            {provider === 'airwallex' && <p className="mp-small">{t('付款页会在新标签页打开，付完回到这里看到账结果。', 'The payment page opens in a new tab. Come back here afterwards to see when the money arrives.')}</p>}
          </form>
          {payment && !settled && <p role="status"><a className="mp-link" href={payment.url} {...(payment.provider === 'airwallex' ? { target: '_blank', rel: 'noopener', onClick: () => tools.go({ view: 'topups', paid: payment.id, via: 'airwallex' }, true) } : {})}>{t(`去付款 ${money(payment.cents)}`, `Pay ${money(payment.cents)}`)} →</a><br />{noRefund}<br />{t('付款确认后余额才会增加，可能要等一会儿再刷新。', 'Your balance goes up once the payment is confirmed. You may need to wait a moment and refresh.')}</p>}
        </> : <>
          <p>{t('告诉我们要充多少，我们把付款方式发给你，到账后加进余额。', 'Tell us how much you want to add. We will send you the payment details and add it to your balance once it arrives.')}</p>
          <p>{noRefund}</p>
          <a className="mp-button mp-main" href={contactHref(lang)}>{t('联系我们充值', 'Contact us to top up')}</a>
        </>}
      </Card>
      {billing?.bankTransfer && <Card wide title={t('银行转账', 'Bank transfer')}>
        {billing.requests.some(isOpen) ? <>
          <p>{t('有付款单等你付款，收款账户和付款编号都在上面。', 'You have a payment request to pay. It shows the account and the reference to use.')}</p>
          <button type="button" className="mp-link" onClick={() => tools.go({ view: 'billing' })}>{t('查看付款单', 'View payment requests')} →</button>
        </> : <>
          <p>{t('也可以银行转账。告诉我们金额，我们给你开一张付款单，照着转账就行。', 'You can also pay by bank transfer. Tell us the amount and we will send you a payment request to pay.')}</p>
          <a className="mp-link" href={contactHref(lang)}>{t('联系我们开付款单', 'Contact us for a payment request')} →</a>
        </>}
      </Card>}
      <Card wide title={t('充值和调整记录', 'Top-ups and adjustments')}>
        {rows.length ? <Table label={t('充值和调整记录', 'Top-ups and adjustments')} rows={rows} id={entry => entry.id} columns={[
          { name: t('时间', 'Time'), cell: entry => dateTime(entry.at, lang) },
          { name: t('类型', 'Type'), cell: entry => describe(entry, lang).type },
          { name: t('金额', 'Amount'), cell: entry => signed(entry.amountCents), number: true },
          { name: t('余额', 'Balance'), cell: entry => money(entry.balanceAfterCents), number: true },
        ]} /> : !ledger.more && <p className="mp-empty">{t('还没有记录。', 'No records yet.')}</p>}
        {ledger.more && <>
          <p className="mp-small">{oldest && t(`已查到 ${dateTime(oldest.at, lang)} 之后的记录。`, `Records since ${dateTime(oldest.at, lang)} are shown.`)}</p>
          {failed && <p role="alert">{t('没有读取成功，请再试一次。', 'Could not load. Please try again.')}</p>}
          <button type="button" className="mp-button" disabled={loading} onClick={older}>{loading ? t('正在读取…', 'Loading…') : t('查看更早的记录', 'Show earlier records')}</button>
        </>}
        <p className="mp-small">{t('这里只列出已经到账的充值。余额调整是我们人工更正的金额，可能是增加，也可能是减少。', 'Only top-ups that have reached your balance are listed. A balance adjustment is a correction made by us, and can go either way.')} {t('付款被退回时，充值会撤回；退回没成功，就再加回来。', 'If a payment is returned, its top-up is reversed, and restored if the return does not go through.')}</p>
      </Card>
    </div>
  );
}
