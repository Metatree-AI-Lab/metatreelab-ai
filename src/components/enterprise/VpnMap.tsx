import './vpn-map.css';

/** Where the four shared countries are on the dotted map, in percent of its 390 by 440. Drawn from Natural Earth; Korea and Japan stand a little apart so that both flags fit. */
const pins = { korea: ['kr', 52.4, 14.1], japan: ['jp', 66.8, 15.7], singapore: ['sg', 35.9, 40.9], australia: ['au', 72.6, 66.4] } as const;
export type MapCountry = keyof typeof pins;

/** Asia-Pacific with a flag on each country. With `lit`, the others step back. */
export default function VpnMap({ lit }: { lit?: string }) {
  return (
    <div className="vmap" data-lit={lit || undefined} aria-hidden="true">
      <img className="vmap-land" src="/enterprise/apac-dots.svg" alt="" width="390" height="440" />
      {Object.entries(pins).map(([country, [flag, x, y]], n) => (
        <span key={country} data-on={!lit || lit === country || undefined} style={{ left: x + '%', top: y + '%', animationDelay: 120 + n * 90 + 'ms' }}>
          <img src={`/flags/${flag}.svg`} alt="" width="40" height="30" />
        </span>
      ))}
    </div>
  );
}
