import { localizedHref, type Locale } from '../config/site.ts';
import { SELF_SERVICE_PATH } from '../config/switches.ts';
import { australianMac, type aiMembership, type enterpriseServices } from './enterprise.ts';

export type Offering = (typeof enterpriseServices)[number]['id'] | typeof aiMembership.id;
export const selfService = SELF_SERVICE_PATH !== '';
/** The first value once customers can serve themselves, the second while they can only apply. */
export const whenOpen = <T>(open: T, apply: T): T => (selfService ? open : apply);

export const applyLabel = { zh: '提交申请', en: 'Apply' };
export const applyNote = { zh: '提交后我们联系你确认并开通。', en: 'After you apply, we contact you to confirm the details and set it up.' };

/** The button that starts a service, where it leads, and what happens after it. */
export function startLink(lang: Locale, offering?: Offering, model?: string, hours?: number) {
  // Bought in the portal by the customer, whatever SELF_SERVICE_PATH says.
  if (offering === 'ai-membership') return { href: `${localizedHref('/services/enterprise/portal/', lang)}?view=register`, label: lang === 'zh' ? '注册开通' : 'Sign up', note: lang === 'zh' ? '注册后充值，在后台自己开通。' : 'Top up after you sign up, then start it yourself in the portal.' };
  const query = new URLSearchParams({ service: 'enterprise-services' });
  if (offering) query.set('offering', offering);
  if (model) query.set('model', model);
  if (hours) query.set('hours', String(hours));
  // Personal accounts and the monthly Mac are always set up by us.
  const open = selfService && offering !== undefined && offering !== 'basic-vpn' && model !== australianMac.id;
  if (!open) return { href: `${localizedHref('/contact/', lang)}?${query}#contact-form`, label: applyLabel[lang], note: applyNote[lang] };
  const buy = offering === 'remote-mac';
  return { href: `${localizedHref(SELF_SERVICE_PATH, lang)}?${query}`, label: lang === 'zh' ? (buy ? '购买小时数' : '开通') : buy ? 'Buy hours' : 'Get started', note: '' };
}
