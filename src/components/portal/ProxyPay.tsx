import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from 'react';
import { supportedPlaces } from '../../data/ai-setup-page';
import { emailProblem } from './account';
import { proxyPayActions } from './actions';
import { amountIn } from './billing';
import { methodNames, priceFor } from './payment';
import { calendarDay, covers, placeNames, providerName, subscriptionState, tierFor, usd, type ProxyOverview, type ProxyPayActions, type ProxyPeriod, type ProxyProvider, type ProxySubscription, type ProxyTier } from './proxy-pay';
import { dropPurchase, keepPurchase, keptPurchase, type ProxyWish } from './purchase';
import { day, money, type T } from './text';
import type { Admin, Page } from './types';
import { Badge, Card, Facts, Table, useLang } from './ui';

const officialList = (provider: ProxyProvider) => ({
  claude: supportedPlaces.claude, chatgpt: supportedPlaces.openai,
  gemini: 'https://support.google.com/accounts/answer/16476811?hl=en',
  midjourney: 'https://docs.midjourney.com/hc/en-us/articles/27870484040333-Comparing-Midjourney-Plans',
})[provider];
const productName = (provider: ProxyProvider, t: T) => provider === 'chatgpt' ? t('ChatGPT（Codex）', 'ChatGPT (Codex)') : providerName(provider);
/** Never collected here, so nobody should send it either. */
const secrets = (t: T) => t('密码、验证码、银行卡和证件，都不要发给我们。我们不需要，也不会问你要。', 'Never send us passwords, codes, card details or ID documents. We do not need them and will not ask for them.');

/** Subscriptions that customers cannot pay themselves: orders first, then a new one. */
export default function ProxyPay({ proxyPay, ledger, tools }: Admin) {
  const { t } = useLang();
  const actions = proxyPayActions(tools);
  // Read once, so a payment that has arrived goes on only here and only one time.
  const [wish] = useState(() => { const kept = keptPurchase(); return kept?.proxy ? { ...kept.proxy, paid: kept.paid } : null; });
  const resumed = useRef(false);
  // Quick clicks arrive before the button is shown as disabled.
  const paying = useRef(false);
  const once = async (task: () => Promise<unknown>) => {
    if (paying.current) return;
    paying.current = true;
    try { await task(); } finally { paying.current = false; }
  };
  // With an order already here, the form for another one opens on request.
  const [another, setAnother] = useState(Boolean(wish?.order && !wish.paid));
  const place = (order: Extract<ProxyWish, { order: object }>['order'], cents: number) => {
    // Forgotten first: whatever happens, it is not sent a second time by itself.
    dropPurchase();
    return tools.act(async () => { await actions.buy(order, cents); setAnother(false); }, t('已付款，客服会接着处理。进度在这里看。', 'Paid. We take it from here, and you can follow it on this page.'));
  };
  const goOn = (id: string, tier: Pick<ProxyTier, 'usd' | 'cents'>) => {
    dropPurchase();
    return tools.act(() => actions.resume(id, tier.usd, tier.cents), t('已付款，继续代付。', 'Paid. We carry on.'));
  };
  const topUp = (next: ProxyWish) => {
    keepPurchase({ proxy: next, missingCents: next.cents - ledger.balanceCents });
    tools.go({ view: 'topups' });
  };
  useEffect(() => {
    if (!wish?.paid || !proxyPay || tools.busy || resumed.current || ledger.balanceCents < wish.cents) return;
    resumed.current = true;
    const item = wish.resume ? proxyPay.subscriptions.find(one => one.id === wish.resume) : undefined;
    const tier = (item ? choices(proxyPay, item) : proxyPay.tiers).find(one => one.usd === wish.usd);
    // At another price the customer decides again.
    if (tier?.cents !== wish.cents) return dropPurchase();
    if (wish.order) void place(wish.order, wish.cents);
    else if (item?.state === 'paused') void goOn(item.id, tier);
  }, [wish, proxyPay, tools.busy, ledger.balanceCents]);
  if (!proxyPay) return null;
  const live = proxyPay.subscriptions.filter(item => item.state !== 'ended');
  const ended = proxyPay.subscriptions.filter(item => item.state === 'ended');
  const again = proxyPay.open && live.length > 0 && !another;
  return (
    <div className="mp-grid">
      {live.map(item => <Subscription key={item.id} item={item} proxyPay={proxyPay} balance={ledger.balanceCents} tools={tools} actions={actions}
        goOn={tier => ledger.balanceCents < tier.cents ? topUp({ name: item.planName, usd: tier.usd, cents: tier.cents, resume: item.id }) : void once(() => goOn(item.id, tier))} />)}
      {live.length > 0 && <Contact />}
      {again ? <Card wide title={t('再开一个代付', 'Set up another one')}><p>{t('选择月预算，为另一个产品或账号代付。', 'Choose a monthly budget for another product or account.')}</p><button type="button" className="mp-button" onClick={() => setAnother(true)}>{t('选月预算', 'Choose a budget')}</button></Card>
        : proxyPay.open ? <Buy key={proxyPay.subscriptions.length} proxyPay={proxyPay} balance={ledger.balanceCents} cnyRate={ledger.topUp?.currencies?.find(one => one.currency === 'CNY')?.rate} kept={wish?.order && !resumed.current ? wish.order : undefined} methods={[...new Set(ledger.topUp?.currencies?.flatMap(offer => offer.methods) ?? [])]} tools={tools}
        buy={(order, name, cents) => ledger.balanceCents < cents ? topUp({ name, usd: order.usd, cents, order }) : void once(() => place(order, cents))} />
        : <Card wide title={t('暂时不接新订单', 'No new orders right now')}><p>{t('已经在代付的订阅照常。想新开一个，先联系客服。', 'Subscriptions we already pay for go on as usual. To start another one, contact us first.')}</p></Card>}
      {live.length === 0 && <Contact />}
      {ended.length > 0 && <Card wide title={t('已结束的代付', 'Ended')}>
        <ul className="mp-list">{ended.map(item => <Past key={item.id} item={item} />)}</ul>
      </Card>}
    </div>
  );
}

function Buy({ proxyPay, balance, kept, cnyRate, methods, tools, buy }: { proxyPay: ProxyOverview; balance: number; cnyRate?: number; kept?: Extract<ProxyWish, { order: object }>['order']; /** What a top-up can be paid with now. */ methods: string[]; tools: Page; buy: (order: Extract<ProxyWish, { order: object }>['order'], name: string, cents: number) => void }) {
  const { lang, t } = useLang();
  const { tiers, checkedOn, returnUnused } = proxyPay;
  const providers = [...new Set(proxyPay.plans.map(item => item.provider))].filter(one => proxyPay.places[one]?.length);
  const [tierUsd, setTierUsd] = useState(kept?.usd ?? tiers[0]?.usd);
  const tier = tiers.find(item => item.usd === tierUsd) ?? tiers[0];
  const [selected, setProvider] = useState<ProxyProvider>(kept?.provider ?? providers[0]);
  const provider = providers.includes(selected) ? selected : providers[0];
  const plans = proxyPay.plans.filter(item => item.provider === provider);
  const [planId, setPlanId] = useState(kept?.plan ?? '');
  const plan = plans.find(item => item.id === planId) ?? plans.find(item => tier && covers(tier, item)) ?? plans[0];
  const [email, setEmail] = useState(kept?.email ?? '');
  const [country, setCountry] = useState(kept?.country ?? '');
  const [agreed, setAgreed] = useState(false);
  const [wrong, setWrong] = useState<{ field: string; text: string }>();
  if (!plan || !tier) return <Card wide title={t('暂无可选套餐', 'No plans available')}><Contact /></Card>;
  const enough = covers(tier, plan);
  const better = tierFor(tiers, plan.usd);
  const missing = Math.max(0, tier.cents - balance);
  const elsewhere = country === 'none' || (country !== '' && !proxyPay.places[provider].includes(country));

  const choose = (id: string) => { setPlanId(id); setAgreed(false); setWrong(undefined); };
  const budget = (amount: number) => { setTierUsd(amount); choose(plan.id); };
  const change = (next: ProxyProvider) => {
    if (next === provider) return;
    setProvider(next);
    choose('');
    setEmail('');
    if (!proxyPay.places[next].includes(country)) setCountry('');
  };
  const gap = usd(Math.round((plan.usd - tier.allowanceUsd) * 100) / 100);
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const bad = emailProblem(email, t);
    const problem = bad ? { field: 'email', text: bad.text }
      : !country ? { field: 'country', text: t('请选择你所在的国家或地区。', 'Choose the country or region you are in.') }
      : elsewhere ? { field: 'country', text: '' }
      : !agreed ? { field: 'agreed', text: t('请先勾选确认。', 'Please tick this first.') } : undefined;
    setWrong(problem);
    if (problem) return event.currentTarget.querySelector<HTMLElement>(`[name="${problem.field}"]`)?.focus();
    if (enough) buy({ provider, usd: tier.usd, plan: plan.id, email: email.trim(), country }, plan.name, tier.cents);
  }
  const error = (field: string) => wrong?.field === field && wrong.text && <span className="mp-field-error" role="alert">{wrong.text}</span>;
  return (
    <form className="mp-card mp-wide mp-buy mp-proxy" onSubmit={submit} noValidate>
      <header><h2>{t('创建每月代付', 'Set up monthly payments')}</h2></header>
      <fieldset className="mp-choice">
        <legend>{t('1. 每月预算', '1. Monthly budget')}</legend>
        <div className="mp-tabs mp-budgets">{tiers.map(item => (
          <button key={item.usd} type="button" aria-pressed={item.usd === tier.usd} onClick={() => budget(item.usd)}>{usd(item.usd)}</button>
        ))}</div>
        <p className="mp-small">{t(`每月从余额扣 ${money(tier.cents)}，含服务费 ${usd(tier.feeUsd)}。最多可代付 ${usd(tier.allowanceUsd)}（含税）。`, `We deduct ${money(tier.cents)} monthly, including a ${usd(tier.feeUsd)} fee. Up to ${usd(tier.allowanceUsd)} goes to the provider, including tax.`)}{cnyRate ? ' ≈ ' + amountIn(priceFor(tier.cents, cnyRate), 'CNY') + t('（总预算）', ' total budget') : null}</p>
      </fieldset>
      <fieldset className="mp-choice">
        <legend>{t('2. 要代买的产品', '2. Which subscription should we buy for you?')}</legend>
        <div className="mp-tabs mp-products">{providers.map(one => <button key={one} type="button" aria-pressed={one === provider} onClick={() => change(one)}>{productName(one, t)}</button>)}</div>
      </fieldset>
      <label className="mp-short">{t('3. 官方套餐', '3. Official plan')}
        <select name="plan" value={plan.id} onChange={event => choose(event.target.value)}>
          {plans.map(item => <option key={item.id} value={item.id} disabled={!tierFor(tiers, item.usd)}>{item.name}{t('，官方 ', ', ')}{usd(item.usd)}{t(' / 月', ' a month')}{!tierFor(tiers, item.usd) && t('（超过现有档位）', ' (above our tiers)')}</option>)}
        </select>
        <small>{t(`官方月费不含税，${calendarDay(checkedOn, lang)} 核对。`, `Official monthly prices without tax, checked on ${calendarDay(checkedOn, lang)}.`)}</small>
      </label>

      {provider === 'gemini' && <p className="mp-small">{t('Google AI Pro 需要个人 Google 账号。', 'Google AI Pro requires a personal Google Account.')}</p>}
      {provider === 'midjourney' && <p className="mp-small">{t('公司年总收入超过 100 万美元，请选 Pro 或 Mega。', 'Companies with over US$1 million in annual gross revenue must choose Pro or Mega.')}</p>}
      {!enough && <p className="mp-warn" role="status">{t(`这一档最多替你付 ${usd(tier.allowanceUsd)}，购买 ${plan.name} 还差 ${gap}（未计税）。`, `This tier pays up to ${usd(tier.allowanceUsd)}, leaving a ${gap} shortfall for ${plan.name} before tax.`)} {better && <button type="button" className="mp-link" onClick={() => budget(better.usd)}>{t(`换到 ${usd(better.usd)} 一档`, `Change to ${usd(better.usd)}`)} →</button>}</p>}
      {enough && returnUnused && plan.usd < tier.allowanceUsd && <p className="mp-small">
        {t(`若不另收税，代付后将有 ${usd(tier.allowanceUsd - plan.usd)} 的等值金额退回企业余额。`,
          `If no tax is added, the equivalent of ${usd(tier.allowanceUsd - plan.usd)} will return to your company balance after payment.`)}
      </p>}
      {enough && plan.usd === tier.allowanceUsd && <p className="mp-small">{t('官方月费刚好等于这一档的额度。官方如果另外收税，这一档会不够，要选更高一档。', 'The official price is exactly what this tier covers. If the provider adds tax where you are, you need a higher tier.')}</p>}

      <div className="mp-two mp-form">
        <label>{t('4. 账号邮箱', '4. Email of the account')}
          <input type="email" name="email" value={email} autoComplete="email" placeholder="name@company.com" aria-invalid={wrong?.field === 'email' || undefined} onChange={event => { setEmail(event.target.value); setWrong(undefined); }} />
          {error('email')}<small>{t(`你登录 ${providerName(provider)} 用的邮箱。还没有账号，先自己注册一个。`, `The one you sign in to ${providerName(provider)} with. If you have no account yet, sign up first.`)}</small>
        </label>
        <label>{t('5. 你在哪个国家或地区', '5. Country or region you are in')}
          <select name="country" value={country} aria-invalid={wrong?.field === 'country' || undefined} onChange={event => { setCountry(event.target.value); setWrong(undefined); }}>
            <option value="">{t('请选择', 'Choose')}</option>
            {placeNames(proxyPay.places[provider], lang).map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
            <option value="none">{t('不在上面的名单里', 'Not in this list')}</option>
          </select>
          {error('country')}<small><a className="mp-link" href={officialList(provider)} target="_blank" rel="noopener">{t(`${providerName(provider)}  官方订阅要求`, `${providerName(provider)} subscription requirements`)}</a></small>
        </label>
      </div>
      {elsewhere && <p className="mp-warn" role="status">{t(`你所在的地区暂不提供 ${providerName(provider)} 代付服务，我们不会扣款。`, `We cannot pay for ${providerName(provider)} in your region. You will not be charged.`)}</p>}
      {country === 'UA' && (provider === 'claude' || provider === 'chatgpt') && <p className="mp-warn" role="status">{t('官方不支持乌克兰的部分地区，下单前请先看官方名单。', 'Parts of Ukraine are not supported. Check the official list before you order.')}</p>}

      <Facts rows={[
        [t('每月付', 'You pay a month'), <><b>{usd(tier.usd)}</b>{t('，从余额扣 ', ', taken as ')}{money(tier.cents)}</>],
        [t('其中服务费', 'Our fee in it'), usd(tier.feeUsd)],
        [t('最多替你付官方订阅费（含税）', 'Most we pay the provider, tax included'), usd(tier.allowanceUsd)],
        [t('现在余额', 'Your balance'), money(balance)],
        ...(missing ? [[t('还差', 'Still needed'), <span className="mp-missing">{money(missing)}</span>] as [string, ReactNode]] : []),
      ]} />
      <Rules returnUnused={returnUnused} />
      <div>
        <label className="mp-check"><input type="checkbox" name="agreed" checked={agreed} aria-invalid={wrong?.field === 'agreed' || undefined} onChange={event => { setAgreed(event.target.checked); setWrong(undefined); }} /><span>
          {t('这个账号是我本人的，我就在上面选的国家或地区，也看过退款规则。', 'This account is my own, I am in the country or region chosen above, and I have read the refund rules.')}
          {provider === 'claude' && t('如果给公司用：公司不是在官方不支持的地区注册的，也不是由那里的公司持股过半。', ' If it is for a company: the company is not registered in an unsupported region, nor majority-owned by one that is.')}
        </span></label>
        {error('agreed')}
      </div>
      <button className="mp-button mp-main mp-big" disabled={tools.busy || !enough || elsewhere}>{missing ? t(`充值并下单，还差 ${money(missing)}`, `Top up and order, ${money(missing)} to go`) : t(`下单，从余额扣 ${money(tier.cents)}`, `Order for ${money(tier.cents)} from my balance`)}</button>
      <p className="mp-small">
        {missing > 0 && t('钱到账后自动下单，不用再点。', 'Your order is placed by itself once the money arrives. ')}
        {methods.length > 0 && t(`充值可以用${methodNames(methods, t)}付。`, `You can top up with ${methodNames(methods, t)}. `)}
        <b>{secrets(t)}</b>
      </p>
    </form>
  );
}

/** Shown before paying and kept the same in the terms. */
function Rules({ returnUnused }: { returnUnused: boolean }) {
  const { t } = useLang();
  return (
    <section className="mp-rules">
      <h3>{t('退款和续订', 'Refunds and renewal')}</h3>
      <ul className="mp-points">
        <li>{t('我们还没付给官方，你就取消：全额退回公司余额。', 'If you cancel before we have paid the provider, the full amount goes back to your company balance.')}</li>
        <li>{t('已经付给官方：这个月不退。法律规定要退的，照退。', 'Once we have paid the provider, that month is not refunded, except where the law requires it.')}</li>
        {returnUnused && <li>{t('官方实收比额度少，差额自动退回公司余额。', 'If the provider charges less than the most we pay, the difference goes back to your company balance.')}</li>}
        <li>{t('从我们付给官方那天起算一个月。到期前 7 天和 1 天发邮件提醒，到期从余额扣下个月的。', 'A month runs from the day we pay the provider. We email you 7 days and 1 day before it ends, then take the next month from your balance.')}</li>
        <li>{t('余额不够就暂停代付，不会欠费。随时可以停止续订。', 'If your balance is too low, we pause and you owe nothing. You can turn renewal off at any time.')}</li>
        <li>{t('官方涨价、这一档不够付时，我们先问你，不会自动多扣。', 'If the provider raises its price above your tier, we ask you first and never charge more by ourselves.')}</li>
      </ul>
    </section>
  );
}

const choices = (proxyPay: ProxyOverview, { next, planUsd }: ProxySubscription) =>
  [...proxyPay.tiers, ...(proxyPay.tiers.some(tier => tier.usd === next.usd) ? [] : [next])].filter(tier => planUsd <= tier.allowanceUsd).sort((a, b) => a.usd - b.usd);

function Subscription({ item, proxyPay, balance, tools, actions, goOn }: { item: ProxySubscription; proxyPay: ProxyOverview; balance: number; tools: Page; actions: ProxyPayActions; goOn: (tier: ProxyTier) => void }) {
  const { lang, t } = useLang();
  const [period, ...older] = item.periods;
  const state = subscriptionState(item, lang, t);
  const active = item.state === 'active';
  const ends = item.renewsAt && calendarDay(item.renewsAt, lang);
  if (!period) return null;

  async function cancel() {
    const asking = period.state === 'processing';
    if (!await tools.ask({
      title: item.state === 'paused' ? t('结束这个代付？', 'End this subscription payment?') : t('取消这笔代付？', 'Cancel this payment?'),
      body: item.state === 'paused' ? t('以后不再续，也不会再提醒。', 'It will not continue and you get no more reminders.')
        : asking ? t(`客服正在付款。还没付出去就全额退回 ${money(period.cents)}；已经付了，这个月照常用，之后不再续。`, `We are paying it right now. If the money has not left yet, all ${money(period.cents)} goes back to your balance. If it has, you keep this month and it does not renew.`)
        : t(`还没付给官方，${money(period.cents)} 全额退回公司余额。`, `The provider has not been paid, so all ${money(period.cents)} goes back to your company balance.`),
      action: item.state === 'paused' ? t('结束', 'End it') : t('取消代付', 'Cancel payment'),
    })) return;
    let status = '';
    await tools.act(async () => { ({ status } = await actions.cancel(item.id)); }, () => status === 'returned' ? t(`已取消，${money(period.cents)} 退回公司余额。`, `Cancelled. ${money(period.cents)} is back in your balance.`)
      : status === 'asked' ? t('已告诉客服。结果会显示在这里，也会发邮件给你。', 'We have been told. The result shows here and is emailed to you.') : t('已结束。', 'Ended.'));
  }
  const renewal = (on: boolean) => tools.act(() => actions.autoRenew(item.id, on), on ? t('到期会自动续订。', 'It renews automatically.')
    : ends ? t(`已停止续订，这个月用到 ${ends}。`, `Renewal is off. This month runs until ${ends}.`) : t('已停止续订，用完这一个月就结束。', 'Renewal is off. It ends after this one month.'));

  return (
    <Card wide title={item.planName} action={<Badge good={state.good}>{state.text}</Badge>}>
      <p>{item.email} · {placeNames([item.country], lang)[0].name}</p>
      {active && <Progress period={period} />}
      {item.state === 'paused' && <Paused item={item} tiers={choices(proxyPay, item)} balance={balance} tools={tools} goOn={goOn} />}
      {active && period.state === 'action' && <Answer key={period.number} item={item} period={period} proxyPay={proxyPay} tools={tools} actions={actions} />}
      {item.cancelAsked && <p className="mp-warn" role="status">{t('你已申请取消，客服在核对这笔钱付出去没有。', 'You asked to cancel. We are checking whether the money has already left.')}</p>}
      <Facts rows={[
        [t('每月付', 'You pay a month'), `${usd(period.usd)}${t('，从余额扣 ', ', taken as ')}${money(period.cents)}`],
        [t('其中服务费', 'Our fee in it'), usd(period.feeUsd)],
        [t('最多替你付官方订阅费（含税）', 'Most we pay the provider, tax included'), usd(period.allowanceUsd)],
        ...(period.officialUsdCents === null ? [] : [[t('官方实收', 'The provider charged'), usd(period.officialUsdCents / 100)] as [string, string]]),
        ...(period.returnedCents ? [[t('差额已退回余额', 'Returned to your balance'), money(period.returnedCents)] as [string, string]] : []),
        ...(active && ends ? [[item.autoRenew ? t('下次续订', 'Next renewal') : t('用到', 'Runs until'), item.autoRenew ? t(`${ends}，扣 ${money(item.next.cents)}`, `${ends}, ${money(item.next.cents)}`) : ends] as [string, string]] : []),
      ]} />
      {active && item.autoRenew && ends && balance < item.next.cents && <p className="mp-warn">{t(`余额 ${money(balance)}，续订还差 ${money(item.next.cents - balance)}。到期不够会暂停，不会欠费。`, `Your balance is ${money(balance)}, ${money(item.next.cents - balance)} short of the renewal. If it is still short then, we pause and you owe nothing.`)} <button type="button" className="mp-link" onClick={() => tools.go({ view: 'topups' })}>{t('去充值', 'Top up')} →</button></p>}
      <div className="mp-actions-left">
        {active && !item.cancelAsked && <button type="button" className="mp-button" disabled={tools.busy} onClick={() => void renewal(!item.autoRenew)}>{item.autoRenew ? t('停止续订', 'Turn renewal off') : t('恢复续订', 'Turn renewal on')}</button>}
        {(item.state === 'paused' || (period.state !== 'done' && !item.cancelAsked)) && <button type="button" className="mp-link" disabled={tools.busy} onClick={() => void cancel()}>{item.state === 'paused' ? t('不续了，结束', 'Do not continue, end it') : period.state === 'processing' ? t('申请取消', 'Ask to cancel') : t('取消，全额退回余额', 'Cancel for a full return')}</button>}
      </div>
      {older.length > 0 && <Table label={t('以前的月份', 'Earlier months')} rows={older} id={row => String(row.number)} columns={[
        { name: t('付给官方', 'Provider paid'), cell: row => row.paidOn ? calendarDay(row.paidOn, lang) : '—' },
        { name: t('用到', 'Until'), cell: row => row.until ? calendarDay(row.until, lang) : '—' },
        { name: t('扣款', 'Charged'), number: true, cell: row => money(row.cents) },
        { name: t('退回', 'Returned'), number: true, cell: row => row.returnedCents ? money(row.returnedCents) : '—' },
      ]} />}
    </Card>
  );
}

function Progress({ period }: { period: ProxyPeriod }) {
  const { lang, t } = useLang();
  const at = { paid: 0, processing: 1, action: 1, done: 2, returned: 2 }[period.state];
  const steps: [string, string][] = [
    [t('已付款', 'Paid to us'), day(period.at, lang)],
    period.state === 'action' ? [t('需要你处理', 'Needs you'), t('原因在下面', 'See below')] : [t('客服处理中', 'We are paying it'), at > 1 ? t('已完成', 'Finished') : at === 1 ? t('正在付给官方', 'Paying the provider') : t('按下单先后处理', 'In order of payment')],
    [t('已代付', 'Provider paid'), period.paidOn ? calendarDay(period.paidOn, lang) : t('付好会发邮件告诉你', 'We email you when it is done')],
  ];
  return (
    <ol className="mp-proxy-steps" aria-label={t('进度', 'Progress')}>{steps.map(([name, note], i) => (
      <li key={name} data-state={i < at || period.state === 'done' ? 'done' : i === at ? period.state === 'action' ? 'action' : 'now' : 'later'} aria-current={i === at ? 'step' : undefined}><b>{name}</b><small>{note}</small></li>
    ))}</ol>
  );
}

/** Our question, and what most of them are about: the address and the plan. */
function Answer({ item, period, proxyPay, tools, actions }: { item: ProxySubscription; period: ProxyPeriod; proxyPay: ProxyOverview; tools: Page; actions: ProxyPayActions }) {
  const { t } = useLang();
  const plans = proxyPay.plans.filter(plan => plan.provider === item.provider && covers(period, plan));
  const [email, setEmail] = useState(item.email);
  const [plan, setPlan] = useState(plans.some(one => one.id === item.plan) ? item.plan : '');
  const [wrong, setWrong] = useState('');
  return (
    <section className="mp-asked">
      <h3>{t('需要你处理', 'What we need from you')}</h3>
      <p className="mp-strong">{period.reason}</p>
      <form className="mp-form mp-two" noValidate onSubmit={event => {
        event.preventDefault();
        const problem = emailProblem(email, t)?.text ?? (plan ? '' : t('请选择官方套餐。', 'Choose the official plan.'));
        setWrong(problem);
        if (!problem) void tools.act(() => actions.answer(item.id, { email: email.trim(), plan }), t('收到，我们接着处理。', 'Thank you. We carry on.'));
      }}>
        <label>{t('账号邮箱', 'Email of the account')}<input type="email" value={email} onChange={event => setEmail(event.target.value)} /></label>
        <label>{t('官方套餐', 'Official plan')}<select value={plan} onChange={event => setPlan(event.target.value)}>
          {!plan && <option value="">{t('请选择', 'Choose')}</option>}
          {plans.map(one => <option key={one.id} value={one.id}>{one.name}{t('，', ', ')}{usd(one.usd)}{t(' / 月', ' a month')}</option>)}
        </select></label>
        {wrong && <p className="mp-field-error" role="alert">{wrong}</p>}
        <p className="mp-small">{secrets(t)}{!plans.some(one => one.id === item.plan) && t('这一档已经不够付原来的套餐。可以改选够付的套餐，或者取消拿回全款，再按更高一档下单。', ' This tier no longer covers your plan. Choose one it covers, or cancel for a full return and order a higher tier.')}</p>
        <button className="mp-button mp-main" disabled={tools.busy}>{t('我处理好了', 'I’ve done this')}</button>
      </form>
    </section>
  );
}

function Paused({ item, tiers, balance, tools, goOn }: { item: ProxySubscription; tiers: ProxyTier[]; balance: number; tools: Page; goOn: (tier: ProxyTier) => void }) {
  const { t } = useLang();
  const [chosen, setChosen] = useState(item.next.usd);
  const tier = tiers.find(one => one.usd === chosen) ?? tiers[0];
  const missing = tier ? Math.max(0, tier.cents - balance) : 0;
  return (
    <section className="mp-asked">
      <h3>{t('已暂停代付，没有扣钱', 'Paused, nothing was charged')}</h3>
      <p>{item.pausedWhy === 'price' ? t(`${item.planName} 现在官方收 ${usd(item.planUsd)}，原来那一档不够付。换到够付的一档就能接着用。`, `${item.planName} is now ${usd(item.planUsd)}, more than your tier covers. Choose one that covers it to go on.`)
        : item.pausedWhy === 'balance' ? t('续订那天余额不够。充值后点「继续代付」，从我们付给官方那天重新算一个月。', 'Your balance was too low on the renewal day. Top up and choose Continue. A new month starts on the day we pay the provider.')
        : t('公司账号停用期间没有续订。现在可以继续。', 'It did not renew while the company account was suspended. You can go on now.')}</p>
      {!tier ? <p className="mp-warn">{t('现在没有一档够付这个套餐，请联系客服。', 'None of our tiers covers this plan at the moment. Please contact us.')}</p> : <form className="mp-form" onSubmit={event => { event.preventDefault(); goOn(tier); }}>
        <label>{t('每月付', 'You pay a month')}<select value={tier.usd} onChange={event => setChosen(Number(event.target.value))}>
          {tiers.map(one => <option key={one.usd} value={one.usd}>{usd(one.usd)}{t(`，扣 ${money(one.cents)}，最多替你付 ${usd(one.allowanceUsd)}`, `, ${money(one.cents)}, pays up to ${usd(one.allowanceUsd)}`)}</option>)}
        </select></label>
        <button className="mp-button mp-main" disabled={tools.busy}>{missing ? t(`充值并继续，还差 ${money(missing)}`, `Top up and continue, ${money(missing)} to go`) : t(`继续代付，扣 ${money(tier.cents)}`, `Continue for ${money(tier.cents)}`)}</button>
      </form>}
    </section>
  );
}

function Past({ item }: { item: ProxySubscription }) {
  const { lang, t } = useLang();
  const [period] = item.periods;
  return (
    <li><span><b>{item.planName}</b> {item.email}{period?.state === 'returned' && period.reason && <small className="mp-reason">{t('原因：', 'Reason: ')}{period.reason}</small>}</span>
      <span>{subscriptionState(item, lang, t).text}{period?.returnedCents ? ` ${money(period.returnedCents)}` : ''}{item.stoppedAt && t(`，${day(item.stoppedAt, lang)}`, `, ${day(item.stoppedAt, lang)}`)}</span></li>
  );
}

function Contact() {
  const { t } = useLang();
  const qr = '/enterprise/wechat-amelia.png';
  return (
    <Card wide title={t('有问题找客服 Amelia', 'Questions? Talk to Amelia')}>
      <div className="mp-wechat">
        <img src={qr} alt={t('客服 Amelia 的微信二维码', 'WeChat QR code for Amelia, our customer service contact')} width="890" height="878" loading="lazy" />
        <div>
          <p>{t('用微信扫码加客服，说一声公司名就行。', 'Scan with WeChat and tell us your company name.')}</p>
          <p className="mp-phone-only">{t('在手机上：长按二维码识别，或者先保存，再用微信「扫一扫」从相册里选。', 'On this phone: press and hold the code, or save it and choose it from your photos in WeChat Scan.')}</p>
          <a className="mp-button mp-phone-only" href={qr} download="metatree-wechat.png">{t('保存二维码', 'Save the QR code')}</a>
          <p>{t('不用微信？写信到 ', 'Not on WeChat? Email ')}<a className="mp-link" href="mailto:hello@metatreelab.ai">hello@metatreelab.ai</a></p>
          <p className="mp-small">{secrets(t)}</p>
        </div>
      </div>
    </Card>
  );
}
