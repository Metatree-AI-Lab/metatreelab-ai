import assert from 'node:assert/strict';
import test from 'node:test';
import { GUEST_CHECKOUT_OPEN } from '../config/switches.ts';
import { startLink } from './apply.ts';
import { accountPurchaseHref, guestProductFromPortal, purchaseHref } from './guest-purchase.ts';

const portal = '/services/enterprise/portal/';
const checkout = '/services/enterprise/checkout/';
const from = (search: string) => guestProductFromPortal(new URLSearchParams(search));

test('purchase buttons follow the guest checkout switch in both languages', () => {
  for (const [locale, prefix] of [['en', ''], ['zh', '/zh']] as const) {
    for (const plan of ['light-vpn', 'basic-vpn', 'team-vpn'] as const)
      assert.equal(startLink(locale, plan).href, prefix + (GUEST_CHECKOUT_OPEN ? `${checkout}?productId=${plan}` : `${portal}?view=register&plan=${plan}`));
    assert.equal(purchaseHref(locale, 'proxy-pay'), prefix + (GUEST_CHECKOUT_OPEN ? `${checkout}?productId=proxy-pay` : `${portal}?view=proxy-pay`));
  }
});

test('old portal links only move to the guest checkout while it is open', () => {
  assert.equal(from('view=register&plan=light-vpn'), GUEST_CHECKOUT_OPEN ? 'light-vpn' : undefined);
  assert.equal(from('view=proxy-pay'), GUEST_CHECKOUT_OPEN ? 'proxy-pay' : undefined);
  for (const search of ['', 'view=register', 'view=vpn&plan=basic-vpn', 'view=login&for=proxy-pay', 'view=accept-invite&token=x', 'view=register&plan=light-vpn&account=company'])
    assert.equal(from(search), undefined, search);
});

test('the account link on the checkout page never leads back to the checkout', () => {
  for (const id of ['light-vpn', 'basic-vpn', 'team-vpn', 'proxy-pay', 'ai-membership']) {
    const href = accountPurchaseHref('zh', id)!;
    assert.ok(href.startsWith('/zh' + portal));
    assert.equal(from(href.split('?')[1]), undefined, id);
  }
  assert.equal(accountPurchaseHref('en', 'dedicated-vpn'), undefined);
});
