import type { Locale } from '../config/site';

// The only place for prices and rules.
export const VPN_PRICE_FROM = 19;
/** One person, one country. */
export const LIGHT_VPN_PRICE = 9;
/** Monthly data allowance on the Light plan, per paid billing month. */
export const LIGHT_VPN_TRAFFIC_GB = 50;
type Prices = { AUD: number; USD: number; CNY: number };

export function prices(values: Prices, hourly = false) {
  const format = new Intl.NumberFormat('en', { minimumFractionDigits: hourly ? 2 : 0, maximumFractionDigits: 2 });
  return [`A$${format.format(values.AUD)}`, `US$${format.format(values.USD)}`, `¥${format.format(values.CNY)}`].join(' / ');
}

/** For prices set in Australian dollars: the other two currencies, in whole numbers like every list price. */
const perAud = { USD: 0.6519, CNY: 4.3564 };
/** For amounts the portal shows next to the Australian price. */
export const displayRate = perAud;
const fromAud = (AUD: number): Prices => ({ AUD, USD: Math.round(AUD * perAud.USD), CNY: Math.round(AUD * perAud.CNY) });
export const vpnMonthlyPrice = (cents: number) => prices(fromAud(cents / 100));

const dedicatedSeats = 10;
export const enterpriseServices = [
  // Preserve the personal application query value used by existing links.
  { id: 'basic-vpn', zh: '个人 VPN', en: 'Personal VPN' },
  {
    id: 'dedicated-vpn',
    zh: '企业专属 VPN',
    en: 'Dedicated VPN',
    monthly: { AUD: 306, USD: 199, CNY: 1339 },
    seats: dedicatedSeats,
    /** Matches the published terms version in legal-version.mjs. Product pages and portal use dedicatedIncluded below. */
    included: {
      zh: [
        '1 台只给你们公司用的服务器，配 1 个固定出口 IP（IPv4）',
        `最多 ${dedicatedSeats} 个具名员工账号`,
        '每个自然月 1 TB 流量，上传和下载合计',
      ],
      en: [
        '1 server for your company only, with 1 fixed outbound IP (IPv4)',
        `Up to ${dedicatedSeats} named employee accounts`,
        '1 TB of traffic per calendar month, uploads and downloads combined',
      ],
    },
  },
  { id: 'remote-mac', zh: '远程 Mac 接入', en: 'Remote Mac access' },
  { id: 'team-vpn', zh: '基础 VPN（团队）', en: 'Basic VPN for teams' },
  { id: 'light-vpn', zh: '个人 VPN 轻量版', en: 'Personal VPN Light' },
] as const;

export const dedicatedIncluded = {
  zh: [
    '1 台只给你们公司用的服务器，配 1 个固定出口 IP（IPv4）',
    `最多 ${dedicatedSeats} 个具名员工账号`,
    '按服务器地点提供每月 4 TB 或 2 TB 流量保护阈值（上传和下载合计，防异常跑量、保障独享带宽稳定）',
  ],
  en: [
    '1 server for your company only, with 1 fixed outbound IP (IPv4)',
    `Up to ${dedicatedSeats} named employee accounts`,
    '4 TB or 2 TB monthly server traffic protection threshold by location (uploads and downloads combined, to prevent abnormal spikes and keep dedicated bandwidth stable)',
  ],
} as const;
/** Kept apart from the list above, which the pages show in full: this one can be switched off. */
export const aiMembership = { id: 'ai-membership', zh: 'AI 会员', en: 'AI membership' } as const;
/** A one-off service fee for each account. The customer pays the maker's subscription, or has us pay it for them. */
export const aiSetup = { id: 'ai-setup', zh: '协助开通 Claude / Codex 账号', en: 'Claude and Codex account setup' } as const;
const aiSetupFees = { AUD: 95, USD: 60, CNY: 400 };
export const aiSetupPrice = prices(aiSetupFees);
/** The manual one-off subscription top-up keeps its separately quoted service fee. */
export const aiTopUpPrice = aiSetupPrice;
export const aiSetupOnlinePrice = `CNY ¥${aiSetupFees.CNY}`;
export const aiSetupForeignPrices = `A$${aiSetupFees.AUD} / US$${aiSetupFees.USD}`;

/** Paying a customer's subscription every month, in US dollars. The live tiers are set in the back office; change these two when they change there. */
export const proxyPay = { fromUsd: 100, feeUsd: 60 };
/** The monthly budgets in US dollars, as in docs/prd/subscription-payments.md. What is left after the fee pays the provider. */
export const proxyPayTiers = [100, 150, 200, 300, 400];
/** What the providers charge a month in US dollars, before tax. Checked 2026-12-30. */
export const officialPlans = [
  ['Claude Pro', 20], ['Claude Max', 100], ['Claude Ultra', 200],
  ['ChatGPT Go', 8], ['ChatGPT Plus', 20], ['ChatGPT Pro 100', 100], ['ChatGPT Pro 200', 200],
  ['Google AI Pro', 19.99],
  ['Midjourney Basic', 10], ['Midjourney Standard', 30], ['Midjourney Pro', 60], ['Midjourney Mega', 120],
] as const;

const sharedMonthly = fromAud(VPN_PRICE_FROM);
/** The monthly starting price for this many people on the shared servers. */
export const sharedTotal = (people: number) => prices({ AUD: sharedMonthly.AUD * people, USD: sharedMonthly.USD * people, CNY: sharedMonthly.CNY * people });
export const sharedPrice = sharedTotal(1);
export const lightPrice = prices(fromAud(LIGHT_VPN_PRICE));
export const dedicatedPrice = prices(enterpriseServices[1].monthly);
export const prepayment = {
  zh: '先充值，后使用。费用从余额扣除，不提供赊账或月结。',
  en: 'Prepay before use. Charges come from your balance. No credit or month-end invoicing.',
};
export const macDiskGb = 200;
export const macRegions = {
  singapore: { zh: '新加坡', en: 'Singapore' },
  sydney: { zh: '悉尼', en: 'Sydney' },
  us: { zh: '美国', en: 'United States' },
  canada: { zh: '加拿大', en: 'Canada' },
  germany: { zh: '德国', en: 'Germany' },
  ireland: { zh: '爱尔兰', en: 'Ireland' },
} as const;
/** "Singapore, Sydney, ... or Ireland" */
export const macPlaces = {
  zh: Object.values(macRegions).map(name => name.zh).join('、'),
  en: Object.values(macRegions).map(name => name.en).join(', ').replace(/, ([^,]+)$/, ' or $1').replace('United States', 'the United States'),
};
// daily is the price of 24 hours and the base of every purchase; hourly is only shown.
function cloudModel(region: keyof typeof macRegions, id: string, name: string, hourly: Prices, daily: Prices) {
  const [, chip, memory] = name.match(/^(.+) (\d+) GB$/)!;
  return {
    region, id, name, chip, memoryGb: Number(memory), hourly: prices(hourly, true), starting: prices(daily), daily,
  };
}
// The same price in every location.
const m1Day = { AUD: 69, USD: 45, CNY: 301 };
const m1Hour = { AUD: 2.88, USD: 1.88, CNY: 12.54 };
export const cloudMacs = [
  cloudModel('singapore', 'sg-m1', 'M1 16 GB', m1Hour, m1Day),
  cloudModel('sydney', 'syd-m2', 'M2 24 GB', { AUD: 6.33, USD: 4.13, CNY: 27.88 }, { AUD: 152, USD: 99, CNY: 669 }),
  cloudModel('sydney', 'syd-m4', 'M4 24 GB', { AUD: 8.25, USD: 5.38, CNY: 36.21 }, { AUD: 198, USD: 129, CNY: 869 }),
  cloudModel('sydney', 'syd-m2-pro', 'M2 Pro 32 GB', { AUD: 10.83, USD: 7.04, CNY: 47.46 }, { AUD: 260, USD: 169, CNY: 1139 }),
  cloudModel('us', 'm1', 'M1 16 GB', m1Hour, m1Day),
  cloudModel('us', 'm2', 'M2 24 GB', { AUD: 5.08, USD: 3.29, CNY: 22.04 }, { AUD: 122, USD: 79, CNY: 529 }),
  cloudModel('us', 'm4', 'M4 24 GB', { AUD: 7, USD: 4.54, CNY: 30.38 }, { AUD: 168, USD: 109, CNY: 729 }),
  cloudModel('us', 'm2-pro', 'M2 Pro 32 GB', { AUD: 8.25, USD: 5.38, CNY: 36.21 }, { AUD: 198, USD: 129, CNY: 869 }),
  cloudModel('us', 'm4-pro', 'M4 Pro 48 GB', { AUD: 10.83, USD: 7.04, CNY: 47.46 }, { AUD: 260, USD: 169, CNY: 1139 }),
  cloudModel('us', 'm1-ultra', 'M1 Ultra 128 GB', { AUD: 24.88, USD: 16.21, CNY: 108.29 }, { AUD: 597, USD: 389, CNY: 2599 }),
  cloudModel('us', 'm4-max', 'M4 Max 128 GB', { AUD: 31.29, USD: 20.38, CNY: 136.21 }, { AUD: 751, USD: 489, CNY: 3269 }),
  cloudModel('us', 'm3-ultra', 'M3 Ultra 256 GB', { AUD: 62.58, USD: 40.79, CNY: 272.88 }, { AUD: 1502, USD: 979, CNY: 6549 }),
  cloudModel('canada', 'ca-m2', 'M2 24 GB', { AUD: 5.08, USD: 3.29, CNY: 22.04 }, { AUD: 122, USD: 79, CNY: 529 }),
  cloudModel('germany', 'de-m2', 'M2 24 GB', { AUD: 5.71, USD: 3.71, CNY: 24.96 }, { AUD: 137, USD: 89, CNY: 599 }),
  cloudModel('germany', 'de-m4', 'M4 24 GB', { AUD: 8.25, USD: 5.38, CNY: 36.21 }, { AUD: 198, USD: 129, CNY: 869 }),
  cloudModel('ireland', 'ie-m1', 'M1 16 GB', m1Hour, m1Day),
  cloudModel('ireland', 'ie-m4', 'M4 24 GB', { AUD: 7.63, USD: 4.96, CNY: 33.29 }, { AUD: 183, USD: 119, CNY: 799 }),
] as const;
/** What each configuration suits. Based on the chip and memory only. */
export const macUses: Record<string, Record<Locale, string>> = {
  'M1': { zh: '小型 App 的开发、模拟器测试和打包', en: 'Building, simulator testing and packaging for smaller apps' },
  'M2': { zh: '日常 iOS 开发，Xcode 和模拟器同时开', en: 'Everyday iOS development with Xcode and the simulator open together' },
  'M4': { zh: '日常 iOS 开发，想用更新一代的芯片', en: 'Everyday iOS development on a newer chip' },
  'M2 Pro': { zh: '中型项目，或同时开几个模拟器', en: 'Mid-sized projects, or several simulators at once' },
  'M4 Pro': { zh: '大型项目编译和自动构建', en: 'Compiling large projects and automated builds' },
  'M1 Ultra': { zh: '很吃内存的编译和测试，也能试跑本地大模型', en: 'Memory-hungry builds and tests, or trying out local AI models' },
  'M4 Max': { zh: '大型项目编译，加上本地大模型的开发测试', en: 'Large builds plus development and testing with local AI models' },
  'M3 Ultra': { zh: '开发和测试需要超大内存的本地大模型', en: 'Developing and testing local AI models that need very large memory' },
};
const lowestPrice = Math.min(...cloudMacs.map(mac => mac.daily.AUD));
export const cheapestMac = cloudMacs.find(mac => mac.daily.AUD === lowestPrice)!;
export const macAvailability = {
  zh: '开通前会确认当时有没有机器。',
  en: 'Before setup, we confirm that a machine is available at that time.',
};
const australianMonthly = { AUD: 153, USD: 100, CNY: 668 };
export const australianMonths = 3;
const australianPrepaid = prices({ AUD: australianMonthly.AUD * australianMonths, USD: australianMonthly.USD * australianMonths, CNY: australianMonthly.CNY * australianMonths });
export const australianMac = {
  id: 'au-dedicated', zh: '澳洲独立 Mac', en: 'Dedicated Mac in Australia',
  monthly: prices(australianMonthly),
} as const;
export const auTerm = {
  zh: `${australianMonths} 个月起订，首次预付 ${australianPrepaid}。`,
  en: `${australianMonths}-month minimum, with ${australianPrepaid} paid upfront.`,
};

/** Where the shared VPNs have servers. Everyone can use all of them and change at any time, except on the light plan, which has one. */
export const sharedVpnRegions = ['singapore', 'japan', 'korea', 'australia'] as const;
export const sharedVpnCountries = { zh: '新加坡、日本、韩国、澳洲', en: 'Singapore, Japan, South Korea and Australia' } as const;
export function sharedVpnQuote(lang: Locale) {
  return lang === 'zh' ? `${sharedPrice} / 人 / 月起` : `From ${sharedPrice} per person per month`;
}
/** One gateway is one server with one address, and it is what the customer pays for. */
export function dedicatedQuote(lang: Locale) {
  return lang === 'zh' ? `每台独享服务器每月 ${dedicatedPrice}` : `${dedicatedPrice} per private server per month`;
}

export const macHours = {
  min: 24,
  minPerStart: 8,
  /** M1 is used by the day: a start takes these hours, and nothing more within them. */
  minPerStartM1: 24,
  keepDataDays: 7,
  windowHours: 24,
  graceMinutes: 30,
  /** The models that are sold and used by the day. */
  byDay: ['sg-m1', 'm1', 'ie-m1'],
  // From this many hours in one purchase, the customer pays this percentage.
  discounts: [
    { hours: 160, percent: 95 },
    { hours: 360, percent: 92 },
    { hours: 720, percent: 88 },
  ],
  // 7, 15 and 30 days.
  dayDiscounts: [
    { hours: 168, percent: 95 },
    { hours: 360, percent: 92 },
    { hours: 720, percent: 88 },
  ],
  minPercent: { 'm1-ultra': 95, 'm4-max': 95, 'm3-ultra': 95 } as Record<string, number>,
};
export const byDay = (model: string) => macHours.byDay.includes(model);
/** The least a start takes on this model. */
export const startHours = (model: string) => byDay(model) ? macHours.minPerStartM1 : macHours.minPerStart;
export const discountsOf = (model: string) => byDay(model) ? macHours.dayDiscounts : macHours.discounts;
/** "7 天" for a model that is sold by the day, "160 小时" for the others. */
export function macAmount(lang: Locale, model: string, hours: number) {
  const days = hours / 24;
  if (byDay(model)) return lang === 'zh' ? `${days} 天` : days === 1 ? '1 day' : `${days} days`;
  return lang === 'zh' ? `${hours} 小时` : `${hours} hours`;
}
/** One short price per service for the menu and the cards. */
export const priceFrom = {
  sharedVpn: { zh: `${lightPrice} / 月起`, en: `From ${lightPrice} per month` },
  dedicatedVpn: { zh: dedicatedQuote('zh'), en: dedicatedQuote('en') },
  cloudMac: { zh: `${cheapestMac.starting} 起，用 ${macHours.min} 小时`, en: `From ${cheapestMac.starting} for ${macHours.min} hours` },
  australianMac: { zh: `${australianMac.monthly} / 月，${australianMonths} 个月起订`, en: `${australianMac.monthly} per month, ${australianMonths}-month minimum` },
  enterprise: { zh: `${lightPrice} / 月起`, en: `From ${lightPrice} per month` },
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
export const macDayDiscounts = {
  zh: `一次买得多就打折：${macHours.dayDiscounts.map(step => `满 ${step.hours / 24} 天 ${discountLabel('zh', step.percent)}`).join('，')}。`,
  en: `Buy more at once and pay less: ${macHours.dayDiscounts.map(step => `${discountLabel('en', step.percent)} from ${step.hours / 24} days`).join(', ')}.`,
};
export const macDayRule = {
  zh: `每次开机算一整天。从能连上起的 ${macHours.minPerStartM1} 小时内，随时连、随便用，不另收小时费。没用完的天数留着下次用，不退款。`,
  en: `Each start counts as one full day. For ${macHours.minPerStartM1} hours from the moment you can connect, use it whenever you like with no hourly charge. Unused days stay for next time but are not refundable.`,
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
  if (!item || hours < macHours.min || (byDay(item.id) && hours % 24)) return null;
  const quote = (count: number) => {
    const step = discountsOf(item.id).filter(option => count >= option.hours).at(-1);
    const percent = Math.max(step?.percent ?? 100, macHours.minPercent[item.id] ?? 0);
    // Whole numbers until the end, so only the total is rounded up.
    const price = (daily: number) => Math.ceil(daily * count * percent / 2400);
    const cost = { AUD: price(item.daily.AUD), USD: price(item.daily.USD), CNY: price(item.daily.CNY) };
    return { hours: count, cost, total: prices(cost), hourly: prices({ AUD: cost.AUD / count, USD: cost.USD / count, CNY: cost.CNY / count }, true), discount: discountLabel(lang, percent), traffic: gbLabel(includedGb(count)) };
  };
  const current = quote(hours);
  // Just below a discount, buying up to it can cost less in total.
  const next = discountsOf(item.id).find(option => option.hours > hours);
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
  const day = byDay(item.id);
  return [
    (zh ? '云端 Mac · ' : 'Cloud Mac · ') + macRegions[item.region][lang] + ' · ' + item.name,
    ...(quote ? [
      (zh ? '需要 · ' : 'Needed · ') + macAmount(lang, item.id, quote.hours),
      (zh ? '折扣 · ' : 'Discount · ') + quote.discount,
      (zh ? '总价 · ' : 'Total · ') + quote.total,
      (zh ? '含流量 · ' : 'Traffic included · ') + quote.traffic,
    ] : [
      ...(day ? [] : [item.hourly + (zh ? ' / 小时' : ' per hour')]),
      startingLabel[lang] + ' · ' + item.starting,
    ]),
    ...(day ? [macDayRule[lang]] : [macStartRule[lang], macUnusedRule[lang]]),
    macIncluded[lang],
    macTrafficRule[lang],
    macAvailability[lang],
  ];
}

// Per seat. The prices charged are set in the back office and read from there when a page is opened
// (see AiPlans.tsx); these are shown until then and must be the same.
export const aiPlans = [
  { id: 'starter', name: 'Starter', credits: 400_000, images: 0, month: fromAud(28), yearAud: 237 },
  { id: 'plus', name: 'Plus', credits: 4_000_000, images: 10, month: fromAud(55), yearAud: 461 },
  { id: 'pro', name: 'Pro', credits: 8_000_000, images: 30, month: fromAud(133), yearAud: 1119 },
  { id: 'max', name: 'Max', credits: 18_000_000, images: 60, month: fromAud(279), yearAud: 2351 },
] as const;
export const aiPriceFrom = prices(aiPlans[0].month);
export const aiRules = { alertPercents: [80, 100], maxSeats: 50, keepMonths: 12 };
