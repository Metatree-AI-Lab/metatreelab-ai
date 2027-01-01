import type { Locale } from '../config/site';

type Text = Record<Locale, string>;
/** A place without a city is offered by country only. */
export type Place = { country: Text; city?: Text; trafficTb: 4 | 2 };

const place = (zh: string, en: string, trafficTb: 4 | 2, cityZh?: string, cityEn?: string): Place => ({
  country: { zh, en },
  trafficTb,
  ...(cityZh && cityEn ? { city: { zh: cityZh, en: cityEn } } : {}),
});

/** Where a dedicated VPN server can be. The shared VPNs use other servers, so this list is not for them. */
export const vpnRegions: { name: Text; places: Place[] }[] = [
  {
    name: { zh: '亚太', en: 'Asia Pacific' },
    places: [
      place('澳大利亚', 'Australia', 2, '悉尼', 'Sydney'),
      place('新加坡', 'Singapore', 4),
      place('日本', 'Japan', 4, '东京', 'Tokyo'),
      place('韩国', 'South Korea', 4, '首尔', 'Seoul'),
      place('中国香港', 'Hong Kong, China', 2),
      place('马来西亚', 'Malaysia', 2),
      place('印度尼西亚', 'Indonesia', 2, '雅加达', 'Jakarta'),
      place('印度', 'India', 2, '孟买', 'Mumbai'),
    ],
  },
  {
    name: { zh: '北美', en: 'North America' },
    places: [
      place('美国', 'United States', 4, '弗吉尼亚北部', 'Northern Virginia'),
      place('美国', 'United States', 4, '俄亥俄', 'Ohio'),
      place('美国', 'United States', 4, '俄勒冈', 'Oregon'),
      place('加拿大', 'Canada', 4, '中部', 'Central'),
    ],
  },
  {
    name: { zh: '欧洲', en: 'Europe' },
    places: [
      place('英国', 'United Kingdom', 4, '伦敦', 'London'),
      place('德国', 'Germany', 4, '法兰克福', 'Frankfurt'),
      place('法国', 'France', 4, '巴黎', 'Paris'),
      place('爱尔兰', 'Ireland', 4),
      place('瑞典', 'Sweden', 4, '斯德哥尔摩', 'Stockholm'),
      place('西班牙', 'Spain', 4),
    ],
  },
  {
    name: { zh: '南美', en: 'South America' },
    places: [place('巴西', 'Brazil', 2, '圣保罗', 'São Paulo')],
  },
];

const places = vpnRegions.flatMap(region => region.places);
export const vpnPlaceCount = places.length;
export const vpnCountryCount = new Set(places.map(({ country }) => country.en)).size;
export const vpnTrafficCounts = {
  tb4: places.filter(item => item.trafficTb === 4).length,
  tb2: places.filter(item => item.trafficTb === 2).length,
} as const;

export const placeName = ({ country, city }: Pick<Place, 'country' | 'city'>, lang: Locale) =>
  city ? `${country[lang]} · ${city[lang]}` : country[lang];

export const placeTraffic = ({ trafficTb }: Pick<Place, 'trafficTb'>, lang: Locale) =>
  lang === 'zh' ? `${trafficTb} TB / 月保护阈值` : `${trafficTb} TB / month threshold`;

export const placeTrafficShort = ({ trafficTb }: Pick<Place, 'trafficTb'>, lang: Locale) =>
  lang === 'zh' ? `${trafficTb} TB / 月` : `${trafficTb} TB / mo`;

export const vpnCountries: Text = {
  zh: `${vpnCountryCount} 个国家和地区可选`,
  en: `Choose from ${vpnCountryCount} countries and regions`,
};
