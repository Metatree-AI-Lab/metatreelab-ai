import type { Locale } from '../../config/site';
import { localizedHref } from '../../config/site.ts';
import { enterpriseServices, macRegions } from '../../data/enterprise.ts';
import type { PlanId } from './api';

export type T = (zh: string, en: string) => string;
export const translate = (lang: Locale): T => (zh, en) => (lang === 'zh' ? zh : en);

/** The name of something the server sent, or `other` for what is not known here. */
export const nameOf = (names: Record<string, string>, id: string, other: string) => (Object.hasOwn(names, id) ? names[id] : other);

const tag = (lang: Locale) => (lang === 'zh' ? 'zh-CN' : 'en-AU');
export function money(cents: number) {
  const value = (Math.abs(cents) / 100).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (cents < 0 ? '−' : '') + 'A$' + value;
}
/** For prices we publish, which are whole dollars. Amounts that are paid keep their cents. */
export const listPrice = (cents: number) => money(cents).replace(/\.00$/, '');
export const signed = (cents: number) => (cents > 0 ? '+' : '') + money(cents);
export const dateTime = (iso: string, lang: Locale) =>
  new Date(iso).toLocaleString(tag(lang), { dateStyle: 'medium', timeStyle: 'short' });
export const day = (iso: string, lang: Locale) => new Date(iso).toLocaleDateString(tag(lang), { dateStyle: 'medium' });
export function monthName(month: string, lang: Locale) {
  const [year, number] = month.split('-').map(Number);
  return new Date(year, number - 1, 1).toLocaleDateString(tag(lang), { year: 'numeric', month: 'long' });
}
export const duration = (from: string, to: string | number, lang: Locale) =>
  length((new Date(to).getTime() - new Date(from).getTime()) / 60_000, lang);
export function length(value: number, lang: Locale) {
  const minutes = Math.max(0, Math.floor(value));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours && rest) return lang === 'zh' ? `${rest} 分` : `${rest} min`;
  if (lang === 'zh') return `${hours} 小时` + (rest ? ` ${rest} 分` : '');
  return `${hours} h` + (rest ? ` ${rest} min` : '');
}

/** What a company can open, and every plan there is. */
export const planIds: PlanId[] = ['team-vpn', 'dedicated-vpn'];
/** For a personal account, which has one of them at a time. */
export const personalIds: PlanId[] = ['light-vpn', 'basic-vpn'];
export const isPersonal = (id?: string) => personalIds.some(one => one === id);
export const allPlans: PlanId[] = [...personalIds, ...planIds];
export const planName = (id: PlanId, lang: Locale, personal = true) => id === 'light-vpn' && !personal
  ? translate(lang)('VPN 轻量版', 'VPN Light')
  : enterpriseServices.find(service => service.id === id)![lang];
export const regionName = (region = '', lang: Locale) => macRegions[region as keyof typeof macRegions]?.[lang] ?? region;
const vpnRegions: Record<string, { zh: string; en: string }> = {
  australia: { zh: '澳洲', en: 'Australia' }, singapore: { zh: '新加坡', en: 'Singapore' }, japan: { zh: '日本', en: 'Japan' }, korea: { zh: '韩国', en: 'South Korea' },
};
export const vpnRegion = (id: string, lang: Locale) => vpnRegions[id]?.[lang] ?? id;
const vpnCities: Record<string, { zh: string; en: string }> = { australia: { zh: '悉尼', en: 'Sydney' }, japan: { zh: '东京', en: 'Tokyo' }, korea: { zh: '首尔', en: 'Seoul' } };
/** Nothing for Singapore, which is its own city. */
export const vpnCity = (country: string, lang: Locale) => vpnCities[country]?.[lang];
export const contactHref = (lang: Locale, offering?: PlanId | 'remote-mac' | 'ai-membership') =>
  localizedHref('/contact/', lang) + '?service=enterprise-services' + (offering ? '&offering=' + offering : '') + '#contact-form';

/** For a service that cannot be bought here yet: customers apply and we open it. */
export const applyText = (t: T) => t('提交申请，我们联系你确认并开通。', 'Send us a request. We will confirm the details with you and set it up.');

/** Why a Mac was shut down. Nothing for the customer's own shutdown. */
export function stopText(reason: string | undefined, t: T) {
  if (!reason || reason === 'user') return '';
  const reasons: Record<string, string> = {
    hours: t('小时数用完，已自动关机', 'Shut down because the hours ran out'),
    held: t('暂停到期，已自动关机', 'Shut down because the pause ended'),
    fault: t('机器故障，已退回当前 24 小时内扣的小时数', 'Machine fault. The hours taken in the current 24 hours were returned'),
    staff: t('由我们的工作人员关机', 'Shut down by our staff'),
    suspended: t('企业账号已暂停，机器已关机', 'Shut down because the business account was suspended'),
  };
  return nameOf(reasons, reason, t('因其他原因关机', 'Shut down for another reason'));
}

export function stateName(state: string, t: T) {
  const names: Record<string, string> = {
    active: t('正常运行', 'Active'), deploying: t('正在开通', 'Being set up'), suspended: t('已暂停', 'Suspended'),
    inactive: t('已停用', 'Inactive'), 
    invited: t('待接受', 'Invited'), assigned: t('已分配', 'Assigned'), none: t('没有席位', 'No seat'),
    paused: t('已暂停', 'Paused'), pausing: t('正在暂停', 'Pausing'), resuming: t('正在恢复', 'Resuming'), scheduled: t('已预约', 'Scheduled'), starting: t('正在开机', 'Starting'), running: t('运行中', 'Running'), stopping: t('正在关闭', 'Shutting down'),
    stopped: t('已关闭', 'Shut down'), aborting: t('没有开起来，正在核对时长', 'Did not start, checking the hours'),
    failed: t('开机失败，时长已退回', 'Could not start, hours returned'),
  };
  return nameOf(names, state, t('暂无', 'Not available'));
}
