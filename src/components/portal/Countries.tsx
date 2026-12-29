import { useEffect, useState } from 'react';
import { sharedVpnRegions } from '../../data/enterprise';
import { countryOf, latencyText, latencyTo, type Latencies, type Speed } from './speed';
import { vpnCity, vpnRegion } from './text';
import type { Tools } from './types';
import { useLang } from './ui';

const flags: Record<string, string> = { singapore: 'sg', japan: 'jp', korea: 'kr', australia: 'au' };
export function Flag({ country }: { country: string }) {
  const code = flags[country];
  return code ? <img className="mp-flag" src={`/flags/${code}.svg`} alt="" width="40" height="30" /> : null;
}

/** The countries of the shared VPN with the delay from here. With `change` they are a choice, otherwise a list. */
export default function Countries({ tools: { request }, regions = sharedVpnRegions, value, change, disabled }: {
  tools: Pick<Tools, 'request'>; regions?: readonly string[]; value?: string; change?: (region: string) => void; disabled?: boolean;
}) {
  const { lang, t } = useLang();
  const [latencies, setLatencies] = useState<Latencies>({});
  const key = regions.join();
  useEffect(() => {
    let gone = false;
    void (async () => {
      // Through the VPN the delay would be that of the VPN server, so nothing is shown then.
      const speed = await request<Speed>('/business/speed').catch(() => null);
      if (gone || speed?.node) return;
      for (const country of new Set(key.split(',').map(countryOf))) void latencyTo(country).then(ms => { if (!gone) setLatencies(known => ({ ...known, [country]: ms })); });
    })();
    return () => { gone = true; };
  }, [request, key]);
  const inside = (region: string) => {
    const country = countryOf(region), city = vpnCity(country, lang), ms = latencies[country];
    return <><Flag country={country} /><span className="mp-country-name"><b>{vpnRegion(country, lang)}</b>{city && <small>{city}</small>}</span>{ms != null && <span className="mp-country-ms">{latencyText(ms, t)}</span>}</>;
  };
  return <ul className="mp-countries">{regions.map(region => <li key={region}>
    {change ? <button type="button" className="mp-country" aria-pressed={region === value} disabled={disabled} onClick={() => change(region)}>{inside(region)}</button>
      : <div className="mp-country">{inside(region)}</div>}
  </li>)}</ul>;
}
