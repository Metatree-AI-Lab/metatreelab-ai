import { useEffect, useRef, useState } from 'react';
import { sharedVpnRegions } from '../../data/enterprise';
import type { PlanId } from './api';
import { Delay, Flag, ThroughVpn, useDelays } from './Countries';
import { errorText } from './errors';
import { countryOf } from './speed';
import { day, vpnCity, vpnRegion } from './text';
import type { Tools } from './types';
import { Badge, Copy, Facts, useLang } from './ui';
import { linkCountry, named } from './vless';

const PROTOCOL = 'VLESS + REALITY';
type Server = { id: string; country?: string; link: string };

/** Kept on this page only: never in storage, and the QR code is drawn here. */
export default function Access({ plan, validUntil, tools }: { plan: PlanId; /** Only an administrator is told. */ validUntil?: string; tools: Tools }) {
  const { lang, t } = useLang();
  const { request } = tools;
  const path = `/business/${plan}/access`;
  const [servers, setServers] = useState<Server[]>([]);
  /** Known before the links are, so the delays are measured once. */
  const [countries, setCountries] = useState<string[]>([]);
  const [chosen, setChosen] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'closed'>('loading');
  const [problem, setProblem] = useState<unknown>();
  const run = useRef(0);
  const code = useRef<HTMLElement>(null);
  const delays = useDelays(request, countries);

  /** One request per country, one after the other: the first one may still have to create the account. */
  async function load(again = false) {
    const mine = ++run.current;
    const current = () => mine === run.current;
    setState('loading');
    setProblem(undefined);
    let failure: unknown;
    try {
      const access = await request<{ authorized: boolean; region?: string | null; regions?: string[] }>(path);
      if (!current()) return;
      if (!access.authorized) return setState('closed');
      const order = (one: string) => sharedVpnRegions.findIndex(country => country === countryOf(one));
      const regions = [...access.regions ?? []].sort((a, b) => order(a) - order(b));
      setCountries(regions.length ? regions : access.region ? [access.region] : []);
      // A dedicated plan has one server and no list of countries.
      const found: Server[] = [];
      for (const region of regions.length ? regions : [undefined]) {
        try {
          const { credential } = await request<{ credential: string }>(path + (again ? '/reissue' : ''), 'POST', region ? { region } : undefined);
          again = false;
          if (!current()) return;
          found.push({ id: region ?? 'own', country: linkCountry(credential, region ?? access.region), link: credential });
          setServers([...found]);
        } catch (error) {
          failure = error;
          if (again) break;
        }
      }
    } catch (error) { failure = error; }
    if (!current()) return;
    setProblem(failure);
    setState('ready');
  }
  useEffect(() => {
    setServers([]);
    void load();
    return () => { run.current++; };
  }, [request, path]);

  async function renew() {
    if (!await tools.ask({
      title: t('重新生成二维码？', 'Create new QR codes?'),
      body: t('旧的二维码和链接马上失效，已经装好的设备都要重新扫码。', 'The old QR codes and links stop working at once. Scan the new one on every device.'),
      action: t('重新生成', 'Create new ones'),
    })) return;
    setServers([]);
    await load(true);
  }

  if (state === 'closed') return <p role="status">{t('还没准备好，过一分钟重新打开这个页面。', 'This is not ready yet. Open this page again in a minute.')}</p>;
  const name = (server: Server) => server.country ? vpnRegion(server.country, lang) : t('你的服务器', 'Your server');
  const shown = servers.find(server => server.id === chosen) ?? servers.find(server => server.country === delays.best) ?? servers[0];
  const failed = problem !== undefined && <p className="mp-warn" role="alert">{servers.length ? t('有的国家暂时没取到。', 'Some countries could not be loaded.') : errorText(problem as Error, t)} <button type="button" className="mp-link" onClick={() => void load()}>{t('再试一次', 'Try again')}</button></p>;
  if (!shown) return failed || <p role="status">{t('正在准备你的二维码…', 'Preparing your QR codes…')}</p>;
  const link = named(shown.link, shown.country, lang);
  const show = (id: string) => {
    setChosen(id);
    code.current?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  return <>
    <div className="mp-vless">
      <figure ref={code}>
        <QrCode value={link} label={t(`${name(shown)}的二维码`, `QR code for ${name(shown)}`)} />
        <figcaption>{shown.country && <Flag country={shown.country} />}<span>{name(shown)} · {PROTOCOL}</span></figcaption>
      </figure>
      {servers.length > 1 && <div className="mp-vless-pick" role="group" aria-label={t('选国家', 'Choose a country')}>{servers.map(server => <button key={server.id} type="button" aria-pressed={server === shown} onClick={() => setChosen(server.id)}>{server.country && <Flag country={server.country} />}<span>{name(server)}</span>{server.country && <Delay country={server.country} delays={delays} />}</button>)}</div>}
      <div className="mp-vless-facts">
        <Facts rows={[
          [t('状态', 'Status'), <Badge good>{t('活跃', 'Active')}</Badge>],
          ...(validUntil ? [[t('到期日', 'End date'), day(validUntil, lang)] as [string, string]] : []),
          [t('协议', 'Protocol'), PROTOCOL],
        ]} />
        <div className="mp-actions-left">
          <Copy key={link} text={link} label={t('复制链接', 'Copy link')} />
          <a className="mp-button" href={link}>{t('在 VPN 应用里打开', 'Open in VPN app')}</a>
          <a className="mp-button" download="metatree-vpn.txt" href={'data:text/plain;charset=utf-8,' + encodeURIComponent(link)}>{t('下载', 'Download')}</a>
        </div>
        <p className="mp-small">{t('只给你自己用，不要转发给别人。', 'This is for you only. Do not pass it on.')}{plan === 'light-vpn' && t('下次续费时可以换国家。', ' You can change the country at the next renewal.')}</p>
      </div>
    </div>
    <ThroughVpn delays={delays} />
    <h3>{servers.length > 1 ? t('全部国家', 'All countries') : t('你的链接', 'Your link')}</h3>
    <ul className="mp-vless-list">{servers.map(server => {
      const own = named(server.link, server.country, lang);
      return <li key={server.id}>
        {server.country && <Flag country={server.country} />}
        <span><b>{name(server)}{server.country && vpnCity(server.country, lang) && ` ${vpnCity(server.country, lang)}`} · {PROTOCOL}</b>{server.country && <Delay country={server.country} delays={delays} />}<code>{own}</code></span>
        <div role="group" aria-label={name(server)}>
          <button type="button" className="mp-button" onClick={() => show(server.id)}>{t('看二维码', 'QR code')}</button>
          <Copy text={own} label={t('复制', 'Copy')} />
        </div>
      </li>;
    })}</ul>
    {state === 'loading' && <p role="status">{t('正在读取其他国家…', 'Loading the other countries…')}</p>}
    {failed}
    <h3>{t('怎么装', 'How to set it up')}</h3>
    <Install many={servers.length > 1} />
    <p className="mp-small">{t('哪天连不上了，回这里重新扫码，或者重新复制链接。二维码泄露了，或者想让旧设备失效？', 'If it stops connecting, come back and scan the code or copy the link again. Has a code leaked, or should an old device stop working?')} <button type="button" className="mp-link" disabled={tools.busy || state === 'loading'} onClick={() => void renew()}>{t('重新生成', 'Create new ones')}</button></p>
  </>;
}

const systems = [
  { id: 'ios', name: 'iPhone / iPad', phone: true, href: 'https://apps.apple.com/us/app/hiddify-proxy-vpn/id6596777532' },
  { id: 'android', name: 'Android', phone: true, href: 'https://github.com/hiddify/hiddify-app/releases' },
  { id: 'mac', name: 'Mac', phone: false, href: 'https://github.com/hiddify/hiddify-app/releases' },
  { id: 'windows', name: 'Windows', phone: false, href: 'https://github.com/hiddify/hiddify-app/releases' },
];
function here() {
  const agent = navigator.userAgent;
  return /iPhone|iPad/.test(agent) ? 'ios' : /Android/.test(agent) ? 'android' : /Windows/.test(agent) ? 'windows' : 'mac';
}
/** The steps for one system, starting with the one this page is open on. */
function Install({ many }: { many: boolean }) {
  const { t } = useLang();
  const [chosen, setChosen] = useState(here);
  const system = systems.find(one => one.id === chosen)!;
  return <div className="mp-install">
    <div className="mp-tabs">{systems.map(one => <button key={one.id} type="button" aria-pressed={one.id === chosen} onClick={() => setChosen(one.id)}>{one.name}</button>)}</div>
    <ol>
      <li>{t(`在 ${system.name} 上安装 Hiddify：`, `Install Hiddify on your ${system.name}: `)}<a className="mp-link" href={system.href} target="_blank" rel="noopener">{system.id === 'ios' ? 'App Store' : t('下载', 'Download')}</a></li>
      <li>{system.phone ? t('打开 Hiddify，点加号，扫上面的二维码。就在这台手机上看的话，点“复制链接”，再选“从剪贴板添加”。', 'Open Hiddify, tap plus and scan the QR code above. If you are reading this on the same phone, tap “Copy link” and choose “Add from clipboard”.') : t('点“复制链接”，打开 Hiddify，点加号，选“从剪贴板添加”。', 'Choose “Copy link”, open Hiddify, choose plus, then “Add from clipboard”.')}</li>
      <li>{t('点连接，并允许添加 VPN 配置。', 'Connect, and allow the app to add a VPN.')}{many && t('要用别的国家，把那个国家的也加一次。', ' For another country, add that one in the same way.')}</li>
    </ol>
  </div>;
}

function QrCode({ value, label }: { value: string; label: string }) {
  const { t } = useLang();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    // Drawn at twice its size on the page, so it stays sharp on phones.
    import('qrcode').then(({ default: qr }) => qr.toCanvas(canvas.current, value, { width: 600, margin: 3 })).then(() => {
      canvas.current?.removeAttribute('style');
      setFailed(false);
    }).catch(() => setFailed(true));
  }, [value]);
  return <>
    <canvas ref={canvas} role="img" aria-label={label} hidden={failed} />
    {failed && <p>{t('二维码没有生成，请用“复制链接”。', 'The QR code could not be made. Use “Copy link” instead.')}</p>}
  </>;
}
