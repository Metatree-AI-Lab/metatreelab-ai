import type { Locale } from '../config/site';

type Text = Record<Locale, string>;
/** A place without a city is offered by country only. */
type Place = { country: Text; city?: Text };

const place = (zh: string, en: string, cityZh?: string, cityEn?: string): Place => ({
  country: { zh, en },
  ...(cityZh && cityEn ? { city: { zh: cityZh, en: cityEn } } : {}),
});

/** Where a dedicated VPN server can be. The shared VPNs use other servers, so this list is not for them. */
export const vpnRegions: { name: Text; places: Place[] }[] = [
  {
    name: { zh: '亚太', en: 'Asia Pacific' },
    places: [
      place('澳大利亚', 'Australia', '悉尼', 'Sydney'),
      place('新加坡', 'Singapore'),
      place('日本', 'Japan', '东京', 'Tokyo'),
      place('韩国', 'South Korea', '首尔', 'Seoul'),
      place('中国香港', 'Hong Kong, China'),
      place('马来西亚', 'Malaysia'),
      place('印度尼西亚', 'Indonesia', '雅加达', 'Jakarta'),
      place('印度', 'India', '孟买', 'Mumbai'),
    ],
  },
  {
    name: { zh: '北美', en: 'North America' },
    places: [
      place('美国', 'United States', '弗吉尼亚北部', 'Northern Virginia'),
      place('美国', 'United States', '俄亥俄', 'Ohio'),
      place('美国', 'United States', '俄勒冈', 'Oregon'),
      place('加拿大', 'Canada', '中部', 'Central'),
    ],
  },
  {
    name: { zh: '欧洲', en: 'Europe' },
    places: [
      place('英国', 'United Kingdom', '伦敦', 'London'),
      place('德国', 'Germany', '法兰克福', 'Frankfurt'),
      place('法国', 'France', '巴黎', 'Paris'),
      place('爱尔兰', 'Ireland'),
      place('瑞典', 'Sweden', '斯德哥尔摩', 'Stockholm'),
      place('西班牙', 'Spain'),
    ],
  },
  {
    name: { zh: '南美', en: 'South America' },
    places: [place('巴西', 'Brazil', '圣保罗', 'São Paulo')],
  },
];

const places = vpnRegions.flatMap(region => region.places);
export const vpnPlaceCount = places.length;
export const vpnCountryCount = new Set(places.map(({ country }) => country.en)).size;

export const placeName = ({ country, city }: Place, lang: Locale) =>
  city ? `${country[lang]} · ${city[lang]}` : country[lang];

export const vpnCountries: Text = {
  zh: `${vpnCountryCount} 个国家和地区可选`,
  en: `Choose from ${vpnCountryCount} countries and regions`,
};
