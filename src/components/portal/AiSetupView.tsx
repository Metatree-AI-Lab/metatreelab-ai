import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { localizedHref } from '../../config/site';
import { setupRefund, supportedPlaces } from '../../data/ai-setup-page';
import AiSetupAirwallex, { type AirwallexCheckout, type SetupCheckout } from './AiSetupAirwallex';
import { ApiError } from './api';
import type { Admin } from './types';
import { translate } from './text';
import { Badge, Card, Facts, useLang } from './ui';

const path = '/business/ai-setup';
const names = { claude: 'Claude', chatgpt: 'Codex' } as const;
type Provider = keyof typeof names;
type Channel = SetupCheckout['channel'];
const channels = ['stripe', 'airwallex'] as const;
const states = {
  requested: ['等待 Amelia 确认', 'Waiting for Amelia to confirm'],
  approved: ['可以付款', 'Ready to pay'],
  pending: ['等待收款确认', 'Waiting for payment confirmation'],
  review: ['付款需要核对', 'Payment under review'],
  paid: ['已付款，等待开始', 'Paid · waiting to start'],
  running: ['正在协助开通', 'Setup in progress'],
  verification_failed: ['身份验证未通过', 'Identity check unsuccessful'],
  retry_requested: ['已提交免费重新申请', 'Free reapplication requested'],
  completed: ['已完成', 'Completed'],
  declined: ['暂无法办理', 'Unable to proceed'],
  cancelled: ['已取消', 'Cancelled'],
  refund_requested: ['已提交退款申请', 'Refund requested'],
  refunded: ['已退款', 'Refunded'],
} as const;
type Order = {
  _id: string; provider: Provider; country: string; state: keyof typeof states; amountCents: number;
  currency: 'CNY'; createdAt: string; cancelRequested: boolean; reapplications: number; channel: Channel | null;
};
type Overview = { price: Pick<Order, 'amountCents' | 'currency'>; terms: string; places: Record<Provider, string[]>; choices: Record<Channel, string[]>; orders: Order[] };
const terminal = ['completed', 'declined', 'cancelled', 'refunded'];
const canCancel = ['requested', 'approved', 'pending', 'paid'];

export default function AiSetupView({ tools }: Pick<Admin, 'tools'>) {
  const { lang, t } = useLang();
  const { request, ask, consented } = tools;
  const [data, setData] = useState<Overview>();
  const [airwallex, setAirwallex] = useState<{ orderId: string; payment: AirwallexCheckout }>();
  const [problem, setProblem] = useState('');
  const [provider, setProvider] = useState<Provider>('claude');
  const [country, setCountry] = useState('');
  const [busy, setBusy] = useState(false);
  const requestId = useRef<string | undefined>(undefined);
  const answer = useRef(0);
  const contact = localizedHref('/services/enterprise/ai-setup/', lang) + '#wechat';
  const regions = new Intl.DisplayNames([lang], { type: 'region' });
  const price = (record: Pick<Order, 'amountCents' | 'currency'>) => `${record.currency} ¥${(record.amountCents / 100).toFixed(2)}`;
  const message = useCallback((error: unknown) => {
    const t = translate(lang);
    if (error instanceof ApiError && error.code === 'AI_SETUP_PAYMENT_PROCESSING') return t('原付款仍在核对，暂时无法切换通道。', 'The original payment is still being checked. You can switch providers once it is closed.');
    if (error instanceof ApiError && error.status === 409) return t('订单状态已更新，请查看最新进度。', 'The order changed. Check its latest status.');
    if (error instanceof ApiError && error.status === 503) return t('暂时无法使用在线付款，请联系 Amelia。', 'Online payment is temporarily unavailable. Contact Amelia.');
    return t('没能完成操作，请刷新进度后重试。', 'That did not go through. Refresh the order status and try again.');
  }, [lang]);
  const load = useCallback(async () => {
    const sequence = ++answer.current;
    try {
      const result = await request<Overview>(path);
      if (sequence === answer.current) setData(result);
    } catch (error) {
      if (sequence === answer.current) setProblem(message(error));
    }
  }, [request, message]);
  useEffect(() => {
    void load();
    const refresh = () => { if (!document.hidden) void load(); };
    const timer = window.setInterval(refresh, 15000);
    addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      answer.current++;
      clearInterval(timer);
      removeEventListener('pageshow', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [load]);
  const act = async (work: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    setProblem('');
    try { await work(); } catch (error) { setProblem(message(error)); }
    finally { await load(); setBusy(false); }
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void act(async () => {
      requestId.current ??= crypto.randomUUID();
      await request(path, 'POST', { provider, country, requestId: requestId.current });
      requestId.current = undefined;
      setCountry('');
    });
  };
  const methodNames: Record<string, string> = { card: t('银行卡', 'Card'), alipaycn: t('支付宝', 'Alipay'), wechatpay: t('微信支付', 'WeChat Pay') };
  const checkout = async (order: Order) => {
    if (!data) return;
    const available = channels.filter(channel => data.choices[channel].length);
    let selected = order.channel && available.includes(order.channel) ? order.channel : available[0];
    if (!selected) {
      setProblem(t('暂时无法使用在线付款，请联系 Amelia。', 'Online payment is temporarily unavailable. Contact Amelia.'));
      return;
    }
    const agreed = await ask({
      title: t('确认开通服务费', 'Confirm the setup fee'),
      body: <>
        <p><strong>{price(order)}</strong> · {t('每个账号一次，不含官方订阅费，无自动续费。', 'One charge for one account. Official subscription is separate. No auto-renewal.')}</p>
        <p>{setupRefund[lang]}</p>
        <label>{t('付款通道', 'Payment provider')}<select defaultValue={selected} onChange={event => { selected = event.target.value as Channel; }}>
          {channels.map(channel => <option key={channel} value={channel} disabled={!available.includes(channel)}>{channel === 'stripe' ? 'Stripe' : 'Airwallex'} · {data.choices[channel].map(method => methodNames[method]).join(lang === 'zh' ? '、' : ', ') || t('暂不可用', 'Unavailable')}</option>)}
        </select></label>
        {order.channel && <p>{t('切换通道前会先核对并关闭原付款。', 'We check and close the previous checkout before switching providers.')}</p>}
      </>,
      agree: t('我已阅读并同意开通服务与退款规则。', 'I agree to the setup service and refund terms.'),
      action: t('继续结账', 'Continue to checkout'),
    });
    if (agreed !== true) return;
    await act(async () => {
      const result = await consented(() => request<SetupCheckout>(`${path}/${order._id}/checkout`, 'POST', { terms: data.terms, channel: selected, locale: lang }));
      if (result?.channel === 'stripe') location.assign(result.url);
      if (result?.channel === 'airwallex') setAirwallex({ orderId: order._id, payment: result });
    });
  };
  const cancel = async (order: Order) => {
    const agreed = await ask({
      title: t('取消这笔开通订单？', 'Cancel this setup order?'),
      body: t('服务开始前可以取消。已付款的订单将等待退款确认。', 'You can cancel before the service starts. If you paid, the order will await refund confirmation.'),
      action: t('确认取消订单', 'Confirm cancellation'),
    });
    if (agreed === true) await act(async () => { setAirwallex(undefined); await request(`${path}/${order._id}/cancel`, 'POST'); });
  };
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('order');
    if (!id || !/^[a-f0-9]{24}$/.test(id)) return;
    void request(`${path}/${id}/check`, 'POST').then(load, load);
  }, [load, request]);
  const dismissPayment = (id: string) => {
    setAirwallex(undefined);
    void act(() => request(`${path}/${id}/check`, 'POST'));
  };
  const open = data?.orders.some(order => order.provider === provider && !terminal.includes(order.state));
  return <div className="mp-grid">
    <Card wide title={t('Claude / Codex 开通服务', 'Claude / Codex setup service')} action={<a className="mp-link" href={contact}>{t('联系 Amelia', 'Contact Amelia')} ↗</a>}>
      <p>{data && <strong>{price(data.price)} · </strong>}{t('每个账号一次性收费，不含官方订阅费。Amelia 确认可以办理后，你会在订单中看到付款按钮。', 'One fee per account, with the official subscription payable separately. The order shows a payment button once Amelia confirms eligibility.')}</p>
      <p>{t('你在官方页面亲自完成验证。请勿发给我们密码、验证码或证件。', 'Complete identity verification on the provider’s own page. Keep passwords, verification codes and ID documents to yourself.')}</p>
      {problem && <p role="alert">{problem} <button className="mp-link" type="button" onClick={() => { setProblem(''); void load(); }}>{t('刷新进度', 'Refresh status')}</button></p>}
      {!data && !problem && <p role="status">{t('正在读取订单…', 'Loading orders…')}</p>}
    </Card>
    {data?.orders.map(order => <Card key={order._id} title={names[order.provider]} action={<Badge good={['paid', 'running', 'completed'].includes(order.state)}>{order.cancelRequested && order.state === 'pending' ? t('正在核对取消', 'Checking cancellation') : states[order.state][lang === 'zh' ? 0 : 1]}</Badge>}>
      <Facts rows={[
        [t('订单号', 'Order'), order._id], [t('所在地区', 'Location'), regions.of(order.country)], [t('服务费', 'Service fee'), price(order)],
        ...(order.reapplications ? [[t('免费重新申请', 'Free reapplications'), order.reapplications] as [string, number]] : []),
      ]} />
      {order.state === 'requested' && <p>{t('联系 Amelia 时可提供订单号，方便确认。', 'Share the order number with Amelia when you contact her.')}</p>}
      {order.state === 'pending' && <p>{t('如果你已付款，请先刷新进度。上次付款失败或中途退出，可以继续原订单。', 'If you already paid, check the status first. If the payment failed or you left checkout, you can continue the same order.')}</p>}
      {order.state === 'verification_failed' && <p>{setupRefund[lang]}</p>}
      {airwallex?.orderId === order._id && order.state === 'pending' && order.channel === 'airwallex' && !order.cancelRequested &&
        <AiSetupAirwallex payment={airwallex.payment} complete={() => dismissPayment(order._id)} close={() => dismissPayment(order._id)} />}
      <div className="mp-actions">
        {airwallex?.orderId !== order._id && !order.cancelRequested && ['approved', 'pending'].includes(order.state) && <button className="mp-button mp-main" type="button" disabled={busy} onClick={() => void checkout(order)}>{order.state === 'approved' ? t('支付服务费', 'Pay setup fee') : t('继续付款或切换通道', 'Continue or switch payment provider')}</button>}
        {['pending', 'review', 'refund_requested'].includes(order.state) && <button className="mp-button" type="button" disabled={busy} onClick={() => void act(() => request(`${path}/${order._id}/check`, 'POST'))}>{t('核对进度', 'Check status')}</button>}
        {order.state === 'verification_failed' && <button className="mp-button mp-main" type="button" disabled={busy} onClick={() => void act(() => request(`${path}/${order._id}/retry`, 'POST'))}>{t('免费重新申请', 'Reapply for free')}</button>}
        {!order.cancelRequested && canCancel.includes(order.state) && <button className="mp-link" type="button" disabled={busy} onClick={() => void cancel(order)}>{t('取消订单', 'Cancel order')}</button>}
      </div>
    </Card>)}
    {data && <Card wide title={t('申请协助开通', 'Request account setup')}>
      <form className="mp-form" onSubmit={submit}>
        <label>{t('要开通的账号', 'Account to set up')}<select value={provider} onChange={event => { setProvider(event.target.value as Provider); setCountry(''); requestId.current = undefined; }}><option value="claude">Claude</option><option value="chatgpt">Codex</option></select></label>
        <label>{t('你所在的国家或地区', 'Your country or region')}<select required value={country} onChange={event => { setCountry(event.target.value); requestId.current = undefined; }}>
          <option value="" disabled>{t('选择国家或地区', 'Select a country or region')}</option>
          {data.places[provider].map(code => ({ code, name: regions.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name, lang)).map(({ code, name }) => <option value={code} key={code}>{name}</option>)}
        </select></label>
        <a className="mp-link" href={provider === 'claude' ? supportedPlaces.claude : supportedPlaces.openai} target="_blank" rel="noreferrer">{t('查看官方支持地区', 'See supported locations')} ↗</a>
        {open ? <p>{t('这个服务已有一笔进行中的订单，可在上方查看。', 'You already have an open order for this service. See its progress above.')}</p> : <button className="mp-button mp-main" type="submit" disabled={busy || !country}>{t('提交确认申请', 'Request confirmation')}</button>}
      </form>
    </Card>}
  </div>;
}
