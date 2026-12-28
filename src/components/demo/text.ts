import type { Locale } from '../../config/site';
import { enterpriseServices, macRegions } from '../../data/enterprise.ts';
import type { MacRun, PlanId } from './types';

export type T = (zh: string, en: string) => string;
export const translate = (lang: Locale): T => (zh, en) => (lang === 'zh' ? zh : en);

const tag = (lang: Locale) => (lang === 'zh' ? 'zh-CN' : 'en-AU');
export const money = (cents: number) => 'A$' + (cents / 100).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const dateTime = (iso: string, lang: Locale) => new Date(iso).toLocaleString(tag(lang), { dateStyle: 'medium', timeStyle: 'short' });
export function length(value: number, lang: Locale) {
  const minutes = Math.max(0, Math.floor(value));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours && rest) return lang === 'zh' ? `${rest} 分` : `${rest} min`;
  if (lang === 'zh') return `${hours} 小时` + (rest ? ` ${rest} 分` : '');
  return `${hours} h` + (rest ? ` ${rest} min` : '');
}

export const planIds: PlanId[] = ['team-vpn', 'dedicated-vpn'];
export const planName = (id: PlanId, lang: Locale) => enterpriseServices.find(service => service.id === id)![lang];
export const macName = (mac: { region: string; name: string }, lang: Locale) => `${macRegions[mac.region as keyof typeof macRegions][lang]} · ${mac.name}`;

export const stateName = (state: MacRun['state'], t: T) => ({
  starting: t('正在开机', 'Starting'), running: t('运行中', 'Running'), paused: t('已暂停', 'Paused'), stopped: t('已关闭', 'Shut down'),
})[state];
