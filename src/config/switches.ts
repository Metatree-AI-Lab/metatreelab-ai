/**
 * Where customers buy and manage the VPN and cloud Macs themselves.
 * Empty: they can only apply, and every page, button and walkthrough says so.
 * To open self-service, enter the path of its page, such as '/services/enterprise/account/'.
 */
export const SELF_SERVICE_PATH: string = '';
/**
 * Whether the site sells shared VPN and subscription payment to guests, without an account.
 * false: every purchase button, old link and description keeps leading to the client portal, and the checkout
 * page only opens orders that already exist. Set it to true once the production API answers
 * GET /business/guest-checkout/catalog with the products on sale.
 */
export const GUEST_CHECKOUT_OPEN: boolean = false;
