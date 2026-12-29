import type { Locale } from '../../config/site';
import type { T } from './text';

type Names = Record<Locale, string>;
export type RegionState = 'ok' | 'partial' | 'down' | 'unknown';
export type Region = { service: string; region: string; name: Names; state: RegionState; checkedAt: string | null };
export type Outage = {
  kind: 'outage'; service: string; regions: Names[]; startedAt: string; endedAt: string | null;
  /** Only companies with their own server there were affected. */
  dedicated: boolean;
  planned: boolean; withdrawn: boolean;
};
export type Maintenance = {
  kind: 'maintenance'; service: string; regions: Names[]; startsAt: string; minutes: number; configChanges: boolean;
  reason: Names | null; finishedAt: string | null; cancelledAt: string | null;
};
export type ServiceStatus = {
  checkEveryMinutes: number; historyDays: number; recordedSince: string | null;
  regions: Region[]; current: Outage[]; maintenance: Maintenance[]; history: (Outage | Maintenance)[];
};

const services: Record<string, Names> = {
  'enterprise-vpn': { zh: '企业 VPN', en: 'Business VPN' },
  'cloud-mac': { zh: '云端 Mac', en: 'Cloud Mac' },
};
export const serviceName = (service: string, lang: Locale) => services[service]?.[lang] ?? service;

/** The answer also covers a service of another brand, which is not sold here. */
export function ours(status: ServiceStatus): ServiceStatus {
  const keep = <Item extends { service: string }>(items: Item[]) => items.filter(({ service }) => Object.hasOwn(services, service));
  return { ...status, regions: keep(status.regions), current: keep(status.current), maintenance: keep(status.maintenance), history: keep(status.history) };
}

export const stateText = (state: RegionState, t: T) => ({
  ok: t('正常', 'Working'), partial: t('部分异常', 'Partly down'), down: t('连不上', 'Down'), unknown: t('暂无结果', 'No result'),
})[state];

/** Title and sentences for one entry. */
export function describe(item: Outage | Maintenance, lang: Locale, t: T, time: (iso: string) => string, now = Date.now()): { title: string; lines: string[] } {
  const where = item.regions.map(name => name[lang]).join(t('、', ', ')) + ' · ' + serviceName(item.service, lang);
  if (item.kind === 'outage') {
    const from = time(item.startedAt);
    const to = item.endedAt && time(item.endedAt);
    return {
      title: where + t('：', ': ') + (item.planned ? t('维护期间断线', 'offline during maintenance') : t('连不上', 'down')),
      lines: [
        !to ? t(`${from} 起连不上，还没恢复。`, `Down since ${from}. Not back yet.`)
          : item.withdrawn ? t(`${from} 起连不上，${to} 停用。`, `Down from ${from}. Retired at ${to}.`)
          : t(`${from} 起连不上，${to} 恢复。`, `Down from ${from} to ${to}.`),
        ...(item.dedicated ? [t('只影响部分企业的专属服务器。', 'Only some companies’ dedicated servers were affected.')] : []),
      ],
    };
  }
  const stage = item.cancelledAt ? t('维护已取消', 'maintenance cancelled')
    : item.finishedAt ? t('维护完成', 'maintenance finished')
    : Date.parse(item.startsAt) <= now ? t('正在维护', 'maintenance in progress') : t('计划维护', 'planned maintenance');
  return {
    title: where + t('：', ': ') + stage,
    lines: [
      t(`开始：${time(item.startsAt)}，预计断线约 ${item.minutes} 分钟。`, `Start: ${time(item.startsAt)}. Expected downtime: about ${item.minutes} minutes.`),
      ...(item.finishedAt ? [t(`恢复：${time(item.finishedAt)}。`, `Back at ${time(item.finishedAt)}.`)] : []),
      ...(item.reason ? [t('原因：', 'Reason: ') + item.reason[lang]] : []),
      ...(item.cancelledAt || item.service !== 'enterprise-vpn' ? [] : [item.configChanges
        ? t('恢复后，自动更新的链接在应用里更新一次；只导入单台服务器的，要重新获取配置。', 'Afterwards, update your link in the app. If you imported a single server, get your configuration again.')
        : t('不用重新导入，恢复后直接连。', 'Nothing to import again. Just reconnect afterwards.')]),
    ],
  };
}
