import type { Locale } from '../../config/site';
import { count, type Activity, type AiPlanId, type Usage, type UsageAlert, type UsagePerson, type UsageRange } from './ai.ts';
import { toCsv } from './ledger.ts';
import { length, nameOf, regionName, translate, vpnRegion } from './text.ts';

export type Service = 'ai' | 'mac' | 'vpn';
export type By = 'person' | 'service' | 'day' | 'none';
export type Line = { key: string; day: string; userId: string | null; service: Service; item: string; count: number; credits: number; minutes: number; bytes: number };

const pad = (value: number) => String(value).padStart(2, '0');
export const dayOf = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
/** Days in the visitor's own time zone, like every time on screen. */
export function lastDays(days: number, now = new Date()): UsageRange {
  return {
    from: dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1)), to: dayOf(now),
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}
export const gigabytes = (bytes: number) => (bytes && bytes < 5e7 ? '< 0.1' : (bytes / 1e9).toFixed(1)) + ' GB';

export function linesOf({ ai, macs, vpn }: Pick<Usage, 'ai' | 'macs' | 'vpn'>, lang: Locale): Line[] {
  const none = { credits: 0, minutes: 0, bytes: 0 };
  return [
    ...ai.map(row => ({ ...none, key: `ai ${row.day} ${row.userId} ${row.model} ${row.from}`, day: row.day, userId: row.userId, service: 'ai' as const, item: row.model, count: row.requests, credits: row.credits })),
    ...macs.map(run => ({
      ...none, key: run.id, day: dayOf(new Date(run.startedAt)), userId: run.userId, service: 'mac' as const,
      item: [run.region && regionName(run.region, lang), run.mac].filter(Boolean).join(' · '), count: 1, minutes: run.chargedMinutes, bytes: run.trafficBytes,
    })),
    ...vpn.map(row => ({ ...none, key: `vpn ${row.day} ${row.region}`, day: row.day, userId: null, service: 'vpn' as const, item: vpnRegion(row.region, lang), count: 0, bytes: row.inbound + row.outbound })),
  ].sort((a, b) => b.day.localeCompare(a.day));
}

/** One line per person, service or day. A person's lines stay apart from what belongs to nobody. */
export function group(lines: Line[], by: By): Line[] {
  if (by === 'none') return lines;
  const groups = new Map<string, Line>();
  for (const line of lines) {
    const key = by === 'person' ? line.userId ?? (line.service === 'vpn' ? 'company' : 'gone') : by === 'service' ? line.service : line.day;
    const sum = groups.get(key);
    if (!sum) groups.set(key, { ...line, key });
    else for (const field of ['count', 'credits', 'minutes', 'bytes'] as const) sum[field] += line[field];
  }
  return [...groups.values()];
}

export type SortKey = 'day' | 'count' | 'credits' | 'minutes' | 'bytes';
export const sorted = (lines: Line[], key: SortKey, up: boolean) =>
  [...lines].sort((a, b) => (key === 'day' ? a.day.localeCompare(b.day) : a[key] - b[key]) * (up ? 1 : -1));

export const personName = (people: Pick<UsagePerson, 'id' | 'name' | 'email'>[], id: string | null | undefined, lang: Locale) => {
  const person = people.find(p => p.id === id);
  return person ? person.name || person.email : translate(lang)('已删除的员工', 'Deleted employee');
};
export const serviceName = (service: Service, lang: Locale) => ({ ai: 'AI', mac: translate(lang)('云端 Mac', 'Cloud Mac'), vpn: 'VPN' })[service];
export const aiPlanName = (id: AiPlanId | string) => nameOf({ starter: 'Starter', plus: 'Plus', pro: 'Pro', max: 'Max' }, id, id);

export function usageCsv(lines: Line[], people: UsagePerson[], lang: Locale) {
  const t = translate(lang);
  return toCsv([
    [t('日期', 'Date'), t('员工', 'Employee'), t('邮箱', 'Email'), t('服务', 'Service'), t('模型、机器或地区', 'Model, Mac or region'), t('次数', 'Count'), t('AI 积分', 'AI credits'), t('Mac 扣时（分钟）', 'Mac time taken (minutes)'), t('流量（GB）', 'Data (GB)')],
    ...lines.map(line => [
      line.day, line.service === 'vpn' ? t('整家公司', 'Whole company') : personName(people, line.userId, lang),
      people.find(p => p.id === line.userId)?.email ?? '', serviceName(line.service, lang), line.item,
      line.count, line.credits, line.minutes, Number((line.bytes / 1e9).toFixed(3)),
    ]),
  ]);
}

export function alertText(alert: UsageAlert, people: UsagePerson[], lang: Locale) {
  const t = translate(lang);
  const name = personName(people, alert.userId, lang);
  const { value, usual = 0 } = alert;
  const vpn = nameOf({ 'team-vpn': t('基础 VPN', 'Basic VPN'), 'dedicated-vpn': t('企业专属 VPN', 'Dedicated VPN'), 'basic-vpn': t('个人 VPN', 'Personal VPN'), 'light-vpn': t('个人 VPN 轻量版', 'Personal VPN Light') }, alert.plan ?? '', 'VPN');
  const texts: Record<string, string> = {
    'ai-credits': value >= 100 ? t(`${name} 的 AI 积分用完了`, `${name} has used up their AI credits`) : t(`${name} 的 AI 积分用到了 ${value}%`, `${name} has used ${value}% of their AI credits`),
    'ai-spike': t(`${name} 最近 24 小时用了 ${count(value)} 积分，平时一天大约 ${count(usual)}`, `${name} used ${count(value)} credits in the last 24 hours, about ${count(usual)} on a usual day`),
    'vpn-spike': t(`${vpnRegion(alert.region ?? '', lang)}的专属 VPN 今天用了 ${gigabytes(value)}，平时一天大约 ${gigabytes(usual)}`, `The dedicated VPN in ${vpnRegion(alert.region ?? '', lang)} moved ${gigabytes(value)} today, about ${gigabytes(usual)} on a usual day`),
    'ai-seat-idle': t(`${name} 的 AI 席位 ${value} 天没用过`, `${name} has not used their AI seat for ${value} days`),
    'ai-seat-free': t(`${value} 个 AI 席位付了钱还没分配`, value === 1 ? '1 paid AI seat is not assigned to anybody' : `${value} paid AI seats are not assigned to anybody`),
    'vpn-seat-idle': t(`${name} 的${vpn}席位给了超过 ${value} 天，还没领配置`, `${name} got a ${vpn} seat over ${value} days ago and has not collected the configuration`),
    'ai-key-refused': t(`${name} 的 AI 密钥失效后又被用了 ${value} 次`, `An ended AI key of ${name} was tried ${value} ${value === 1 ? 'time' : 'times'}`),
  };
  return nameOf(texts, alert.kind, t('有一项用量需要留意', 'Some usage needs a look'));
}

export function activityText({ action, target, facts }: Activity, lang: Locale) {
  const t = translate(lang);
  const who = target ?? t('一个空席位', 'a free seat');
  const vpn = nameOf({ 'team-vpn': t('基础 VPN', 'Basic VPN'), 'dedicated-vpn': t('企业专属 VPN', 'Dedicated VPN'), 'basic-vpn': t('个人 VPN', 'Personal VPN'), 'light-vpn': t('个人 VPN 轻量版', 'Personal VPN Light') }, String(facts.plan ?? ''), 'VPN');
  const plan = aiPlanName(String(facts.plan ?? ''));
  const credits = (value: unknown) => (value === null || value === undefined ? t('不设上限', 'no limit') : t(`${count(Number(value))} 积分`, `${count(Number(value))} credits`));
  const admin = facts.role === 'admin';
  const texts: Record<string, string> = {
    'user-added': t(`添加了${admin ? '管理员' : '员工'} ${who}`, `Added ${who} as ${admin ? 'an administrator' : 'an employee'}`),
    'user-changed': facts.role ? t(`把 ${who} 改成${admin ? '管理员' : '员工'}`, `Made ${who} ${admin ? 'an administrator' : 'an employee'}`) : t(`改了 ${who} 的资料`, `Changed the details of ${who}`),
    'user-disabled': t(`停用了 ${who} 的账号`, `Disabled the account of ${who}`),
    'user-enabled': t(`重新启用了 ${who} 的账号`, `Enabled the account of ${who} again`),
    'user-removed': t(`删除了 ${who} 的账号`, `Deleted the account of ${who}`),
    'vpn-invited': t(`邀请 ${who} 使用${vpn}`, `Invited ${who} to ${vpn}`),
    'vpn-removed': t(`收回 ${who} 的${vpn}席位`, `Took back the ${vpn} seat of ${who}`),
    'vpn-paused': t(`暂停了${vpn}`, `Paused ${vpn}`),
    'vpn-resumed': t(`恢复了${vpn}`, `Resumed ${vpn}`),
    'vpn-bought': t(`买了${vpn}`, `Bought ${vpn}`),
    'vpn-renewal': facts.on ? t(`打开${vpn}的自动续费`, `Turned on auto-renewal of ${vpn}`) : t(`关掉${vpn}的自动续费`, `Turned off auto-renewal of ${vpn}`),
    'mac-allowed': t(`允许 ${who} 使用云端 Mac`, `Allowed ${who} to use Cloud Mac`),
    'mac-denied': t(`取消 ${who} 的云端 Mac 授权`, `Removed Cloud Mac access from ${who}`),
    'mac-hours': t(`买了 ${facts.hours} 小时云端 Mac`, `Bought ${facts.hours} hours of Cloud Mac`),
    'ai-bought': t(`买了 ${facts.seats} 个 AI ${plan} 席位`, `Bought ${facts.seats} AI ${plan} ${facts.seats === 1 ? 'seat' : 'seats'}`),
    'ai-upgraded': t(`把 ${who} 的 AI 席位从 ${aiPlanName(String(facts.from))} 升级到 ${plan}`, `Upgraded the AI seat of ${who} from ${aiPlanName(String(facts.from))} to ${plan}`),
    'ai-assigned': t(`把 AI ${plan} 席位给了 ${who}`, `Gave an AI ${plan} seat to ${who}`) + (facts.before ? t(`，原来是 ${facts.before} 的`, `, held by ${facts.before} before`) : ''),
    'ai-freed': t(`收回 ${who} 的 AI ${plan} 席位`, `Took back the AI ${plan} seat of ${who}`),
    'ai-renewal': facts.on ? t(`打开 ${who} 的 AI ${plan} 自动续费`, `Turned on auto-renewal of the AI ${plan} seat of ${who}`) : t(`关掉 ${who} 的 AI ${plan} 自动续费`, `Turned off auto-renewal of the AI ${plan} seat of ${who}`),
    'ai-limit': t(`把 ${who} 的 AI 每月上限从 ${credits(facts.from)} 改成 ${credits(facts.credits)}`, `Changed the monthly AI limit of ${who} from ${credits(facts.from)} to ${credits(facts.credits)}`),
    'ai-key-ended': t(`停用了 ${who} 的一把 AI 密钥`, `Ended an AI key of ${who}`),
  };
  return nameOf(texts, action, t('改了设置', 'Changed a setting'));
}
export const time = (minutes: number, lang: Locale) => (minutes ? length(minutes, lang) : '—');
