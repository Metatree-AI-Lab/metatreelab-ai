import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { localizedHref, siteConfig, type Locale } from '../../config/site';
import { GUEST_CHECKOUT_OPEN } from '../../config/switches.ts';
import { accountPurchaseHref, guestOrderRecoveryHref } from '../../data/guest-purchase';
import { LIGHT_VPN_TRAFFIC_GB, sharedVpnCountries } from '../../data/enterprise';
import { Lang } from '../portal/ui';
import GuestVpnDetails from './GuestVpnDetails';
import {
  activeOrderKey, amount, buildSelection, CheckoutError, inputOptions, localeText, orderKey, orderRoute, path,
  paymentUrl, quoteMatches, readSession, request, safeUrl, saveSession, selectFromUrl, validOrderId, validVpnDelivery,
  type Catalog, type CreatedOrder, type Delivery, type Order, type OrderAccess, type Quote, type Selection, type Variant,
} from './checkout';
import { LEGAL_VERSION } from '../../data/legal-version.mjs';
import './checkout.css';

const productNames: Record<string, [string, string]> = {
  'light-vpn': ['个人 VPN 轻量版', 'Light VPN'],
  'basic-vpn': ['个人 VPN', 'Personal VPN'],
  'team-vpn': ['团队 VPN', 'Team VPN'],
  'dedicated-vpn': ['企业专属 VPN', 'Dedicated business VPN'],
  'ai-membership': ['企业 AI 会员', 'Business AI membership'],
  'proxy-pay': ['代付订阅', 'Subscription payment service'],
  'ai-setup': ['协助开通 AI 账号', 'AI account setup'],
  'remote-mac': ['云端 Mac', 'Cloud Mac'],
  'au-dedicated': ['澳洲独立 Mac', 'Dedicated Australian Mac'],
  metatown: ['MetaTown 远程办公室', 'MetaTown remote office'],
  fde: ['FDE 企业内训', 'FDE business training'],
};
const optionNames: Record<string, [string, string]> = {
  region: ['服务地区', 'Service region'], quantity: ['数量', 'Quantity'], plan: ['订阅套餐', 'Subscription plan'],
  country: ['所在国家或地区', 'Country or territory'], provider: ['服务商', 'Provider'], term: ['购买周期', 'Billing period'],
  model: ['机型', 'Model'], hours: ['小时数', 'Hours'],
};
const regions: Record<string, [string, string]> = {
  australia: ['澳洲', 'Australia'], singapore: ['新加坡', 'Singapore'], japan: ['日本', 'Japan'], korea: ['韩国', 'South Korea'],
};

type Props = { api: string; locale: Locale; development: boolean };
type Intent = { key: string; email: string; quote: Quote };
type Job = 'quote' | 'pay' | 'cancel' | 'email' | 'claim' | 'delivery';

const reroute = (orderId: string) => history.replaceState(null, '', location.pathname + '?' + new URLSearchParams({ orderId }));
const waitFor = (order: Order) => order.refund?.status === 'pending' || order.status === 'pending' || (order.status === 'paid' && order.delivery?.status === 'pending');

export default function GuestCheckout({ api, development, locale }: Props) {
  const zh = locale === 'zh';
  const [recovery] = useState(() => new URLSearchParams(location.search).get('recover') === '1');
  const otherLocale = zh ? 'en' : 'zh';
  const recoverHref = guestOrderRecoveryHref(locale);
  const t = (chinese: string, english: string) => zh ? chinese : english;
  const deliveryRateMessage = t('查看过于频繁，请稍后重新查看同一笔订单。', 'Too many requests. Check this order again in a moment.');
  const label = (names: Record<string, [string, string]>, id: string, fallback = id) => names[id]?.[zh ? 0 : 1] ?? fallback;
  const [catalog, setCatalog] = useState<Catalog>();
  const [catalogFailed, setCatalogFailed] = useState(false);
  const [productId, setProductId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [quote, setQuote] = useState<Quote>();
  const [email, setEmail] = useState('');
  const [consented, setConsented] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [access, setAccess] = useState<OrderAccess>();
  const [order, setOrder] = useState<Order>();
  const [delivery, setDelivery] = useState<Delivery>();
  const [deliveryRetryAt, setDeliveryRetryAt] = useState(0);
  const [claimToken, setClaimToken] = useState('');
  const [sent, setSent] = useState(false);
  const [cancelAsked, setCancelAsked] = useState(false);
  const [error, setError] = useState('');
  const [statusUnavailable, setStatusUnavailable] = useState(false);
  const [job, setJob] = useState<Job>();
  const [started, setStarted] = useState(false);
  const [languageHref, setLanguageHref] = useState(recovery ? guestOrderRecoveryHref(otherLocale) : localizedHref(path, otherLocale));
  const busy = useRef(false);
  const requestVersion = useRef(0);
  const intent = useRef<Intent | undefined>(undefined);
  const handoff = useRef<URLSearchParams | undefined>(undefined);
  const product = catalog?.products.find(item => item.id === productId);
  const variant = product?.variants.find(item => item.id === variantId);

  function name(id: string) {
    const known = catalog?.products.find(item => item.id === id);
    return label(productNames, id, known ? localeText(known.name, locale) : t('所选服务', 'Selected service'));
  }

  function variantName(item: Variant) {
    if (item.id === 'monthly') return t('一个月', 'One month');
    if (item.id === 'annual') return t('按年', 'Annual');
    if (/^usd-\d+$/.test(item.id)) return 'US$' + item.id.slice(4);
    return localeText(item.name, locale);
  }

  function optionLabel(key: string) {
    return productId === 'team-vpn' && key === 'quantity' ? t('席位数', 'Seats') : label(optionNames, key);
  }

  function optionValue(key: string, value: string) {
    if (key === 'region') return label(regions, value);
    if (key === 'plan') {
      const item = variant?.plans?.find(plan => plan.id === value);
      return item ? localeText(item.name, locale) : value;
    }
    if (key === 'country' && /^[a-z]{2}$/i.test(value)) {
      return new Intl.DisplayNames([locale], { type: 'region' }).of(value.toUpperCase()) ?? value;
    }
    return value;
  }

  async function fetchQuote(selected: Selection, selectedVariant: Variant, source: Catalog) {
    const next = await request<Quote>(api, '/quotes', { body: selected });
    return quoteMatches(next, selected, selectedVariant, source.terms) ? next : undefined;
  }

  async function loadCatalog(params?: URLSearchParams, retrySelection?: Selection) {
    setCatalogFailed(false);
    try {
      const next = await request<Catalog>(api, '/catalog');
      if (params || retrySelection) {
        const input = params ?? new URLSearchParams({
          productId: retrySelection!.productId, variantId: retrySelection!.variantId,
          ...Object.fromEntries(Object.entries(retrySelection!.options).map(([key, value]) => [key, String(value)])),
        });
        const selected = selectFromUrl(next, input);
        setProductId(selected.product?.id ?? '');
        setVariantId(selected.variant?.id ?? '');
        setFields(selected.fields);
        if (selected.invalid) {
          setError(t('链接中的规格不可用，请核对后重新选择。', 'The selection in this link is unavailable. Review your choices and select again.'));
        } else if (params && selected.variant) {
          const result = buildSelection(selected.product, selected.variant, selected.fields);
          if (result) {
            const initialQuote = await fetchQuote(result, selected.variant, next).catch(() => undefined);
            if (initialQuote) setQuote(initialQuote);
            else setError(t('无法为所选规格报价，请核对可售状态后重试。', 'A quote is unavailable for this selection. Check availability and try again.'));
          }
        }
      }
      setCatalog(next);
    } catch {
      setCatalogFailed(true);
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const id = params.get('orderId');
    if (validOrderId(id)) {
      const claim = new URLSearchParams(location.hash.slice(1)).get('claimToken');
      reroute(id);
      setOrderId(id);
      setClaimToken(claim ?? '');
      setAccess(readSession<OrderAccess>(orderKey(id)));
    } else if (!recovery) {
      const active = !params.has('productId') && readSession<string>(activeOrderKey);
      if (typeof active === 'string' && validOrderId(active) && readSession<OrderAccess>(orderKey(active))) {
        reroute(active);
        setOrderId(active);
        setAccess(readSession<OrderAccess>(orderKey(active)));
      } else {
        handoff.current = params;
        const wanted = params.get('productId') ?? '';
        if (productNames[wanted]) setProductId(wanted);
        if (GUEST_CHECKOUT_OPEN) void loadCatalog(params);
      }
    }
    setStarted(true);
  }, [api, recovery]);

  useEffect(() => {
    function readClaimLink() {
      const id = new URLSearchParams(location.search).get('orderId');
      const token = new URLSearchParams(location.hash.slice(1)).get('claimToken');
      if (!validOrderId(id) || !token) return;
      requestVersion.current++;
      reroute(id);
      setOrderId(id);
      setClaimToken(token);
      setOrder(undefined);
      setAccess(readSession<OrderAccess>(orderKey(id)));
      setDeliveryRetryAt(0);
      setDelivery(undefined);
      setSent(false);
      setError('');
    }
    addEventListener('hashchange', readClaimLink);
    return () => removeEventListener('hashchange', readClaimLink);
  }, []);

  useEffect(() => {
    const alternate = localizedHref(path, otherLocale);
    if (recovery && !orderId) {
      setLanguageHref(guestOrderRecoveryHref(otherLocale));
      return;
    }
    if (orderId) {
      setLanguageHref(alternate + '?' + new URLSearchParams({ orderId }));
      return;
    }
    if (!productId) { setLanguageHref(alternate); return; }
    const params = new URLSearchParams({ productId });
    if (variant) {
      params.set('variantId', variant.id);
      params.set('currency', variant.currency);
      for (const [key] of inputOptions(variant, fields.plan)) if (fields[key]) params.set(key, fields[key]);
    }
    setLanguageHref(alternate + '?' + params);
  }, [otherLocale, orderId, recovery, productId, variant, fields]);

  useEffect(() => {
    if (!orderId || !access || claimToken) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const version = requestVersion.current;
    async function read() {
      if (!access || requestVersion.current !== version) return;
      try {
        const next = await request<Order>(api, orderRoute(orderId), { token: access.token });
        if (stopped || requestVersion.current !== version) return;
        setOrder(next);
        setStatusUnavailable(false);
        if (waitFor(next)) timer = setTimeout(read, 3500);
      } catch (failure) {
        if (stopped || requestVersion.current !== version) return;
        if (failure instanceof CheckoutError && [401, 403, 404].includes(failure.status)) {
          requestVersion.current++;
          saveSession(orderKey(orderId), undefined);
          setAccess(undefined);
          setOrder(undefined);
          setDelivery(undefined);
          return;
        }
        setStatusUnavailable(true);
        timer = setTimeout(read, 6500);
      }
    }
    void read();
    return () => { stopped = true; clearTimeout(timer); };
  }, [api, orderId, access, claimToken]);

  useEffect(() => {
    if (delivery?.status !== 'ready' || delivery.kind !== 'vpn') return;
    const validUntil = delivery.validUntil;
    let timer: ReturnType<typeof setTimeout>;
    const expire = () => {
      clearTimeout(timer);
      const remaining = Date.parse(validUntil) - Date.now();
      if (remaining <= 0) setDelivery({ status: 'expired', kind: 'vpn', validUntil });
      else timer = setTimeout(expire, Math.min(remaining, 2_147_483_647));
    };
    expire();
    document.addEventListener('visibilitychange', expire);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', expire); };
  }, [delivery]);

  useEffect(() => {
    if (!deliveryRetryAt) return;
    const timer = setTimeout(() => {
      setDeliveryRetryAt(0);
      setError(message => message === deliveryRateMessage ? '' : message);
    }, Math.max(0, deliveryRetryAt - Date.now()));
    return () => clearTimeout(timer);
  }, [deliveryRetryAt]);

  async function run(nextJob: Job, action: () => Promise<void>, onError?: (failure: unknown) => void) {
    if (busy.current) return;
    busy.current = true;
    setJob(nextJob);
    setError('');
    try {
      await action();
    } catch (failure) {
      if (onError) onError(failure);
      else if (failure instanceof CheckoutError && failure.status === 429) {
        setError(t('请求过于频繁，请稍后重试。', 'Too many requests. Try again in a moment.'));
      } else setError(t('暂时无法完成，请重试。', 'This could not be completed. Try again.'));
    } finally {
      setJob(undefined);
      busy.current = false;
    }
  }

  function resetQuote() {
    setQuote(undefined);
    setConsented(false);
    setError('');
  }

  function chooseProduct(id: string) {
    resetQuote();
    setProductId(id);
    const next = catalog?.products.find(item => item.id === id);
    setVariantId(next?.availability === 'available' && next.variants.length === 1 ? next.variants[0].id : '');
    setFields({});
  }

  function chooseVariant(value: string) {
    resetQuote();
    setVariantId(value);
    setFields({});
  }

  function chooseOption(key: string, value: string) {
    resetQuote();
    setFields(current => ({ ...current, [key]: value, ...(key === 'plan' && { country: '' }) }));
  }

  async function getQuote(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!catalog || !variant) return;
    const selected = buildSelection(product, variant, fields);
    if (!selected) return;
    await run('quote', async () => {
      const next = await fetchQuote(selected, variant, catalog);
      if (!next) {
        await loadCatalog(undefined, selected);
        setError(t('价格或条款已更新，请重新查看报价。', 'Pricing or terms changed. Review a new quote.'));
        return;
      }
      setQuote(next);
      setConsented(false);
    }, failure => {
      if (failure instanceof CheckoutError && failure.status < 500) void loadCatalog(undefined, selected);
      setError(t('无法为所选规格报价，请核对可售状态后重试。', 'A quote is unavailable for this selection. Check availability and try again.'));
    });
  }

  async function pay(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quote || !consented) return;
    if (!intent.current && Date.parse(quote.expiresAt) <= Date.now()) {
      resetQuote();
      setError(t('报价已过期，请重新查看报价。', 'This quote has expired. Review a new quote.'));
      return;
    }
    // Repeat the identical purchase intent if the result of POST was lost.
    intent.current ??= { key: crypto.randomUUID(), email: email.trim(), quote };
    const purchase = intent.current;
    await run('pay', async () => {
      const created = await request<CreatedOrder>(api, '/orders', { body: {
        quoteToken: purchase.quote.quoteToken, email: purchase.email,
        termsVersion: purchase.quote.termsVersion, privacyVersion: purchase.quote.privacyVersion ?? purchase.quote.termsVersion, idempotencyKey: purchase.key, locale,
      } });
      if (!validOrderId(created.orderId) || !created.orderToken) throw new Error();
      const destination = paymentUrl(created.checkoutUrl, api, development);
      const next = { token: created.orderToken, checkoutUrl: destination, selection: {
        productId: purchase.quote.productId, variantId: purchase.quote.variantId, options: purchase.quote.options,
      } };
      saveSession(orderKey(created.orderId), next);
      saveSession(activeOrderKey, created.orderId);
      intent.current = undefined;
      setQuote(undefined);
      setEmail('');
      setOrderId(created.orderId);
      setAccess(next);
      reroute(created.orderId);
      if (created.status === 'pending' && destination) location.assign(destination);
    }, failure => {
      if (failure instanceof CheckoutError && failure.status === 429) {
        setError(t('请求过于频繁，请稍后重试同一笔购买。', 'Too many requests. Wait a moment and retry the same purchase.'));
      } else if (failure instanceof CheckoutError && ([400, 404, 410, 422].includes(failure.status) ||
        ['LEGAL_CHANGED', 'PRICE_CHANGED', 'QUOTE_EXPIRED', 'PRODUCT_UNAVAILABLE', 'OPTION_UNAVAILABLE'].includes(failure.code ?? ''))) {
        intent.current = undefined;
        resetQuote();
        void loadCatalog(undefined, purchase.quote);
        setError(t('请核对最新报价、邮箱和服务条款，再继续付款。', 'Check the current quote, email and terms, then continue to payment.'));
      } else {
        setError(t('暂时无法确认订单是否已创建。重试会继续同一笔购买。', 'We could not confirm whether the order was created. Retry to continue the same purchase.'));
      }
    });
  }

  const refundToken = order?.status === 'paid' && order.productId === 'proxy-pay' && order.delivery?.status === 'pending' && !order.refund
    ? access?.claimed ? access.checkoutToken : access?.token
    : undefined;

  async function cancel() {
    const token = order?.status === 'pending' ? access?.token : refundToken;
    if (!access || !token) return;
    await run('cancel', async () => {
      requestVersion.current++;
      try {
        setOrder(await request<Order>(api, orderRoute(orderId) + '/cancel', { body: {}, token }));
        setDelivery(undefined);
        setCancelAsked(false);
      } finally {
        setAccess({ ...access });
      }
    }, failure => {
      setCancelAsked(false);
      if (failure instanceof CheckoutError && failure.status === 409) {
        setError(t('无法取消此订单，请查看最新处理状态。', 'This order could not be cancelled. Check its current status.'));
      } else {
        setError(t('暂时无法确认取消，请稍后重试。', 'Cancellation could not be confirmed. Try again later.'));
      }
    });
  }

  async function claim(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    await run('claim', async () => {
      const result = await request<Order & { orderToken: string }>(api, orderRoute(orderId) + '/claim', { body: { claimToken } });
      if (result.orderId !== orderId || !result.orderToken || result.status !== 'paid') throw new Error();
      requestVersion.current++;
      setDelivery(undefined);
      setDeliveryRetryAt(0);
      const next = { token: result.orderToken, claimed: true, selection: access?.selection,
        ...(result.productId === 'proxy-pay' && access && { checkoutToken: access.claimed ? access.checkoutToken : access.token }),
      };
      saveSession(orderKey(orderId), next);
      saveSession(activeOrderKey, orderId);
      setAccess(next);
      setOrder(result);
      setClaimToken('');
    }, failure => {
      if (failure instanceof CheckoutError && failure.status === 429) {
        setError(t('领取请求过于频繁，请稍后再次确认。', 'Too many requests. Try confirming your claim again in a moment.'));
        return;
      }
      setClaimToken('');
      setError(t('这个领取链接已失效或已使用，请重新发送。', 'This claim link has expired or has already been used. Request a new link.'));
    });
  }

  async function requestClaim(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSent(false);
    await run('email', async () => {
      const route = orderId ? orderRoute(orderId) + '/claim/request' : '/claim/request';
      const result = await request<{ accepted: boolean }>(api, route, { body: { email: email.trim() } });
      if (!result.accepted) throw new Error();
      setEmail('');
      setSent(true);
    }, failure => {
      // The server answers every address the same way, so 404 means it has no order recovery yet.
      setError(failure instanceof CheckoutError && failure.status === 404
        ? t('暂时不能在线找回订单。用客户后台账户购买的服务，请登录客户后台查看。', 'Order recovery is unavailable right now. For services bought with an account, sign in to the client portal.')
        : failure instanceof CheckoutError && failure.status === 429
          ? t('请求过于频繁，请稍后重试。', 'Too many requests. Try again in a moment.')
          : t('暂时无法完成，请重试。', 'This could not be completed. Try again.'));
    });
  }

  async function openDelivery() {
    if (!access?.claimed || order?.status !== 'paid' || deliveryRetryAt > Date.now()) return;
    const version = requestVersion.current;
    await run('delivery', async () => {
      const result = await request<Delivery>(api, orderRoute(orderId) + '/delivery', { token: access.token });
      if (requestVersion.current !== version) return;
      if (result.status === 'ready' && result.kind === 'vpn') {
        const isolated = development && /^http:\/\/127\.0\.0\.1:\d+$/.test(api);
        if (!validVpnDelivery(result, order.productId, access.selection, isolated)) {
          setDelivery(undefined);
          setError(t('VPN 配置尚未完整，请稍后重新查看。', 'Your VPN configurations are still being prepared. Check again later.'));
          return;
        }
        if (Date.parse(result.validUntil) <= Date.now()) {
          setDelivery({ status: 'expired', kind: 'vpn', validUntil: result.validUntil });
          return;
        }
      }
      setDelivery(result);
    }, failure => {
      if (requestVersion.current !== version) return;
      setDelivery(undefined);
      if (failure instanceof CheckoutError && failure.status === 429) {
        setDeliveryRetryAt(Date.now() + Math.max(1000, failure.retryAfterMs ?? 60_000));
        setError(deliveryRateMessage);
      } else if (failure instanceof CheckoutError && [401, 403, 404].includes(failure.status)) {
        requestVersion.current++;
        saveSession(orderKey(orderId), undefined);
        setAccess(undefined);
        setOrder(undefined);
        setSent(false);
        setError(t('请使用下单邮箱重新领取查看权限。', 'Request a new claim link using the email you ordered with.'));
      } else {
        setError(t('暂时无法查看交付，请稍后重试。', 'Delivery is temporarily unavailable. Try again later.'));
      }
    });
  }

  function startAgain(restore: boolean) {
    requestVersion.current++;
    setDeliveryRetryAt(0);
    saveSession(activeOrderKey, undefined);
    history.replaceState(null, '', location.pathname);
    const selection = access?.selection ?? (order && { productId: order.productId, variantId: order.variantId, options: {} });
    setOrderId('');
    setOrder(undefined);
    setAccess(undefined);
    setClaimToken('');
    setDelivery(undefined);
    setStatusUnavailable(false);
    setSent(false);
    setCancelAsked(false);
    setEmail('');
    setProductId(restore && selection ? selection.productId : '');
    setVariantId('');
    setFields({});
    setCatalog(undefined);
    resetQuote();
    if (GUEST_CHECKOUT_OPEN) void loadCatalog(undefined, restore && selection ? selection : undefined);
  }

  function legalUrl(value: string | undefined, expectedPath: string) {
    const url = safeUrl(value, location.origin);
    const version = expectedPath === '/privacy/' ? catalog?.terms.privacyVersion ?? catalog?.terms.version : catalog?.terms.version;
    if (version !== LEGAL_VERSION || !url ||
      ![location.origin, siteConfig.url].includes(url.origin) ||
      url.pathname.replace(/^\/zh(?=\/)/, '') !== expectedPath) return;
    return localizedHref(expectedPath, locale);
  }
  const termsUrl = legalUrl(catalog?.terms.termsUrl, '/services/enterprise/terms/');
  const privacyUrl = legalUrl(catalog?.terms.privacyUrl, '/privacy/');
  const accountHref = accountPurchaseHref(locale, productId);
  const accountLabel = t('用客户后台账户购买', 'Buy with a client portal account');
  const servicesHref = localizedHref('/services/enterprise/', locale);
  const buyable = product?.availability === 'available' && product.variants.length > 0;
  const destination = access && paymentUrl(access.checkoutUrl, api, development);
  const serviceLink = safeUrl(product?.inquiryUrl, location.origin);
  const serviceHref = serviceLink && (serviceLink.origin === location.origin || serviceLink.origin === siteConfig.url
    ? localizedHref(serviceLink.pathname.replace(/^\/zh(?=\/)/, ''), locale) + serviceLink.search + serviceLink.hash
    : serviceLink.href);
  const included = (id: string) => id === 'basic-vpn' ? t(
    `同时包含${sharedVpnCountries.zh}四区`, `All four regions included: ${sharedVpnCountries.en}`,
  ) : id === 'light-vpn' ? t(`单区 · 每月 ${LIGHT_VPN_TRAFFIC_GB} GB`, `One region · ${LIGHT_VPN_TRAFFIC_GB} GB per month`)
    : id === 'team-vpn' ? t('按席位购买，每席一个月', 'One month per seat') : undefined;
  const findOrder = t('查找您的订单', 'Find your order');
  const recoveryForm = <>
    <p>{t('输入付款时使用的邮箱。如果有匹配的已付款订单，我们会把领取链接发到该邮箱。', 'Enter the email you used to pay. If it matches a paid order, we will send a claim link to that inbox.')}</p>
    {sent && <p role="status">{t('如果邮箱与已付款订单相符，领取链接将发送到该邮箱。', 'If the email matches a paid order, a claim link will be sent to it.')}</p>}
    <form onSubmit={requestClaim}>
      <label>{t('下单邮箱', 'Order email')}<input type="email" autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} /></label>
      <button className="btn-primary" disabled={!!job}>{sent ? t('重新发送', 'Send again') : t('发送领取链接', 'Send claim link')}</button>
    </form>
  </>;
  const orderTitle = claimToken ? t('领取服务', 'Claim your service') : order?.status === 'paid' ? t('付款已确认', 'Payment confirmed')
    : order?.status === 'cancelled' ? t('订单已取消', 'Order cancelled')
    : order?.status === 'expired' ? t('订单已过期', 'Order expired')
    : order?.status === 'pending' ? t('等待付款确认', 'Waiting for payment confirmation')
    : access ? t('正在查询订单', 'Checking your order') : findOrder;

  return (
    <div className="checkout">
      <header className="checkout__header">
        <a className="checkout__brand" href={localizedHref('/services/enterprise/', locale)}>
          <img src="/favicon.svg" alt="" width="36" height="36" /> Metatree AI Lab
        </a>
        <a className="checkout__lang" href={languageHref} hrefLang={zh ? 'en' : 'zh'} hidden={!!claimToken || !!intent.current}>
          {zh ? 'English' : '简体中文'}
        </a>
      </header>
      <main className="checkout__main">
        <h1>{orderId ? orderTitle : recovery ? findOrder : GUEST_CHECKOUT_OPEN ? t('安全结账', 'Secure checkout') : t('购买服务', 'Buy a service')}</h1>
        {!orderId && !recovery && !quote && GUEST_CHECKOUT_OPEN && <p>{t('选择服务并确认价格，使用邮箱领取已购买的服务。', 'Choose a service, confirm the price and use your email to claim your purchase.')}</p>}
        {error && <p className="checkout__notice" role="alert">{error}</p>}
        {statusUnavailable && access && <div className="checkout__notice" role="status">
          <p>{t('暂时无法查询订单，正在重新连接。', 'Order status is temporarily unavailable. Reconnecting…')}</p>
          <button className="btn-ghost" type="button" onClick={() => setAccess({ ...access })}>{t('立即重试', 'Retry now')}</button>
        </div>}
        {orderId ? (
          <section className="checkout__surface" aria-label={t('订单', 'Order')}>
            {order && <div className="checkout__total">
              <div><h2>{name(order.productId)}</h2><p>{t('订单编号', 'Order reference')} <span>{orderId}</span></p></div>
              <strong>{amount(order.amountMinor, order.currency, locale)}</strong>
            </div>}
            {order?.refund && <p role="status">{order.refund.status === 'succeeded'
              ? t('已原路退款', 'Refunded to your original payment method')
              : t('退款处理中', 'Refund pending')} · {amount(order.refund.amountMinor, order.refund.currency, locale)}</p>}
            {refundToken && (cancelAsked ? <div className="checkout__actions">
              <span>{t('取消还未开始办理的代付订单？', 'Cancel this subscription order if processing has not started?')}</span>
              <button className="btn-ghost" type="button" disabled={!!job} onClick={() => void cancel()}>{t('确认申请退款', 'Confirm refund request')}</button>
              <button className="btn-ghost" type="button" disabled={!!job} onClick={() => setCancelAsked(false)}>{t('保留订单', 'Keep order')}</button>
            </div> : <button className="btn-ghost checkout__back" type="button" disabled={!!job} onClick={() => setCancelAsked(true)}>{t('申请取消及退款', 'Request cancellation and refund')}</button>)}
            {claimToken ? (
              <form onSubmit={claim}>
                <p>{t('确认领取此邮件链接对应的已购服务。', 'Confirm to claim the purchase associated with this email link.')}</p>
                <button className="btn-primary" disabled={!!job}>{t('领取服务', 'Claim service')}</button>
              </form>
            ) : order?.status === 'pending' ? (
              <>
                <p role="status">{t('等待支付平台确认。您可以回到原付款页面继续。', 'We are waiting for the payment provider. You can return to the original payment page to continue.')}</p>
                {destination && !cancelAsked && <a className="btn-primary" href={destination} rel="noreferrer">{t('继续付款', 'Continue payment')}</a>}
                <div className="checkout__actions">
                  {cancelAsked ? <>
                    <span>{t('取消这笔未完成的订单？', 'Cancel this unpaid order?')}</span>
                    <button className="btn-ghost" type="button" disabled={!!job} onClick={() => void cancel()}>{t('确认取消', 'Confirm cancellation')}</button>
                    <button className="btn-ghost" type="button" disabled={!!job} onClick={() => setCancelAsked(false)}>{t('保留订单', 'Keep order')}</button>
                  </> : <button className="btn-ghost" type="button" onClick={() => setCancelAsked(true)}>{t('取消订单', 'Cancel order')}</button>}
                </div>
              </>
            ) : order?.status === 'expired' || order?.status === 'cancelled' ? (
              <button className="btn-primary" type="button" onClick={() => startAgain(true)}>{t('重新选购', 'Start a new purchase')}</button>
            ) : order?.status === 'paid' && access?.claimed ? (
              <>
                {delivery?.status === 'ready' && delivery.kind === 'vpn' ? (
                  <Lang.Provider value={locale}>
                    <GuestVpnDetails delivery={delivery} light={order.productId === 'light-vpn'} />
                  </Lang.Provider>
                ) : delivery?.status === 'expired' ? (
                  <p role="status">{t('这笔订单的 VPN 服务已到期。', 'The VPN service from this order has expired.')}</p>
                ) : delivery?.status === 'exhausted' ? (
                  <p role="status">{t('这笔订单的 VPN 流量已用完。', 'The VPN data allowance for this order has been used.')}</p>
                ) : delivery?.status === 'ready' && delivery.kind === 'proxy-pay' ? (
                  <p role="status">{t('订阅代付已完成。', 'Your subscription payment service is complete.')}</p>
                ) : (
                  <>
                    <p role="status">{order.delivery?.status === 'ready'
                      ? t('查看该订单对应的交付内容。', 'Open the delivery details for this order.')
                      : t('服务正在准备中。您可以稍后返回此页查看。', 'Your service is being prepared. You can return here to check again.')}</p>
                    <button className="btn-primary" type="button" disabled={!!job || !!deliveryRetryAt} onClick={() => void openDelivery()}>{t('查看交付', 'View delivery')}</button>
                  </>
                )}
                <button className="btn-ghost checkout__back" type="button" onClick={() => startAgain(false)}>{t('查看其他服务', 'Browse other services')}</button>
              </>
            ) : !access || order?.status === 'paid' ? (
              <>
                {recoveryForm}
                {!access && <button className="btn-ghost checkout__back" type="button" onClick={() => startAgain(false)}>{t('返回选购', 'Return to services')}</button>}
              </>
            ) : <p role="status">{t('正在向服务端查询订单状态…', 'Checking order status with the server…')}</p>}
          </section>
        ) : recovery ? (
          <section className="checkout__surface" aria-label={findOrder}>
            {recoveryForm}
            <a className="btn-ghost checkout__back" href={localizedHref(path, locale)}>{t('返回选购', 'Return to services')}</a>
          </section>
        ) : !GUEST_CHECKOUT_OPEN ? (
          <section className="checkout__surface" aria-label={t('购买方式', 'How to buy')}>
            {accountHref ? <>
              <h2>{name(productId)}</h2>
              <p>{t('请在客户后台购买这项服务。登录或注册后，按页面提示付款开通。', 'Buy this service in the client portal. Sign in or create an account, then follow the steps to pay and start it.')}</p>
              <a className="btn-primary" href={accountHref}>{accountLabel}</a>
            </> : <>
              <p>{t('请先在企业服务页选择需要的服务。', 'Choose the service you need on the business services page.')}</p>
              <a className="btn-primary" href={servicesHref}>{t('查看企业服务', 'View business services')}</a>
            </>}
          </section>
        ) : catalog ? (
          <section className="checkout__surface" aria-label={t('服务结账', 'Service checkout')}>
            {quote ? <>
              <div className="checkout__total">
                <div><h2>{name(quote.productId)}</h2>{variant && <p>{variantName(variant)}</p>}</div>
                <strong>{amount(quote.amountMinor, quote.currency, locale)}</strong>
              </div>
              {included(quote.productId) && <p>{included(quote.productId)}</p>}
              {Object.keys(quote.options).length > 0 && <dl className="checkout__details">
                {Object.entries(quote.options).map(([key, value]) => <div key={key}><dt>{optionLabel(key)}</dt><dd>{optionValue(key, String(value))}</dd></div>)}
              </dl>}
              <form onSubmit={pay}>
                <label>{t('交付邮箱', 'Delivery email')}
                  <input type="email" autoComplete="email" required maxLength={254} value={email} readOnly={!!intent.current} onChange={event => setEmail(event.target.value)} />
                </label>
                <p>{t('付款确认后，可用此邮箱领取服务。', 'Use this email to claim your service once payment is confirmed.')}</p>
                {termsUrl && privacyUrl ? <label className="checkout__consent">
                  <input type="checkbox" required checked={consented} disabled={!!intent.current} onChange={event => setConsented(event.target.checked)} />
                  <span>{t('我同意', 'I agree to the ')}<a href={termsUrl} target="_blank" rel="noreferrer">{t('服务条款', 'terms of service')}</a>
                    {t('，并已阅读', ' and have read the ')}<a href={privacyUrl} target="_blank" rel="noreferrer">{t('隐私政策', 'privacy policy')}</a>{t('。', '.')}</span>
                </label> : <p role="status">{t('服务条款暂不可用。请稍后重试。', 'The service terms are temporarily unavailable. Please try again later.')}</p>}
                <button className="btn-primary" disabled={!!job || !consented || !termsUrl || !privacyUrl}>
                  {job === 'pay' ? t('正在打开付款页面…', 'Opening payment…') : intent.current ? t('重试打开付款页面', 'Retry opening payment') : t('前往 Stripe 付款', 'Continue to Stripe')}
                </button>
              </form>
              {!intent.current && <button className="btn-ghost checkout__back" type="button" onClick={resetQuote}>{t('修改服务规格', 'Edit your selection')}</button>}
            </> : <>
              <form onSubmit={getQuote}>
                <label>{t('服务', 'Service')}
                  <select required value={productId} disabled={!!job} onChange={event => chooseProduct(event.target.value)}>
                    <option value="">{t('请选择服务', 'Choose a service')}</option>
                    {catalog.products.map(item => <option key={item.id} value={item.id}>{name(item.id)}</option>)}
                  </select>
                </label>
                {buyable && <>
                  {included(product.id) && <p>{included(product.id)}</p>}
                  <label>{t('套餐与币种', 'Package and currency')}
                    <select required value={variantId} disabled={!!job} onChange={event => chooseVariant(event.target.value)}>
                      <option value="">{t('请选择套餐', 'Choose a package')}</option>
                      {product.variants.map(item => <option key={item.id} value={item.id}>{variantName(item)} · {amount(item.amountMinor, item.currency, locale)}</option>)}
                    </select>
                  </label>
                  {inputOptions(variant, fields.plan).map(([key, choices]) => (
                    <label key={key}>{optionLabel(key)}
                      {Array.isArray(choices) ? (
                        <select required value={fields[key] ?? ''} disabled={!!job} onChange={event => chooseOption(key, event.target.value)}>
                          <option value="">{t('请选择', 'Choose an option')}</option>
                          {choices.map(value => <option key={value} value={value}>{optionValue(key, String(value))}</option>)}
                        </select>
                      ) : <input type="number" required min={choices.min} max={choices.max} step={1} value={fields[key] ?? ''} disabled={!!job} onChange={event => chooseOption(key, event.target.value)} />}
                    </label>
                  ))}
                  <button className="btn-primary" disabled={!!job}>{job === 'quote' ? t('正在查询报价…', 'Checking price…') : t('查看报价', 'Review price')}</button>
                </>}
              </form>
              {product && !buyable && <div className="checkout__not-buyable">
                <p>{product.availability === 'inquiry' || product.availability === 'booking'
                  ? t('这项服务需要先确认需求与可用性。', 'This service requires a review of your needs and availability.')
                  : t('这项服务当前未开放在线购买。', 'This service is currently unavailable to buy online.')}</p>
                {product.variants.length > 0 && <details>
                  <summary>{t('查看套餐与价格', 'View packages and pricing')}</summary>
                  {included(product.id) && <p>{included(product.id)}</p>}
                  <ul>{product.variants.map(item => <li key={item.id}>{variantName(item)} · {amount(item.amountMinor, item.currency, locale)}</li>)}</ul>
                </details>}
                {accountHref && <a className="btn-ghost" href={accountHref}>{accountLabel}</a>}
                {serviceHref && !accountHref && <a className="btn-ghost" href={serviceHref} rel="noreferrer">
                  {product.availability === 'booking' ? t('查看预约方式', 'View booking options') : t('查看服务详情', 'View service details')}
                </a>}
              </div>}
              {!product && !catalog.products.length && <p>{t('目前没有开放在线选购的服务。', 'There are currently no services available to order.')}</p>}
            </>}
          </section>
        ) : (
          <section className="checkout__surface" aria-busy={!catalogFailed}>
            {catalogFailed ? <>
              <p role="alert">{t('暂时无法加载服务目录。', 'The service catalogue is temporarily unavailable.')}</p>
              <button className="btn-primary" type="button" onClick={() => void loadCatalog(handoff.current)}>{t('重新加载', 'Reload services')}</button>
              <a className="btn-ghost checkout__back" href={accountHref ?? servicesHref}>{accountHref ? accountLabel : t('查看企业服务', 'View business services')}</a>
            </> : <p role="status">{started ? t('正在加载服务目录…', 'Loading services…') : t('正在加载结账页面…', 'Loading checkout…')}</p>}
          </section>
        )}
        {!orderId && !recovery && !intent.current && GUEST_CHECKOUT_OPEN && <>
          {catalog && buyable && accountHref && <a className="checkout__recover" href={accountHref}>{accountLabel}</a>}
          <a className="checkout__recover" href={recoverHref}>{t('找回已购买的订单', 'Find a purchase')}</a>
        </>}
      </main>
    </div>
  );
}
