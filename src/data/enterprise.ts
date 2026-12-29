import type { Locale } from '../config/site';

// The only place for prices and rules.
export const VPN_PRICE_FROM = 19;
type Prices = { AUD: number; USD: number; CNY: number };

export function prices(values: Prices, hourly = false) {
  const format = new Intl.NumberFormat('en', { minimumFractionDigits: hourly ? 2 : 0, maximumFractionDigits: 2 });
  return [`A$${format.format(values.AUD)}`, `US$${format.format(values.USD)}`, `¥${format.format(values.CNY)}`].join(' / ');
}

const dedicatedSeats = 10;
export const enterpriseServices = [
  // Preserve the personal application query value used by existing links.
  { id: 'basic-vpn', zh: '单独 VPN（个人）', en: 'Standalone VPN for individuals' },
  {
    id: 'dedicated-vpn',
    zh: '企业专属 VPN',
    en: 'Dedicated VPN',
    monthly: { AUD: 306, USD: 199, CNY: 1339 },
    seats: dedicatedSeats,
    included: {
      zh: [
        '1 个企业独享网关，配 1 个固定出口 IPv4',
        `最多 ${dedicatedSeats} 个具名员工账号`,
        '每自然月 1 TB 网关总传输量，入站和出站合计',
      ],
      en: [
        '1 gateway exclusively for your company with 1 fixed outbound IPv4',
        `Up to ${dedicatedSeats} named employee accounts`,
        '1 TB of total gateway traffic per calendar month, inbound and outbound combined',
      ],
    },
  },
  { id: 'remote-mac', zh: '远程 Mac 接入', en: 'Remote Mac access' },
  { id: 'team-vpn', zh: '基础 VPN（团队）', en: 'Basic VPN for teams' },
] as const;

export const sharedPrice = prices({ AUD: VPN_PRICE_FROM, USD: 12.39, CNY: 82.77 });
export const dedicatedPrice = prices(enterpriseServices[1].monthly);
export const prepayment = {
  zh: '先充值，后使用。费用从余额扣除，不提供赊账或月结。',
  en: 'Prepay before use. Charges come from your balance. No credit or month-end invoicing.',
};
export const macRegions = {
  singapore: { zh: '新加坡', en: 'Singapore' },
  sydney: { zh: '悉尼', en: 'Sydney' },
  us: { zh: '美国', en: 'United States' },
} as const;
// daily is the price of 24 hours and the base of every purchase; hourly is only shown.
function cloudModel(region: keyof typeof macRegions, id: string, name: string, hourly: Prices, daily: Prices) {
  return {
    region, id, name, hourly: prices(hourly, true), starting: prices(daily), daily,
  };
}
export const cloudMacs = [
  cloudModel('singapore', 'sg-m1', 'M1 16 GB', { AUD: 4.42, USD: 2.88, CNY: 19.54 }, { AUD: 106, USD: 69, CNY: 469 }),
  cloudModel('sydney', 'syd-m2', 'M2 24 GB', { AUD: 6.33, USD: 4.13, CNY: 27.88 }, { AUD: 152, USD: 99, CNY: 669 }),
  cloudModel('sydney', 'syd-m4', 'M4 24 GB', { AUD: 8.25, USD: 5.38, CNY: 36.21 }, { AUD: 198, USD: 129, CNY: 869 }),
  cloudModel('sydney', 'syd-m2-pro', 'M2 Pro 32 GB', { AUD: 10.83, USD: 7.04, CNY: 47.46 }, { AUD: 260, USD: 169, CNY: 1139 }),
  cloudModel('us', 'm1', 'M1 16 GB', { AUD: 3.79, USD: 2.46, CNY: 16.63 }, { AUD: 91, USD: 59, CNY: 399 }),
  cloudModel('us', 'm2', 'M2 24 GB', { AUD: 5.08, USD: 3.29, CNY: 22.04 }, { AUD: 122, USD: 79, CNY: 529 }),
  cloudModel('us', 'm4', 'M4 24 GB', { AUD: 7, USD: 4.54, CNY: 30.38 }, { AUD: 168, USD: 109, CNY: 729 }),
  cloudModel('us', 'm4-pro', 'M4 Pro 48 GB', { AUD: 10.83, USD: 7.04, CNY: 47.46 }, { AUD: 260, USD: 169, CNY: 1139 }),
  cloudModel('us', 'm1-ultra', 'M1 Ultra 128 GB', { AUD: 24.88, USD: 16.21, CNY: 108.29 }, { AUD: 597, USD: 389, CNY: 2599 }),
  cloudModel('us', 'm4-max', 'M4 Max 128 GB', { AUD: 31.29, USD: 20.38, CNY: 136.21 }, { AUD: 751, USD: 489, CNY: 3269 }),
  cloudModel('us', 'm3-ultra', 'M3 Ultra 256 GB', { AUD: 62.58, USD: 40.79, CNY: 272.88 }, { AUD: 1502, USD: 979, CNY: 6549 }),
] as const;
export const macGroups = [
  { zh: '亚太机房', en: 'Asia Pacific', regions: ['singapore', 'sydney'] },
  { zh: '美国机房', en: 'United States', regions: ['us'] },
].map(group => ({ ...group, macs: cloudMacs.filter(mac => group.regions.includes(mac.region)) }));
export const macAvailability = {
  zh: '开通前会确认当时有没有机器。',
  en: 'Before setup, we confirm that a machine is available at that time.',
};
const australianMonthly = { AUD: 153, USD: 100, CNY: 668 };
const australianMonths = 3;
const australianPrepaid = prices({ AUD: australianMonthly.AUD * australianMonths, USD: australianMonthly.USD * australianMonths, CNY: australianMonthly.CNY * australianMonths });
export const australianMac = {
  id: 'au-dedicated', zh: '澳洲独立 Mac', en: 'Dedicated Mac in Australia',
  monthly: prices(australianMonthly),
} as const;
export const auTerm = {
  zh: `${australianMonths} 个月起订，首次预付 ${australianMonths} 个月，共 ${australianPrepaid}。`,
  en: `Minimum ${australianMonths} months, with the first ${australianMonths} months prepaid: ${australianPrepaid}.`,
};

export function sharedVpnQuote(lang: Locale) {
  return lang === 'zh' ? `${sharedPrice} / 人 / 月起` : `From ${sharedPrice} per person per month`;
}

export const macHours = {
  min: 24,
  minPerStart: 8,
  keepDataDays: 7,
  windowHours: 24,
  graceMinutes: 30,
  // From this many hours in one purchase, the customer pays this percentage.
  discounts: [
    { hours: 160, percent: 95 },
    { hours: 360, percent: 92 },
    { hours: 720, percent: 88 },
  ],
  minPercent: { 'm1-ultra': 95, 'm4-max': 95, 'm3-ultra': 95 } as Record<string, number>,
};
const cheapestMac = cloudMacs.reduce((low, mac) => (mac.daily.AUD < low.daily.AUD ? mac : low));
/** One short price per service, in Australian dollars, for the menu and overview cards. */
export const priceFrom = {
  vpn: { zh: `A$${VPN_PRICE_FROM} / 人 / 月起`, en: `From A$${VPN_PRICE_FROM} per person per month` },
  cloudMac: {
    zh: `${cheapestMac.hourly.split(' / ')[0]} / 小时起，${macHours.min} 小时起订`,
    en: `From ${cheapestMac.hourly.split(' / ')[0]} per hour, ${macHours.min}-hour minimum`,
  },
  australianMac: {
    zh: `A$${australianMonthly.AUD} / 月，${australianMonths} 个月起订`,
    en: `A$${australianMonthly.AUD} per month, ${australianMonths}-month minimum`,
  },
  enterprise: { zh: `A$${VPN_PRICE_FROM} / 月起`, en: `From A$${VPN_PRICE_FROM} per month` },
};
function discountLabel(lang: Locale, percent: number) {
  if (lang === 'en') return percent === 100 ? 'None' : `${100 - percent}% off`;
  return percent === 100 ? '无' : `${percent % 10 ? percent : percent / 10} 折`;
}
const limited = cloudMacs.filter(mac => mac.id in macHours.minPercent);
const limitedNames = limited.map(mac => mac.name.replace(/ \d+ GB$/, ''));
const limit = Math.min(...Object.values(macHours.minPercent));
export const startingLabel = { zh: `${macHours.min} 小时起步价`, en: `${macHours.min}-hour minimum` };
export const macDiscounts = {
  zh: `一次买得多就打折：${macHours.discounts.map(step => `满 ${step.hours} 小时 ${discountLabel('zh', step.percent)}`).join('，')}。${limitedNames.join('、')} 最多 ${discountLabel('zh', limit)}。`,
  en: `Buy more at once and pay less: ${macHours.discounts.map(step => `${discountLabel('en', step.percent)} from ${step.hours} hours`).join(', ')}. ${limitedNames.join(', ')}: at most ${discountLabel('en', limit)}.`,
};
export const macStartRule = {
  zh: `从开机到关机算一次，每次最少扣 ${macHours.minPerStart} 小时，中间几段使用时间合在一起算。剩余不到 ${macHours.minPerStart} 小时也能开机，扣完为止。`,
  en: `From startup to shutdown counts as one session, and each session uses at least ${macHours.minPerStart} hours, adding up all the time you used. With fewer than ${macHours.minPerStart} hours left you can still start, and only what is left is used.`,
};
export const macUnusedRule = {
  zh: '没用完的小时数留着下次用，不退款。',
  en: 'Unused hours stay available for next time, but are not refundable.',
};
// GB are 10^9 bytes.
export const macTraffic = {
  gbPerDay: 20,
  overage: { AUD: 0.46, USD: 0.3, CNY: 2 },
  alertPercents: [80, 100],
};
export const macDiskGb = 200;
export const overagePrice = prices(macTraffic.overage, true);
/** Traffic that comes with a purchase, in proportion to its hours. */
export const includedGb = (hours: number) => macTraffic.gbPerDay * hours / 24;
/** Rounded down, so nothing is promised that is not included. */
export const gbLabel = (gb: number) => (Math.floor(gb * 10 + 1e-9) / 10).toLocaleString('en-AU', { maximumFractionDigits: 1 }) + ' GB';
export const macIncluded = {
  zh: `价格已含 ${macDiskGb} GB 硬盘和网络流量：每买 24 小时送 ${macTraffic.gbPerDay} GB，按购买的小时数比例累计。关机后文件保留 ${macHours.keepDataDays} 天，也不另收费。`,
  en: `The price includes a ${macDiskGb} GB disk and network traffic: ${macTraffic.gbPerDay} GB for every 24 hours you buy, added up in proportion to your hours. Keeping your files for ${macHours.keepDataDays} days after shutdown is also free.`,
};
export const macTrafficRule = {
  zh: `流量只算从 Mac 传出去的数据，桌面画面也算在内，传进 Mac 的不算。送的用完后，每 GB ${overagePrice}，从余额扣。用到 ${macTraffic.alertPercents.join('% 和 ')}% 时各提醒一次。送的用完、余额又不够，Mac 会暂停，不会欠费。`,
  en: `Only data sent out of the Mac counts, including the desktop picture. Data coming in does not. Once the included traffic is used up, each GB is ${overagePrice}, taken from your balance. We remind you at ${macTraffic.alertPercents.join('% and ')}%. If the included traffic is gone and your balance is too low, the Mac pauses, so you never owe anything.`,
};
/** Null unless the hours are a whole number that can be bought. */
export function macHoursQuote(lang: Locale, model: string | null, hoursText: string | null) {
  const item = cloudMacs.find(option => option.id === model);
  const hours = /^\d{1,5}$/.test(hoursText ?? '') ? Number(hoursText) : 0;
  if (!item || hours < macHours.min) return null;
  const quote = (count: number) => {
    const step = macHours.discounts.filter(option => count >= option.hours).at(-1);
    const percent = Math.max(step?.percent ?? 100, macHours.minPercent[item.id] ?? 0);
    // Whole numbers until the end, so only the total is rounded up.
    const price = (daily: number) => Math.ceil(daily * count * percent / 2400);
    const cost = { AUD: price(item.daily.AUD), USD: price(item.daily.USD), CNY: price(item.daily.CNY) };
    return { hours: count, cost, total: prices(cost), discount: discountLabel(lang, percent), traffic: gbLabel(includedGb(count)) };
  };
  const current = quote(hours);
  // Just below a discount, buying up to it can cost less in total.
  const next = macHours.discounts.find(option => option.hours > hours);
  const larger = next && quote(next.hours);
  return { ...current, cheaper: larger && larger.cost.AUD < current.cost.AUD ? larger : null };
}

export function macQuote(lang: Locale, model: string | null, hoursText: string | null = null) {
  const zh = lang === 'zh';
  if (model === australianMac.id) return [
    australianMac[lang], australianMac.monthly + (zh ? ' / 月' : ' per month'), auTerm[lang],
  ];
  const item = cloudMacs.find(option => option.id === model);
  if (!item) return [];
  const quote = macHoursQuote(lang, model, hoursText);
  return [
    (zh ? '云端 Mac · ' : 'Cloud Mac · ') + macRegions[item.region][lang] + ' · ' + item.name,
    ...(quote ? [
      zh ? `需要的小时数 · ${quote.hours} 小时` : `Hours needed · ${quote.hours}`,
      (zh ? '折扣 · ' : 'Discount · ') + quote.discount,
      (zh ? '总价 · ' : 'Total · ') + quote.total,
      (zh ? '含流量 · ' : 'Traffic included · ') + quote.traffic,
    ] : [
      item.hourly + (zh ? ' / 小时' : ' per hour'),
      startingLabel[lang] + ' · ' + item.starting,
    ]),
    macStartRule[lang],
    macUnusedRule[lang],
    macIncluded[lang],
    macTrafficRule[lang],
    macAvailability[lang],
  ];
}
