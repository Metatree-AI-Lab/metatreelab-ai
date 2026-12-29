import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { prepayment } from '../../data/enterprise';
import { legalVersions } from './actions';
import type { Provider } from './api';
import { dropPurchase, keptPurchase, placeOf } from './purchase';
import { isOpen } from './billing';
import Consent from './Consent';
import { isSpending } from './ledger';
import { errorText } from './errors';
import { providerName, readOrder, saveOrder, type OpenOrder, type PaymentCheck } from './payment';
import PaymentStatus from './PaymentStatus';
import { describe } from './statement';
import { contactHref, dateTime, money, planName, signed } from './text';
import type { Admin } from './types';
import { Card, Table, useLang } from './ui';

/** Through a link, because the portal asks before other ways of leaving while a Mac is on. */
function leaveFor(url: string) {
  const link = document.createElement('a');
  link.href = url;
  document.body.append(link);
  link.click();
  link.remove();
}

const QUICK = [50, 100, 200, 500, 1000];

export default function TopUpsView({ plans, personal, ledger, billing, query, tools }: Admin) {
  const { lang, t } = useLang();
  // What was entered before going to the payment page, for when the customer comes back without paying.
  const [order] = useState(readOrder);
  const [purchase, setPurchase] = useState(keptPurchase);
  const missing = purchase?.missingCents;
  const buying = purchase && (purchase.ai ? t(` AI 会员 ${purchase.ai.name}，${purchase.seats} 个席位`, `AI membership ${purchase.ai.name}, ${purchase.seats} ${purchase.seats === 1 ? 'seat' : 'seats'}`) : planName(purchase.plan, lang));
  const first = missing ? Math.min(ledger.topUp?.max ?? missing, Math.max(ledger.topUp?.min ?? 0, missing)) : order ? order.cents : 10_000;
  const [amount, setAmount] = useState(String(first / 100));
  const [own, setOwn] = useState(!QUICK.includes(first / 100));
  const [opening, setOpening] = useState(false);
  const started = useRef(false);
  const stop = () => { started.current = false; setOpening(false); };
  const [problem, setProblem] = useState('');
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  // Kept after it leaves the address, so the result stays on the page.
  const paid = query.get('paid');
  const via: Provider = query.get('via') === 'airwallex' ? 'airwallex' : 'stripe';
  const [following, setFollowing] = useState(paid ? { id: paid, via, failed: false } : null);
  useEffect(() => { if (paid) setFollowing({ id: paid, via, failed: false }); }, [paid, via]);
  // The browser may bring this page back just as it was left.
  useEffect(() => {
    const back = (event: PageTransitionEvent) => { if (event.persisted) stop(); };
    addEventListener('pageshow', back);
    return () => removeEventListener('pageshow', back);
  }, []);
  const providers = ledger.topUp?.providers?.length ? ledger.topUp.providers : ['stripe' as const];
  const [chosen, setChosen] = useState<Provider | undefined>(order?.provider);
  const provider = chosen && providers.includes(chosen) ? chosen : providers[0];
  const cents = Math.round(Number(amount) * 100);
  // The price the server charges, so this never promises more than the balance buys.
  const seatCents = plans[personal ? 'basic-vpn' : 'team-vpn']?.plan.unitCents;
  const seats = seatCents ? personal ? Number(cents >= seatCents) : Math.floor(cents / seatCents) : 0;
  const rows = ledger.entries.filter(entry => !isSpending(entry));
  const choosing = !following || following.failed;
  const oldest = ledger.entries.at(-1);

  /** The page that is still open for the same payment, or a new one. */
  async function paymentPage(): Promise<OpenOrder | 'done'> {
    const saved = readOrder();
    if (saved && saved.cents === cents && saved.provider === provider) {
      const { status } = await tools.request<PaymentCheck>(`/business/balance/top-ups/${saved.id}/check`, 'POST');
      if (status === 'pending') return saved;
      if (status !== 'failed') { tools.go({ view: 'topups', paid: saved.id, via: saved.provider }, true); return 'done'; }
    }
    const { url, id } = await tools.request<{ url: string; id: string }>('/business/balance/top-ups', 'POST', {
      // A server that does not offer a choice does not know the field.
      amountCents: cents, locale: lang, ...(ledger.topUp?.providers ? { provider } : {}), ...legalVersions,
    });
    const made = { id, url, cents, provider, at: Date.now() };
    saveOrder(made);
    return made;
  }
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    // Two quick clicks both arrive before the button is shown as disabled.
    if (started.current) return;
    started.current = true;
    setOpening(true);
    setProblem('');
    // Airwallex does not lead back here, so its page gets its own tab. Browsers only allow that right at the click.
    const tab = provider === 'airwallex' ? window.open('', '_blank') : null;
    try {
      const page = await paymentPage();
      if (page === 'done') { tab?.close(); stop(); return; }
      if (provider === 'airwallex') tools.go({ view: 'topups', paid: page.id, via: provider }, true);
      if (tab) {
        tab.opener = null;
        tab.location.href = page.url;
        stop();
      } else leaveFor(page.url);
    } catch (error) {
      tab?.close();
      setProblem(errorText(error, t));
      stop();
    }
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
      {following && <PaymentStatus key={following.id} id={following.id} provider={following.via} balanceCents={ledger.balanceCents} tools={tools}
        failed={() => setFollowing({ ...following, failed: true })} leave={() => setFollowing(null)} />}
      {choosing && purchase && <Card wide title={t(`正在开通${buying}`, `Opening ${buying}`)}>
        <p>{missing ? t(`还差 ${money(missing)}，金额已经填好。到账后自动开通，不用再点。`, `${money(missing)} is still needed, and the amount is filled in. The plan opens by itself once the money arrives.`) : t('先选几个人用，再按差的金额充值。', 'Choose the number of people first, then top up what is missing.')}</p>
        <div className="mp-actions-left"><button type="button" className={missing ? 'mp-link' : 'mp-button mp-main'} onClick={() => tools.go(placeOf(purchase))}>{missing ? purchase.ai ? t('← 回到 AI 会员', '← Back to AI membership') : t('← 回到 VPN', '← Back to the VPN') : t('去选人数', 'Choose the number') + ' →'}</button>
        <button type="button" className="mp-link" onClick={() => { dropPurchase(); setPurchase(null); }}>{t('只充值，不开通', 'Only top up')}</button></div>
      </Card>}
      {choosing && query.has('new') && !purchase && ledger.balanceCents <= 0 && <Card wide title={t('账号已建好，先充值', 'Your account is ready. Top up first')}>
        <p>{t('VPN 和云端 Mac 都从余额里扣款。充值到账后，就可以开通套餐、购买小时数。', 'VPN and Cloud Mac are both paid from your balance. Once the money arrives, you can open a plan or buy hours.')}</p>
      </Card>}
      {choosing && <Card wide title={t('余额', 'Balance')}>
        <strong className="mp-huge">{money(ledger.balanceCents)}</strong>
        {ledger.heldCents > 0 && <p className="mp-small">{t(`另有 ${money(ledger.heldCents)} 已冻结，用于正在开通的专属 VPN。`, `Another ${money(ledger.heldCents)} is held for the dedicated VPN being set up.`)}</p>}
        <p>{prepayment[lang]}</p>
      </Card>}
      {choosing && <Card wide title={t('充值', 'Top up')}>
        {ledger.topUp && billing && !billing.profile.country ? <>
          <p>{t('先填开票名称和国家，再来充值。每笔充值都会开收据或发票，开出后不能改。', 'Enter your billing name and country first. Every top-up gets a receipt or an invoice, which cannot be changed later.')}</p>
          <button type="button" className="mp-button mp-main" onClick={() => tools.go({ view: 'billing' })}>{t('去填开票资料', 'Enter billing details')}</button>
        </> : ledger.topUp ? <>
          <form className="mp-form mp-pay" onSubmit={submit}>
            <fieldset className="mp-choice" disabled={opening}>
              <legend>{t('充多少（澳元）', 'How much (AUD)')}</legend>
              <div className="mp-options mp-packs mp-quick">
                {QUICK.map(one => (
                  <label key={one} className="mp-option"><input type="radio" name="quick" checked={!own && amount === String(one)} onChange={() => { setOwn(false); setAmount(String(one)); }} /><span>A${one.toLocaleString('en-AU')}</span></label>
                ))}
                <label className="mp-option"><input type="radio" name="quick" checked={own} onChange={() => { setOwn(true); setAmount(''); }} /><span>{t('其他金额', 'Other amount')}</span></label>
              </div>
              {own && <label className="mp-own">{t('金额（澳元）', 'Amount (AUD)')}
                <input type="number" step="0.01" min={ledger.topUp.min / 100} max={ledger.topUp.max / 100} inputMode="decimal" required autoFocus={!order && !purchase} value={amount} onChange={event => setAmount(event.target.value)} />
              </label>}
              {seats > 0 && <p className="mp-small">{t(`大约够 ${seats} 个 VPN 席位用一个月。`, `Enough for about ${seats} VPN ${seats === 1 ? 'seat' : 'seats'} for a month.`)}</p>}
            </fieldset>
            {providers.length > 1 && <fieldset className="mp-choice" disabled={opening}>
              <legend>{t('怎么付', 'How to pay')}</legend>
              <div className="mp-options">{providers.map(one => (
                <label key={one} className="mp-option"><input type="radio" name="provider" checked={one === provider} onChange={() => setChosen(one)} /><span>{providerName(one, t)}</span></label>
              ))}</div>
            </fieldset>}
            <div className="mp-terms"><Consent name="terms" note={t('没用完的余额不退，法律另有规定的除外。', 'Unused balance is not refunded, except where the law requires otherwise.')} /></div>
            {provider === 'airwallex' && <p className="mp-small">{t('付款页在新标签页打开。付完回到这个页面，到账结果会自动显示。', 'The payment page opens in a new tab. Come back to this page afterwards; the result appears by itself.')}</p>}
            {problem && <p role="alert" className="mp-warn">{problem}</p>}
            <button className="mp-button mp-main" disabled={opening} aria-live="polite">{opening ? t('正在打开付款页…', 'Opening the payment page…') : cents > 0 ? t(`去付款 ${money(cents)}`, `Pay ${money(cents)}`) : t('去付款', 'Pay')}</button>
          </form>
        </> : <>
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
          { name: t('类型', 'Type'), cell: entry => describe(entry, lang).type },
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
