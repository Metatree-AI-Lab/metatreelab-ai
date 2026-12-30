import { useEffect, useState } from 'react';
import { sharedVpnRegions } from '../../data/enterprise';
import { countryOf, latencyText, latencyTo, quickest, type Latencies, type Speed } from './speed';
import { vpnCity, vpnRegion } from './text';
import type { Tools } from './types';
import { useLang } from './ui';

const flags: Record<string, string> = { singapore: 'sg', japan: 'jp', korea: 'kr', australia: 'au' };
export function Flag({ country }: { country: string }) {
  const code = flags[country];
  return code ? <img className="mp-flag" src={`/flags/${code}.svg`} alt="" width="40" height="30" /> : null;
}

/** The delay from this browser to each country. `best` is known once every country has answered or given up. */
export function useDelays(request: Tools['request'], regions: readonly string[]) {
  const [latencies, setLatencies] = useState<Latencies>({});
  // Through the VPN the delay would be that of the VPN server, so nothing is measured then.
  const [throughVpn, setThroughVpn] = useState(false);
  const key = [...new Set(regions.map(countryOf))].join();
  useEffect(() => {
    let gone = false;
    setLatencies({});
    if (key) void (async () => {
      const speed = await request<Speed>('/business/speed').catch(() => null);
      if (gone) return;
      setThroughVpn(Boolean(speed?.node));
      if (speed?.node) return;
      for (const country of key.split(',')) void latencyTo(country).then(ms => { if (!gone) setLatencies(known => ({ ...known, [country]: ms })); });
    })();
    return () => { gone = true; };
  }, [request, key]);
  const settled = Boolean(key) && key.split(',').every(country => latencies[country] !== undefined);
  return { latencies, throughVpn, settled, best: settled ? quickest(latencies) : null };
}
export type Delays = ReturnType<typeof useDelays>;

/** Milliseconds to one country, or that it is still being measured. Nothing where no answer came. */
export function Delay({ country, delays: { latencies, throughVpn, best } }: { country: string; delays: Delays }) {
  const { t } = useLang();
  const ms = latencies[country];
  if (throughVpn || ms === null) return null;
  return <span className="mp-country-ms">{country === best && <em>{t('最快', 'Fastest')}</em>}{ms === undefined ? t('测速中', 'Measuring') : latencyText(ms, t)}</span>;
}
export function ThroughVpn({ delays }: { delays: Delays }) {
  const { t } = useLang();
  return delays.throughVpn ? <p className="mp-small">{t('你现在连着 VPN，测不准各国的延迟。断开后刷新页面就能看到。', 'You are on the VPN now, so the delay to each country cannot be measured. Disconnect and reload this page to see it.')}</p> : null;
}

/** The countries of the shared VPN with the delay from here. With `change` they are a choice, otherwise a list. */
export default function Countries({ tools: { request }, regions = sharedVpnRegions, value, change, disabled }: {
  tools: Pick<Tools, 'request'>; regions?: readonly string[]; value?: string; change?: (region: string) => void; disabled?: boolean;
}) {
  const { lang } = useLang();
  const delays = useDelays(request, regions);
  const inside = (region: string) => {
    const country = countryOf(region), city = vpnCity(country, lang);
    return <><Flag country={country} /><span className="mp-country-name"><b>{vpnRegion(country, lang)}</b>{city && <small>{city}</small>}</span><Delay country={country} delays={delays} /></>;
  };
  return <><ul className="mp-countries">{regions.map(region => <li key={region}>
    {change ? <button type="button" className="mp-country" aria-pressed={region === value} disabled={disabled} onClick={() => change(region)}>{inside(region)}</button>
      : <div className="mp-country">{inside(region)}</div>}
  </li>)}</ul><ThroughVpn delays={delays} /></>;
}
