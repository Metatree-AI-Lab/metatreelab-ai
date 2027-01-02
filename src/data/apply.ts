import { localizedHref, type Locale } from '../config/site.ts';
import { isGuestVpn, purchaseHref, whenGuestCheckout } from './guest-purchase.ts';
import { SELF_SERVICE_PATH } from '../config/switches.ts';
import { australianMac, type aiMembership, type aiSetup, type enterpriseServices } from './enterprise.ts';

export type Offering = (typeof enterpriseServices)[number]['id'] | typeof aiMembership.id | typeof aiSetup.id;
export const selfService = SELF_SERVICE_PATH !== '';
/** The first value once customers can serve themselves, the second while they can only apply. */
export const whenOpen = <T>(open: T, apply: T): T => (selfService ? open : apply);

/** Customers buy these themselves, whatever SELF_SERVICE_PATH says. */
export const sharedVpn = isGuestVpn;

export const sharedNote = whenGuestCheckout(
  { zh: '选好套餐，在线付款后通过下单邮箱领取配置。', en: 'Choose a plan, pay online and claim your configurations by email.' },
  { zh: '注册、充值，点“开通”马上就能用，不用等人处理。', en: 'Sign up, top up and open it yourself. It works right away.' },
);

export const applyLabel = { zh: '提交申请', en: 'Apply' };
export const applyNote = { zh: '提交后我们联系你确认并开通。', en: 'After you apply, we contact you to confirm the details and set it up.' };

/** The button that starts a service, where it leads, and what happens after it. */
export function startLink(lang: Locale, offering?: Offering, model?: string, hours?: number) {
  // Bought in the portal by the customer, whatever SELF_SERVICE_PATH says.
  if (offering === 'ai-membership') return { href: `${localizedHref('/services/enterprise/portal/', lang)}?view=register`, label: lang === 'zh' ? '注册开通' : 'Sign up', note: lang === 'zh' ? '注册后充值，在后台自己开通。' : 'Top up after you sign up, then start it yourself in the portal.' };
  // Arranged with a person: the button leads to the WeChat code on the page itself.
  if (offering === 'ai-setup') return { href: `${localizedHref('/services/enterprise/ai-setup/', lang)}#wechat`, label: lang === 'zh' ? '扫码联系客服' : 'Contact us on WeChat', note: '' };
  if (offering && sharedVpn(offering)) return { href: purchaseHref(lang, offering), label: lang === 'zh' ? whenGuestCheckout('直接购买', '直接开通') : whenGuestCheckout('Buy online', 'Get started'), note: sharedNote[lang] };
  const query = new URLSearchParams({ service: 'enterprise-services' });
  if (offering) query.set('offering', offering);
  if (model) query.set('model', model);
  if (hours) query.set('hours', String(hours));
  if (offering === 'dedicated-vpn') return { href: `${localizedHref('/contact/', lang)}?${query}#contact-form`, label: lang === 'zh' ? '先联系客服' : 'Contact us first', note: lang === 'zh' ? '独立服务器由客服确认地区后为你开通。' : 'We confirm the location with you, then set up your server.' };
  // The monthly Mac is always set up by us.
  const open = selfService && offering !== undefined && model !== australianMac.id;
  if (!open) return { href: `${localizedHref('/contact/', lang)}?${query}#contact-form`, label: applyLabel[lang], note: applyNote[lang] };
  const buy = offering === 'remote-mac';
  return { href: `${localizedHref(SELF_SERVICE_PATH, lang)}?${query}`, label: lang === 'zh' ? (buy ? '购买小时数' : '开通') : buy ? 'Buy hours' : 'Get started', note: '' };
}
