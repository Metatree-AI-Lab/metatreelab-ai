import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { matchesTier, subscriptionTopUp } from './proxy-pay';
import type { ProxyWish } from './purchase';
import { legalVersions } from './actions';
import type { AdminPlan, BalancePage, Billing, PayCurrency, PlanId, Provider } from './api';
import { amountIn, countries } from './billing';
import Consent from './Consent';
import { errorText } from './errors';
import { AUD_ONLY, clearOrder, creditFor, FIRST, methodNames, priceFor, providerName, QUICK, readOrder, saveOrder, type OpenOrder, type PaymentCheck } from './payment';
import { bindPurchaseTopUp, keptPurchase } from './purchase';
import { money, personalIds, planName } from './text';
import type { Tools } from './types';
import { useLang } from './ui';

/** Through a link, because the portal asks before other ways of leaving while a Mac is on. */
function leaveFor(url: string) {
  const link = document.createElement('a');
  link.href = url;
  document.body.append(link);
  link.click();
  link.remove();
}

/** What the server answers about one coupon and one amount. payCents is in the chosen currency. */
type Quote = { code: string; amountCents: number; discountCents: number; payCents: number };
type Props = {
  topUp: NonNullable<BalancePage['topUp']>;
  plans: Partial<Record<PlanId, AdminPlan>>;
  personal: boolean;
  billing: Billing | null;
  /** AUD cents that are still needed for the plan being opened. */
  missing?: number;
  proxy?: ProxyWish;
  buying: boolean;
  /** An earlier payment is being cancelled, so its coupon cannot be used yet. */
  held: boolean;
  tools: Tools;
};

export default function TopUpForm({ topUp, plans, personal, billing, missing, proxy, buying, held, tools }: Props) {
  const { lang, t } = useLang();
  // What was entered before going to the payment page, for when the customer comes back without paying.
  const [order] = useState(readOrder);
  const available = topUp.currencies?.length ? topUp.currencies : [{ ...AUD_ONLY, providers: topUp.providers?.length ? topUp.providers : AUD_ONLY.providers }];
  const offers = proxy ? available.filter(one => matchesTier(proxy, one)) : available;
  const [wanted, setWanted] = useState<PayCurrency>(order?.currency ?? 'AUD');
  const offer = offers.find(one => one.currency === wanted) ?? offers[0];
  const { currency, rate, methods, providers } = offer;
  /** In the currency: what covers the plan being opened. */
  const needed = (price: number) => proxy && missing ? subscriptionTopUp(missing, price, topUp.min) : missing ? Math.min(topUp.max, Math.max(topUp.min, priceFor(missing, price))) : undefined;
  const first = needed(rate) ?? (order && currency === (order.currency ?? 'AUD') ? order.cents : FIRST[currency] * 100);
  const [amount, setAmount] = useState(String(first / 100));
  const [own, setOwn] = useState(!QUICK[currency].includes(first / 100));
  const cents = proxy ? first : Math.round(Number(amount) * 100);
  const credit = creditFor(cents, rate);
  const [chosen, setChosen] = useState<Provider | undefined>(order?.provider);
  const provider = chosen && providers.includes(chosen) ? chosen : providers[0];

  const [entering, setEntering] = useState(false);
  const [typed, setTyped] = useState('');
  const [coupon, setCoupon] = useState(topUp.currencies ? order?.coupon ?? '' : '');
  const [quoted, setQuoted] = useState<{ key: string; quote?: Quote; problem?: string }>();
  const [again, setAgain] = useState(0);
  const key = [coupon, currency, cents, credit, again].join();
  const { quote, problem: refused } = quoted?.key === key ? quoted : {};
  const { request, requestIds } = tools;
  useEffect(() => {
    if (!coupon || !(cents > 0) || held) return;
    let current = true;
    // Not for every digit that is typed.
    const timer = setTimeout(() => {
      request<Quote>('/business/balance/top-ups/quote', 'POST', { amountCents: cents, currency, creditCents: credit, couponCode: coupon })
        .then(next => { if (current) setQuoted({ key, quote: next }); }, error => { if (current) setQuoted({ key, problem: errorText(error, t) }); });
    }, 400);
    return () => { current = false; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, held, request]);
  const payCents = coupon ? quote?.payCents : cents;
  const free = payCents === 0 && !!quote;

  // Every top-up gets a receipt, so the first one also asks who it is for.
  const profile = billing?.profile;
  const [saved, setSaved] = useState(false);
  const asks = !!profile && !profile.country && !saved;
  const [country, setCountry] = useState('');

  const [opening, setOpening] = useState(false);
  const started = useRef(false);
  const stop = () => { started.current = false; setOpening(false); };
  const [problem, setProblem] = useState('');
  // The browser may bring this page back just as it was left.
  useEffect(() => {
    const back = (event: PageTransitionEvent) => { if (event.persisted) stop(); };
    addEventListener('pageshow', back);
    return () => removeEventListener('pageshow', back);
  }, []);
  // The price the server charges, so this never promises more than the balance buys.
  const seatCents = plans['team-vpn']?.plan.unitCents;
  const seats = seatCents ? Math.floor(credit / seatCents) : 0;
  // The best personal plan this pays for: the running one, or else the bigger one that fits.
  const mine = personal ? personalIds.find(id => plans[id]?.active) ?? personalIds.findLast(id => plans[id] && credit >= plans[id].plan.unitCents) : undefined;
  const months = mine ? Math.floor(credit / plans[mine]!.plan.unitCents) : 0;

  const ordered = {
    // A server that does not offer a choice does not know these fields.
    ...(topUp.providers ? { provider } : {}), ...(currency === 'AUD' ? {} : { currency, creditCents: credit }), ...(coupon ? { couponCode: coupon, payCents } : {}),
    amountCents: cents, locale: lang, ...legalVersions,
  };
  /** The page that is still open for the same payment, or a new one. */
  async function paymentPage(): Promise<OpenOrder | 'done'> {
    const open = readOrder();
    if (open && open.cents === cents && open.provider === provider && (open.currency ?? 'AUD') === currency && (open.coupon ?? '') === coupon && (open.payCents ?? open.cents) === payCents) {
      const { status } = await request<PaymentCheck>(`/business/balance/top-ups/${open.id}/check`, 'POST');
      if (status === 'pending') return open;
      if (status !== 'failed') { tools.go({ view: 'topups', paid: open.id, via: open.provider }, true); return 'done'; }
    }
    const { url, id } = await request<{ url: string; id: string }>('/business/balance/top-ups', 'POST', ordered);
    const made: OpenOrder = { id, url, cents, currency, provider, payCents, ...(coupon ? { coupon } : {}), at: Date.now() };
    saveOrder(made);
    return made;
  }
  /** Nothing to pay. The same ID is sent until the answer is known, so it is never given twice. */
  async function confirm(attempt?: string) {
    const about = ['topup', key].join(':');
    const requestId = requestIds[about] ??= crypto.randomUUID();
    const { id } = await request<{ id: string }>('/business/balance/top-ups', 'POST', { ...ordered, requestId });
    bindPurchaseTopUp(id, attempt);
    delete requestIds[about];
    clearOrder();
    tools.go({ view: 'topups', paid: id }, true);
  }
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    // Two quick clicks both arrive before the button is shown as disabled.
    if (started.current || payCents === undefined) return;
    started.current = true;
    const attempt = buying ? keptPurchase()?.attempt : undefined;
    setOpening(true);
    setProblem('');
    const data = new FormData(event.currentTarget);
    // Airwallex does not lead back here, so its page gets its own tab. Browsers only allow that right at the click.
    const tab = !free && provider === 'airwallex' ? window.open('', '_blank') : null;
    try {
      if (asks) {
        const text = (name: string) => String(data.get(name) ?? '').trim();
        await request('/business/billing/profile', 'PUT', { ...profile, name: text('billing-name'), country, ...(country === 'AU' ? { abn: text('abn') } : {}) });
        setSaved(true);
      }
      if (free) { await confirm(attempt); return stop(); }
      const page = await paymentPage();
      if (page === 'done') { tab?.close(); stop(); return; }
      bindPurchaseTopUp(page.id, attempt);
      if (provider === 'airwallex') tools.go({ view: 'topups', paid: page.id, via: provider }, true);
      if (tab) {
        tab.opener = null;
        tab.location.href = page.url;
        stop();
      } else leaveFor(page.url);
    } catch (error) {
      tab?.close();
      setProblem(errorText(error, t));
      // The coupon or the rate may have changed meanwhile.
      setAgain(count => count + 1);
      void tools.refresh().catch(() => {});
      stop();
    }
  }
  function pay(next: PayCurrency) {
    const { rate: price } = offers.find(one => one.currency === next)!;
    const start = (needed(price) ?? FIRST[next] * 100) / 100;
    setWanted(next);
    setAmount(String(start));
    setOwn(!QUICK[next].includes(start));
  }
  function use() {
    const code = typed.trim().toUpperCase();
    if (!code) return;
    setCoupon(code);
    setAgain(count => count + 1);
  }
  const sign = amountIn(0, currency).replace('0.00', '');
  const names: Record<PayCurrency, string> = { AUD: t('澳元', 'AUD'), USD: t('美元', 'USD'), CNY: t('人民币', 'CNY') };
  const price = payCents !== undefined && cents > 0 ? ' ' + amountIn(payCents, currency) : '';
  return (
    <form className="mp-form mp-pay" onSubmit={submit}>
      {offers.length > 1 && <fieldset className="mp-choice mp-wide" disabled={opening}>
        <legend>{t('用什么付', 'Currency')}</legend>
        <div className="mp-options mp-packs mp-three">{offers.map(one => (
          <label key={one.currency} className="mp-option"><input type="radio" name="currency" checked={one.currency === currency} onChange={() => pay(one.currency)} /><span>{names[one.currency]}</span></label>
        ))}</div>
      </fieldset>}
      {proxy && missing ? <div>
        <p>{t(`付 ${amountIn(cents, currency)}，到账 ${money(credit)}。`, `Pay ${amountIn(cents, currency)} to add ${money(credit)} to your balance.`)}</p>
        {credit > missing && <p>{t(`受最低充值额或汇率换算影响，扣款后还剩 ${money(credit - missing)}，可下次使用。`, `After the minimum top-up or currency rounding, ${money(credit - missing)} stays in your balance for next time.`)}</p>}
      </div> : <fieldset className="mp-choice mp-wide" disabled={opening}>
        <legend>{offers.length > 1 ? t('充多少', 'How much') : t('充多少（澳元）', 'How much (AUD)')}</legend>
        <div className="mp-options mp-packs mp-quick">
          {QUICK[currency].map(one => (
            <label key={one} className="mp-option"><input type="radio" name="quick" checked={!own && amount === String(one)} onChange={() => { setOwn(false); setAmount(String(one)); }} /><span>{sign}{one.toLocaleString('en-AU')}</span></label>
          ))}
          <label className="mp-option"><input type="radio" name="quick" checked={own} onChange={() => { setOwn(true); setAmount(''); }} /><span>{t('其他金额', 'Other amount')}</span></label>
        </div>
        {own && <label className="mp-own">{t(`金额（${sign}）`, `Amount (${sign})`)}
          <input type="number" step="0.01" min={topUp.min / 100} max={topUp.max / 100} inputMode="decimal" required autoFocus={!order && !buying} value={amount} onChange={event => setAmount(event.target.value)} />
        </label>}
        {cents > 0 && <p className="mp-small">{currency !== 'AUD' && t(`付 ${amountIn(cents, currency)}，到账 ${money(credit)}。`, `Pay ${amountIn(cents, currency)}, get ${money(credit)}. `)}
          {months > 0 && t(`大约够付 ${months} 个月的${planName(mine!, lang)}。`, `Enough for about ${months} ${months === 1 ? 'month' : 'months'} of ${planName(mine!, lang)}.`)}
          {seats > 0 && t(`大约够 ${seats} 个 VPN 席位用一个月。`, `Enough for about ${seats} VPN ${seats === 1 ? 'seat' : 'seats'} for a month.`)}</p>}
      </fieldset>}
      {asks && <fieldset className="mp-choice mp-wide" disabled={opening}>
        <legend>{t('收据开给谁', 'Who the receipt is for')}</legend>
        <div className="mp-who">
          <label>{t('开票名称', 'Billing name')}<input name="billing-name" defaultValue={profile.name} maxLength={200} pattern=".*\S.*" autoComplete="organization" required /></label>
          <label>{t('国家或地区', 'Country or region')}<select value={country} onChange={event => setCountry(event.target.value)} required>
            <option value="">{t('请选择', 'Choose one')}</option>
            {countries(lang).map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
          </select></label>
          {country === 'AU' && <label>{t('ABN（选填）', 'ABN (optional)')}<input name="abn" defaultValue={profile.abn} maxLength={20} inputMode="numeric" /></label>}
        </div>
      </fieldset>}
      {!free && providers.length > 1 && <fieldset className="mp-choice mp-wide" disabled={opening}>
        <legend>{t('怎么付', 'How to pay')}</legend>
        <div className="mp-options">{providers.map(one => (
          <label key={one} className="mp-option"><input type="radio" name="provider" checked={one === provider} onChange={() => setChosen(one)} /><span>{providerName(one, t, methods)}</span></label>
        ))}</div>
      </fieldset>}
      {topUp.currencies && <div className="mp-coupon">
        {coupon ? <>
          <div><span>{t('优惠券', 'Coupon')} <b>{coupon}</b></span>
            <button type="button" className="mp-link" disabled={opening} onClick={() => { setCoupon(''); setTyped(''); setEntering(false); }}>{t('不用了', 'Remove')}</button></div>
          {refused ? <p role="alert" className="mp-warn">{refused}</p> : !quote && cents > 0 && <p role="status" className="mp-small">{t('正在核对优惠券…', 'Checking the coupon…')}</p>}
        </> : entering ? <div>
          <label>{t('优惠券', 'Coupon')}<input value={typed} maxLength={64} autoFocus autoCapitalize="characters" autoComplete="off" spellCheck={false} disabled={opening} onChange={event => setTyped(event.target.value)}
            onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); use(); } }} /></label>
          <button type="button" className="mp-button" disabled={opening || !typed.trim()} onClick={use}>{t('使用', 'Apply')}</button>
        </div> : <button type="button" className="mp-link" disabled={opening} onClick={() => setEntering(true)}>{t('有优惠券', 'I have a coupon')}</button>}
      </div>}
      {quote && <dl className="mp-sum" aria-live="polite">
        <div><dt>{t('到账', 'Added to balance')}</dt><dd>{money(quote.amountCents)}</dd></div>
        <div><dt>{t('优惠', 'Discount')}</dt><dd>{money(-quote.discountCents)}</dd></div>
        <div><dt>{t('实付', 'You pay')}</dt><dd>{amountIn(quote.payCents, currency)}</dd></div>
      </dl>}
      <div className="mp-terms"><Consent name="terms" note={t('没用完的余额不退，法律另有规定的除外。', 'Unused balance is not refunded, except where the law requires otherwise.')} /></div>
      {!free && provider === 'airwallex' && <p className="mp-small">{providers.length === 1 && methods.length > 0 && t(`可以用${methodNames(methods, t)}付。`, `Pay with ${methodNames(methods, t)}. `)}{t('付款页在新标签页打开。付完回到这个页面，到账结果会自动显示。', 'The payment page opens in a new tab. Come back to this page afterwards; the result appears by itself.')}</p>}
      {problem && <p role="alert" className="mp-warn">{problem}</p>}
      <button className="mp-button mp-main" disabled={opening || payCents === undefined} aria-live="polite">{free ? opening ? t('正在到账…', 'Adding it…') : t('确认到账', 'Add to balance')
        : opening ? t('正在打开付款页…', 'Opening the payment page…') : t(`去付款${price}`, `Pay${price}`)}</button>
    </form>
  );
}
