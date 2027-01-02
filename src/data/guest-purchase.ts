import { localizedHref, type Locale } from '../config/site.ts';
import { GUEST_CHECKOUT_OPEN } from '../config/switches.ts';

export const guestCheckoutPath = '/services/enterprise/checkout/';

/** The first value once guests can buy without an account, the second while purchases go through the client portal. */
export const whenGuestCheckout = <T>(open: T, portal: T): T => (GUEST_CHECKOUT_OPEN ? open : portal);

export const isGuestVpn = (productId?: string) =>
  productId === 'light-vpn' || productId === 'basic-vpn' || productId === 'team-vpn';

export function guestPurchaseHref(locale: Locale, productId: string) {
  return localizedHref(guestCheckoutPath, locale) + '?' + new URLSearchParams({ productId });
}

/** Buying the same service from an account balance. */
export function portalPurchaseHref(locale: Locale, productId: string) {
  return localizedHref('/services/enterprise/portal/', locale) + (isGuestVpn(productId) ? `?view=register&plan=${productId}` : `?view=${productId}`);
}

/** The way back from the checkout page. It stays in the portal instead of returning to the checkout. */
export const accountPurchaseHref = (locale: Locale, productId: string) =>
  isGuestVpn(productId) || productId === 'proxy-pay' ? portalPurchaseHref(locale, productId) + '&account=own'
    : productId === 'ai-membership' ? localizedHref('/services/enterprise/portal/', locale) + '?view=ai-seats' : undefined;

/** Where a purchase button leads. */
export const purchaseHref = (locale: Locale, productId: string) =>
  whenGuestCheckout(guestPurchaseHref, portalPurchaseHref)(locale, productId);

/** The guest product an old portal purchase link asks for. `account` marks someone who chose to buy with an account. */
export function guestProductFromPortal(query: URLSearchParams) {
  if (!GUEST_CHECKOUT_OPEN || query.has('token') || query.has('account')) return;
  const view = query.get('view'), plan = query.get('plan') ?? undefined;
  if (view === 'register' && isGuestVpn(plan)) return plan;
  if (view === 'proxy-pay') return view;
}

export function guestOrderRecoveryHref(locale: Locale) {
  return localizedHref(guestCheckoutPath, locale) + '?recover=1';
}
