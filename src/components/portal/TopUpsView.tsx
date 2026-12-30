import { useEffect, useState } from 'react';
import { prepayment } from '../../data/enterprise';
import type { Provider } from './api';
import { dropPurchase, keptPurchase, placeOf } from './purchase';
import { isOpen } from './billing';
import { isSpending } from './ledger';
import { clearOrder, paidText } from './payment';
import PaymentStatus from './PaymentStatus';
import { describe } from './statement';
import { allPlans, contactHref, dateTime, money, planName, signed } from './text';
import type { Admin } from './types';
import TopUpForm from './TopUpForm';
import { Card, Table, useLang } from './ui';

export default function TopUpsView({ plans, personal, ledger, billing, query, tools }: Admin) {
  const { lang, t } = useLang();
  const [purchase, setPurchase] = useState(keptPurchase);
  const proxy = purchase?.proxy;
  const missing = proxy ? Math.max(0, proxy.cents - ledger.balanceCents) : purchase?.missingCents;
  const buying = purchase && (proxy ? t(`代付订阅 ${proxy.name}，每月 US$${proxy.usd}`, `${proxy.name} for US$${proxy.usd} a month`) : purchase.ai ? t(` AI 会员 ${purchase.ai.name}，${purchase.seats} 个席位`, `AI membership ${purchase.ai.name}, ${purchase.seats} ${purchase.seats === 1 ? 'seat' : 'seats'}`) : planName(purchase.plan, lang, personal));
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  // Kept after it leaves the address, so the result stays on the page.
  const paid = query.get('paid');
  const plan = allPlans.find(id => id === query.get('plan'));
  const via: Provider = query.get('via') === 'airwallex' ? 'airwallex' : 'stripe';
  const [following, setFollowing] = useState(paid ? { id: paid, via, failed: false } : null);
  useEffect(() => { if (paid) setFollowing({ id: paid, via, failed: false }); }, [paid, via]);
  const { request, refresh, go } = tools;
  const cancelled = query.get('cancelled');
  useEffect(() => {
    if (!cancelled) return;
    // Back from the payment page without paying, so its coupon is free again. If it was paid after all, that shows.
    const next = (view: Record<string, string>) => { clearOrder(); go({ view: 'topups', ...view }, true); };
    request<{ status: string }>(`/business/balance/top-ups/${encodeURIComponent(cancelled)}/cancel`, 'POST')
      .then(({ status }) => next(status === 'failed' ? {} : { paid: cancelled }), () => next({}));
  }, [cancelled, request, go]);
  useEffect(() => {
    const back = () => { if (!document.hidden) void refresh().catch(() => {}); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [refresh]);
  const rows = ledger.entries.filter(entry => !isSpending(entry));
  const choosing = !following || following.failed;
  const oldest = ledger.entries.at(-1);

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
      {following && <PaymentStatus key={following.id} id={following.id} provider={following.via} balanceCents={ledger.balanceCents} plan={plan} tools={tools}
        failed={() => setFollowing({ ...following, failed: true })} leave={() => setFollowing(null)} />}
      {choosing && purchase && <Card wide title={proxy ? buying! : t(`正在开通${buying}`, `Opening ${buying}`)}>
        <p>{proxy && !missing ? t('余额已足够，返回代付订阅即可下单。', 'Your balance is enough. Return to subscription payments to place your order.') : missing && proxy ? t(`还差 ${money(missing)}，金额已经填好。到账后自动下单，不用再点。`, `${money(missing)} is still needed, and the amount is filled in. Your order is placed by itself once the money arrives.`) : missing ? t(`还差 ${money(missing)}，金额已经填好。到账后自动开通，不用再点。`, `${money(missing)} is still needed, and the amount is filled in. The plan opens by itself once the money arrives.`) : t('先选几个人用，再按差的金额充值。', 'Choose the number of people first, then top up what is missing.')}</p>
        <div className="mp-actions-left"><button type="button" className={missing ? 'mp-link' : 'mp-button mp-main'} onClick={() => tools.go(placeOf(purchase))}>{proxy ? t('← 回到代付订阅', '← Back to subscription payments') : missing ? purchase.ai ? t('← 回到 AI 会员', '← Back to AI membership') : t('← 回到 VPN', '← Back to the VPN') : t('去选人数', 'Choose the number') + ' →'}</button>
        <button type="button" className="mp-link" onClick={() => { dropPurchase(); setPurchase(null); }}>{proxy ? t('只充值，不下单', 'Only top up') : t('只充值，不开通', 'Only top up')}</button></div>
      </Card>}
      {choosing && query.has('new') && !purchase && ledger.balanceCents <= 0 && <Card wide title={t('账号已建好，先充值', 'Your account is ready. Top up first')}>
        <p>{t('VPN 和云端 Mac 都从余额里扣款。充值到账后，就可以开通套餐、购买小时数。', 'VPN and Cloud Mac are both paid from your balance. Once the money arrives, you can open a plan or buy hours.')}</p>
      </Card>}
      {choosing && <Card wide title={t('余额', 'Balance')}>
        <strong className="mp-huge">{money(ledger.balanceCents)}</strong>
        {ledger.heldCents > 0 && <p className="mp-small">{t(`另有 ${money(ledger.heldCents)} 已冻结，用于正在开通的专属 VPN。`, `Another ${money(ledger.heldCents)} is held for the dedicated VPN being set up.`)}</p>}
        <p>{prepayment[lang]}</p>
      </Card>}
      {choosing && (!proxy || !!missing) && <Card wide title={t('充值', 'Top up')}>
        {ledger.topUp ? <TopUpForm key={proxy ? [proxy.usd, missing].join('-') : 'general'} proxy={proxy} topUp={ledger.topUp} plans={plans} personal={personal} billing={billing} missing={missing} buying={!!purchase} held={!!cancelled} tools={tools} />
        : <>
          <p>{t('告诉我们要充多少，我们把付款方式发给你，到账后加进余额。', 'Tell us how much you want to add. We will send you the payment details and add it to your balance once it arrives.')}</p>
          <a className="mp-button mp-main" href={contactHref(lang)}>{t('联系我们充值', 'Contact us to top up')}</a>
        </>}
      </Card>}
      {billing?.bankTransfer && (!purchase || billing.requests.some(isOpen)) && <Card wide title={t('银行转账', 'Bank transfer')}>
        {billing.requests.some(isOpen) ? <>
          <p>{t('有付款单等你付款，收款账户和付款编号都在上面。', 'You have a payment request to pay. It shows the account and the reference to use.')}</p>
          <button type="button" className="mp-link" onClick={() => tools.go({ view: 'billing' })}>{t('查看付款单', 'View payment requests')} →</button>
        </> : <>
          <p>{t('也可以银行转账。告诉我们金额，我们给你开一张付款单，照着转账就行。', 'You can also pay by bank transfer. Tell us the amount and we will send you a payment request to pay.')}</p>
          <a className="mp-link" href={contactHref(lang)}>{t('联系我们开付款单', 'Contact us for a payment request')} →</a>
        </>}
      </Card>}
      {(rows.length > 0 || ledger.more) && <Card wide title={t('充值和调整记录', 'Top-ups and adjustments')}>
        {rows.length > 0 && <Table label={t('充值和调整记录', 'Top-ups and adjustments')} rows={rows} id={entry => entry.id} columns={[
          { name: t('时间', 'Time'), cell: entry => dateTime(entry.at, lang) },
          { name: t('类型', 'Type'), cell: entry => <span>{describe(entry, lang).type}{paidText(entry, t) && <small>{paidText(entry, t)}</small>}</span> },
          { name: t('金额', 'Amount'), cell: entry => signed(entry.amountCents), number: true },
          { name: t('余额', 'Balance'), cell: entry => money(entry.balanceAfterCents), number: true },
        ]} />}
        {ledger.more && <>
          <p className="mp-small">{oldest && t(`已查到 ${dateTime(oldest.at, lang)} 之后的记录。`, `Records since ${dateTime(oldest.at, lang)} are shown.`)}</p>
          {failed && <p role="alert">{t('没有读取成功，请再试一次。', 'Could not load. Please try again.')}</p>}
          <button type="button" className="mp-button" disabled={loading} onClick={older}>{loading ? t('正在读取…', 'Loading…') : t('查看更早的记录', 'Show earlier records')}</button>
        </>}
      </Card>}
    </div>
  );
}
