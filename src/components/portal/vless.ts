import type { Locale } from '../../config/site';
import { countryOf } from './speed.ts';
import { vpnRegion } from './text.ts';

/** `region` names the country; a dedicated server has none in the list, so then the name in the link tells it. */
export function linkCountry(link: string, region?: string | null) {
  if (region) return countryOf(region);
  const name = link.split('#')[1] ?? '';
  return ['australia', 'korea', 'singapore', 'japan'].find(country => name.toLowerCase().includes(country));
}

/** The name behind # is what VPN apps show. It is only a label, so the country goes there and the link works the same. */
export function named(link: string, country: string | undefined, lang: Locale) {
  if (!link.startsWith('vless://')) return link;
  return link.split('#')[0] + '#' + encodeURIComponent(country ? vpnRegion(country, lang) : 'Metatree VPN');
}
