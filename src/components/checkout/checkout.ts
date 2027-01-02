import { LIGHT_VPN_TRAFFIC_GB, sharedVpnRegions } from '../../data/enterprise';

export type Currency = 'AUD' | 'USD' | 'CNY';
type OptionValue = string | number;
type Option = OptionValue[] | { min: number; max: number };
type Text = string | { en: string; zh: string };

export type Variant = {
  id: string;
  name: Text;
  amountMinor: number;
  currency: Currency;
  options?: Record<string, Option>;
  plans?: { id: string; name: Text; countries: string[] }[];
};
export type Product = {
  id: string;
  name: Text;
  availability: 'available' | 'unavailable' | 'inquiry' | 'booking';
  variants: Variant[];
  inquiryUrl?: string;
};
export type Terms = { version: string; privacyVersion?: string; termsUrl: string; privacyUrl: string };
export type Catalog = { products: Product[]; terms: Terms };
export type Selection = { productId: string; variantId: string; options: Record<string, OptionValue> };
export type Quote = Selection & { amountMinor: number; currency: Currency; termsVersion: string; privacyVersion?: string; expiresAt: string; quoteToken: string };
export type Order = {
  orderId: string;
  status: 'pending' | 'paid' | 'cancelled' | 'expired';
  productId: string;
  variantId: string;
  amountMinor: number;
  currency: Currency;
  expiresAt: string;
  delivery: { status: 'pending' | 'ready' } | null;
  refund?: { status: 'pending' | 'succeeded'; amountMinor: number; currency: Currency } | null;
};
export type OrderAccess = { token: string; checkoutUrl?: string; claimed?: boolean; checkoutToken?: string; selection?: Selection };
export type CreatedOrder = Pick<Order, 'orderId' | 'status' | 'expiresAt'> & { orderToken: string; checkoutUrl: string };
export type GuestVpnRegion = (typeof sharedVpnRegions)[number];
export type VpnNode = { region: GuestVpnRegion; vlessUrl: string };
export type VpnDelivery = {
  status: 'ready';
  kind: 'vpn';
  nodes: VpnNode[];
  seats?: { seat: number; nodes: VpnNode[] }[];
  regions: GuestVpnRegion[];
  trafficLimitBytes: number | null;
  validUntil: string;
};
export type Delivery =
  | { status: 'pending' }
  | { status: 'expired' | 'exhausted'; kind: 'vpn'; validUntil: string }
  | VpnDelivery
  | { status: 'ready'; kind: 'proxy-pay' };

export { guestCheckoutPath as path } from '../../data/guest-purchase';
const publicOptions = ['region', 'quantity', 'plan', 'country', 'provider', 'term', 'model', 'hours'];
const selectionKeys = ['productId', 'variantId', 'currency', ...publicOptions];
const loopback = (url: URL) => url.protocol === 'http:' && url.hostname === '127.0.0.1';
export function safeUrl(value: string | undefined, origin: string) {
  if (!value) return;
  try {
    const url = new URL(value, origin);
    if (url.username || url.password) return;
    if (url.protocol === 'https:' || (loopback(url) && url.origin === origin)) return url;
  } catch { /* An invalid destination cannot be opened. */ }
}

export function paymentUrl(value: string | undefined, api: string, development: boolean) {
  if (!value || !/^https?:\/\//i.test(value)) return;
  const url = safeUrl(value, api);
  if (url?.origin === 'https://checkout.stripe.com' && !development) return url.href;
  if (url && development && loopback(url) && url.origin === api) return url.href;
}

function usableVpnHost(hostname: string, allowPrivateAddress = false) {
  if (!hostname || /[\s/@?#]/.test(hostname)) return false;
  let host: string;
  try { host = new URL('https://' + hostname).hostname.toLowerCase().replace(/\.$/, ''); }
  catch { return false; }
  if (host.startsWith('[')) return /^\[[23][\da-f]{3}:/i.test(host);
  if (/^\d+(?:\.\d+){3}$/.test(host)) {
    const [a, b] = host.split('.').map(Number);
    const privateAddress = a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
    return a > 0 && a < 224 && !(a === 100 && b >= 64 && b <= 127) &&
      !(a === 169 && b === 254) && (allowPrivateAddress || !privateAddress);
  }
  return host.includes('.') && !/(?:^|\.)(?:local|localhost|internal|lan|corp)$|\.home\.arpa$/.test(host);
}

function directRealityLink(value: unknown, allowPrivateAddress: boolean) {
  if (typeof value !== 'string' || !value.startsWith('vless://')) return false;
  const connection = value.split('#', 1)[0];
  if (/\s/.test(connection)) return false;
  try {
    const url = new URL(connection);
    return url.protocol === 'vless:' && !!url.port && !url.password &&
      /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(url.username) &&
      url.searchParams.get('security') === 'reality' &&
      /^[A-Za-z0-9_-]{43}$/.test(url.searchParams.get('pbk') ?? '') &&
      usableVpnHost(url.hostname, allowPrivateAddress) && usableVpnHost(url.searchParams.get('sni') ?? '');
  } catch { return false; }
}

function completeNodes(nodes: VpnNode[] | undefined, regions: readonly GuestVpnRegion[], allowPrivateAddresses: boolean) {
  return Array.isArray(nodes) && nodes.length === regions.length &&
    regions.every(region => nodes.filter(node => node?.region === region && directRealityLink(node.vlessUrl, allowPrivateAddresses)).length === 1);
}

export function validVpnDelivery(delivery: VpnDelivery, productId: string, selection: Selection | undefined, allowPrivateAddresses: boolean) {
  const { regions, nodes, seats, validUntil, trafficLimitBytes } = delivery;
  if (!Number.isFinite(Date.parse(validUntil)) || !Array.isArray(regions)) return false;
  if (productId === 'light-vpn') {
    const picked = selection?.options.region;
    return trafficLimitBytes === LIGHT_VPN_TRAFFIC_GB * 1_000_000_000 && regions.length === 1 && sharedVpnRegions.includes(regions[0]) &&
      (!picked || picked === regions[0]) && completeNodes(nodes, regions, allowPrivateAddresses) && seats === undefined;
  }
  if (trafficLimitBytes !== null || regions.length !== sharedVpnRegions.length ||
      !sharedVpnRegions.every(region => regions.includes(region)) || !completeNodes(nodes, sharedVpnRegions, allowPrivateAddresses)) return false;
  if (productId === 'basic-vpn') return seats === undefined;
  if (productId !== 'team-vpn' || !Array.isArray(seats) || seats.length === 0) return false;
  const quantity = selection?.options.quantity;
  if (quantity !== undefined && seats.length !== Number(quantity)) return false;
  const seatNumbers = new Set(seats.map(seat => seat?.seat));
  if (seatNumbers.size !== seats.length || !seats.every(seat => Number.isInteger(seat?.seat) && seat.seat > 0 &&
      completeNodes(seat.nodes, sharedVpnRegions, allowPrivateAddresses))) return false;
  return sharedVpnRegions.every(region => {
    const usernames = seats.flatMap(seat => seat.nodes.filter(node => node.region === region).map(node => new URL(node.vlessUrl).username));
    return new Set(usernames).size === seats.length;
  });
}

export class CheckoutError extends Error {
  constructor(readonly status: number, readonly code?: string, readonly retryAfterMs?: number) {
    super('Checkout request failed');
  }
}

export async function request<T>(api: string, route: string, options: { body?: object; token?: string } = {}): Promise<T> {
  if (!api) throw new CheckoutError(503);
  const response = await fetch(api + '/business/guest-checkout' + route, {
    method: options.body ? 'POST' : 'GET',
    headers: {
      ...(options.body && { 'Content-Type': 'application/json' }),
      ...(options.token && { 'X-Guest-Order-Token': options.token }),
    },
    body: options.body && JSON.stringify(options.body),
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const problem = await response.json().catch(() => undefined);
    const code = typeof problem?.code === 'string' ? problem.code : undefined;
    const retryAfter = response.headers.get('Retry-After');
    const retryAfterMs = retryAfter && /^\d{1,6}$/.test(retryAfter) ? Number(retryAfter) * 1000 : undefined;
    throw new CheckoutError(response.status, code, retryAfterMs);
  }
  return response.json();
}

export const localeText = (value: Text, locale: 'en' | 'zh') => typeof value === 'string' ? value : value[locale];
export const amount = (minor: number, currency: Currency, locale: 'en' | 'zh') =>
  new Intl.NumberFormat(locale === 'zh' ? 'zh-CN' : 'en-AU', { style: 'currency', currency, currencyDisplay: 'code' }).format(minor / 100);

export function inputOptions(variant?: Variant, plan?: string) {
  return Object.entries(variant?.options ?? {}).map(([key, values]): [string, Option] => {
    if (key === 'country' && plan && variant?.plans) {
      const supported = variant.plans.find(item => item.id === plan)?.countries ?? [];
      return [key, Array.isArray(values) ? values.filter(value => supported.includes(String(value))) : []];
    }
    return [key, values];
  });
}

export function buildSelection(product: Product | undefined, variant: Variant | undefined, fields: Record<string, string>): Selection | undefined {
  if (product?.availability !== 'available' || !variant || !product.variants.includes(variant)) return;
  const options: Selection['options'] = {};
  for (const [key, choices] of inputOptions(variant, fields.plan)) {
    const input = fields[key];
    if (Array.isArray(choices)) {
      const match = choices.find(value => String(value) === input);
      if (match === undefined) return;
      options[key] = match;
    } else {
      const count = Number(input);
      if (!/^\d+$/.test(input) || !Number.isSafeInteger(count) || count < choices.min || count > choices.max) return;
      options[key] = count;
    }
  }
  return { productId: product.id, variantId: variant.id, options };
}

export function selectFromUrl(catalog: Catalog, params: URLSearchParams) {
  const seen = selectionKeys.filter(key => params.has(key));
  if (!seen.length) return { product: undefined, variant: undefined, fields: {}, invalid: false };
  const product = catalog.products.find(item => item.id === params.get('productId'));
  const requestedVariant = params.get('variantId');
  const productOnly = seen.length === 1 && seen[0] === 'productId';
  const variant = productOnly && product?.variants.length === 1
    ? product.variants[0]
    : product?.variants.find(item => item.id === requestedVariant);
  const supplied = Object.fromEntries(publicOptions.filter(key => params.has(key)).map(key => [key, params.get(key)!]));
  const fields: Record<string, string> = {};
  let invalid = seen.some(key => params.getAll(key).length !== 1) || !product;
  if (product?.availability === 'available') {
    invalid ||= (!productOnly && !variant) || (params.has('currency') && params.get('currency') !== variant?.currency);
    for (const [key, value] of Object.entries(supplied)) {
      const choices = inputOptions(variant, supplied.plan).find(([name]) => name === key)?.[1];
      const accepted = Array.isArray(choices) ? choices.some(choice => String(choice) === value)
        : choices && /^\d+$/.test(value) && Number(value) >= choices.min && Number(value) <= choices.max;
      if (accepted) fields[key] = value;
      else if (!(key === 'quantity' && !choices && value === '1')) invalid = true;
    }
  } else if (product && (params.has('variantId') || Object.keys(supplied).length)) {
    invalid = true;
  }
  return { product, variant: invalid ? undefined : variant, fields, invalid };
}

export function quoteMatches(quote: Quote, selected: Selection, variant: Variant, terms: Terms) {
  return quote.productId === selected.productId && quote.variantId === selected.variantId &&
    quote.currency === variant.currency && Number.isSafeInteger(quote.amountMinor) && quote.amountMinor > 0 &&
    quote.termsVersion === terms.version && (quote.privacyVersion ?? quote.termsVersion) === (terms.privacyVersion ?? terms.version) && Date.parse(quote.expiresAt) > Date.now() &&
    Object.keys(quote.options ?? {}).length === Object.keys(selected.options).length &&
    Object.entries(selected.options).every(([key, value]) => quote.options?.[key] === value);
}

export function orderRoute(orderId: string) { return '/orders/' + encodeURIComponent(orderId); }
export const orderKey = (id: string) => 'metatree.checkout.order.' + id;
export const activeOrderKey = 'metatree.checkout.active';
export const validOrderId = (value: string | null): value is string => !!value && /^[\w-]{1,100}$/.test(value);

export function readSession<T>(key: string): T | undefined {
  try {
    const value = sessionStorage.getItem(key);
    return value ? JSON.parse(value) : undefined;
  } catch { /* A blocked browser store still allows receipt recovery by email. */ }
}

export function saveSession(key: string, value: unknown) {
  try {
    if (value === undefined) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch { /* A blocked browser store still allows receipt recovery by email. */ }
}
