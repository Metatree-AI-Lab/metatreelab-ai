import { useCallback, useEffect, useState } from 'react';
import { sharedVpnRegions } from '../../data/enterprise';
import { Flag } from './Countries';
import { errorText } from './errors';
import { countryOf, latencyText, latencyTo, nodeName, quickest, type Latencies, type Speed } from './speed';
import { vpnRegion } from './text';
import type { Tools } from './types';
import { Badge, Card, useLang } from './ui';

/** How far each country's VPN servers are from here. Measured in this browser and shown only here. */
export default function SpeedView({ tools: { request, go } }: { tools: Pick<Tools, 'request' | 'go'> }) {
  const { lang, t } = useLang();
  const [data, setData] = useState<Speed>();
  const [latencies, setLatencies] = useState<Latencies>({});
  const [state, setState] = useState<'new' | 'testing' | 'done'>('new');
  const [problem, setProblem] = useState('');
  const load = useCallback(async () => { const next = await request<Speed>('/business/speed'); setData(next); return next; }, [request]);
  const show = useCallback(() => { setProblem(''); load().catch(error => setProblem(errorText(error, t))); }, [load]);
  useEffect(() => {
    show();
    // People switch the VPN off in another window and come back.
    const back = () => { if (!document.hidden) void load().catch(() => {}); };
    document.addEventListener('visibilitychange', back);
    addEventListener('focus', back);
    addEventListener('online', back);
    return () => {
      document.removeEventListener('visibilitychange', back);
      removeEventListener('focus', back);
      removeEventListener('online', back);
    };
  }, [show, load]);

  const own = data?.nodes.filter(node => node.kind === 'dedicated') ?? [];
  const testing = state === 'testing';
  const best = state === 'done' ? quickest(latencies) : null;
  const slowest = Math.max(1, ...Object.values(latencies).map(value => value ?? 0));
  async function test() {
    setState('testing');
    setLatencies({});
    setProblem('');
    try {
      // Through the VPN every country would be measured from the VPN server instead of from here.
      if ((await load()).node) return setState('new');
      const countries = [...new Set<string>([...sharedVpnRegions, ...own.map(node => countryOf(node.region))])];
      await Promise.all(countries.map(async country => {
        const value = await latencyTo(country);
        setLatencies(known => ({ ...known, [country]: value }));
      }));
      setState('done');
    } catch (error) { setState('new'); setProblem(errorText(error, t)); }
  }
  const row = (key: string, country: string, name: string, note: string) => {
    const value = latencies[country];
    const picked = !note && country === best;
    return (
      <li key={key} className={picked ? 'mp-best' : undefined}>
        <span className="mp-speed-name"><Flag country={country} /><b>{name}</b>{note && <small>{note}</small>}{picked && <Badge good>{t('推荐', 'Best for you')}</Badge>}</span>
        <span className="mp-speed-bar" aria-hidden="true">{value != null && <i style={{ width: `${Math.max(4, (value / slowest) * 100)}%` }} />}</span>
        <span className="mp-speed-value">{value !== undefined ? latencyText(value, t) : testing ? t('正在测…', 'Testing…') : '—'}</span>
      </li>
    );
  };
  return (
    <div className="mp-grid">
      <Card wide title={t('哪个国家最快？', 'Which country is fastest?')}>
        {problem && <p role="alert" className="mp-error">{problem} {!data && <button type="button" className="mp-link" onClick={show}>{t('重试', 'Try again')}</button>}</p>}
        {data?.node ? <p className="mp-warn">{t(`你正连着${nodeName(data.node, lang)} VPN，先断开，再回来测。`, `You are connected to the VPN in ${nodeName(data.node, lang)}. Disconnect it, then come back and test.`)}</p>
          : <p>{t('点一下，几秒就知道。毫秒越小，反应越快。', 'One click and a few seconds. Fewer milliseconds means a quicker response.')}</p>}
        <button type="button" className="mp-button mp-main" disabled={!data || testing || Boolean(data.node)} onClick={() => void test()}>{testing ? t('正在测…', 'Testing…') : state === 'done' ? t('再测一次', 'Test again') : t('开始测速', 'Start test')}</button>
        <ul className="mp-speed" aria-live="polite" aria-busy={testing}>
          {sharedVpnRegions.map(country => row(country, country, vpnRegion(country, lang), ''))}
          {own.map(node => row('own ' + node.region, countryOf(node.region), nodeName(node, lang), t('公司的独立服务器', 'Your company’s own server')))}
        </ul>
        {best && <p>{t(`推荐选${vpnRegion(best, lang)}。`, `We suggest ${vpnRegion(best, lang)}. `)}<button type="button" className="mp-link" onClick={() => go({ view: 'vpn' })}>{t('去 VPN 页选国家', 'Choose it on the VPN page')} →</button></p>}
        <p className="mp-small">{t('测的是你到各国 VPN 机房的延迟，不是下载速度。测一次用不到 1 MB 流量。', 'This is the delay between you and the data centre of each country’s VPN, not the download speed. One test uses less than 1 MB.')}</p>
      </Card>
    </div>
  );
}
