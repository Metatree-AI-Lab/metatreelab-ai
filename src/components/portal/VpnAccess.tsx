import { useEffect, useRef, useState, type ReactNode } from 'react';
import { sharedVpnRegions } from '../../data/enterprise';
import type { PlanId } from './api';
import Countries, { Flag } from './Countries';
import { countryOf } from './speed';
import { vpnRegion } from './text';
import type { Tools } from './types';
import { Copy, useLang } from './ui';

/** Kept on this page only: never in storage, and the QR code is drawn here. */
export default function Access({ plan, tools }: { plan: PlanId; tools: Tools }) {
  const { lang, t } = useLang();
  const path = `/business/${plan}/access`;
  const [available, setAvailable] = useState<boolean>();
  /** Countries of a shared plan; empty for a dedicated one, which has a single server. */
  const [regions, setRegions] = useState<string[]>([]);
  const [region, setRegion] = useState('');
  const [config, setConfig] = useState<Issued>();
  useEffect(() => {
    tools.request<{ authorized: boolean; region?: string | null; regions?: string[] }>(path).then(access => {
      const order = (one: string) => sharedVpnRegions.findIndex(country => country === countryOf(one));
      const open = [...access.regions ?? []].sort((a, b) => order(a) - order(b));
      setRegions(open);
      setRegion(open.includes(access.region ?? '') ? access.region! : open[0] ?? '');
      setAvailable(access.authorized);
    }, () => setAvailable(false));
  }, [tools.request, path]);

  async function issue(again: boolean) {
    if (again && !await tools.ask({
      title: t('重新生成配置？', 'Create a new configuration?'),
      body: t('旧配置马上失效，已经装好的设备都要重新导入。', 'The old one stops working at once. Import the new one on every device.'),
      action: t('重新生成', 'Create new one'),
    })) return;
    await tools.act(async () => {
      setConfig(undefined);
      setConfig(await tools.request<Issued>(path + (again ? '/reissue' : ''), 'POST', region ? { region } : undefined));
    });
  }
  if (!available) return <p role="status">{available === undefined ? t('正在读取…', 'Loading…') : t('配置还没准备好，过一分钟重新打开这个页面。', 'The configuration is not ready yet. Open this page again in a minute.')}</p>;
  /** The account stays the same, so nothing that is already set up stops working. */
  async function change(next: string) {
    const before = region;
    setRegion(next);
    if (config && !await tools.act(async () => setConfig(await tools.request<Issued>(path, 'POST', { region: next })))) setRegion(before);
  }
  return <>
    {regions.length === 1 && <p className="mp-fixed"><Flag country={countryOf(region)} /><span><b>{vpnRegion(countryOf(region), lang)}</b> {t('下次续费时可以换国家。', 'You can change the country at the next renewal.')}</span></p>}
    {regions.length > 1 && <>
      <p>{t('选一个国家，随时可以换。', 'Choose a country. You can switch at any time.')}</p>
      <Countries tools={tools} regions={regions} value={region} change={next => void change(next)} disabled={tools.busy} />
    </>}
    {!config && <button type="button" className="mp-button mp-main mp-big" disabled={tools.busy} onClick={() => issue(false)}>{region ? t(`连接${vpnRegion(countryOf(region), lang)}`, `Connect to ${vpnRegion(countryOf(region), lang)}`) : t('获取我的配置', 'Get my configuration')}</button>}
    {config && <>
      <p>{t('这份配置只给你自己用，不要转发给别人。', 'This is for you only. Do not pass it on.')}</p>
      {config.subscription ? <>
        <p>{regions.length > 1
          ? t('用这个链接导入一次就行。所有国家都在里面，在 VPN 应用里直接选。以后换服务器，点更新就能拿到新地址。', 'Import this link once. It has every country, and you choose one in your VPN app. When a server changes, update it there to get the new address.')
          : t('用这个链接导入一次就行。以后换服务器，在 VPN 应用里点更新就能拿到新地址。', 'Import this link once. When a server changes, update it in your VPN app to get the new address.')}</p>
        <Import link={config.subscription} open={'hiddify://import/' + config.subscription} openLabel={t('在 Hiddify 里打开', 'Open in Hiddify')} />
        <details>
          <summary>{region ? t(`应用不支持更新链接？只导入${vpnRegion(region, lang)}这一台`, `Your app cannot update a link? Import only ${vpnRegion(region, lang)}`) : t('应用不支持更新链接？只导入这一台服务器', 'Your app cannot update a link? Import this one server')}</summary>
          <p>{t('换服务器后，用这种方式导入的要回来重新获取。', 'If the server changes, come back and get a new one.')}</p>
          <Single link={config.credential} />
        </details>
      </> : <Single link={config.credential} />}
      <p className="mp-small">{t('配置泄露了，或者换了设备想让旧的失效？', 'Has it leaked, or should an old device stop working?')} <button type="button" className="mp-link" disabled={tools.busy} onClick={() => issue(true)}>{t('重新生成', 'Create new one')}</button></p>
    </>}
  </>;
}

/** `subscription` stays the same when a server changes. Older backends do not send it. */
type Issued = { credential: string; subscription?: string };

function Single({ link }: { link: string }) {
  const { t } = useLang();
  // Only links that VPN apps understand get the import steps.
  const importable = /^(vless|ss|ssconf):\/\//.test(link);
  return <Import link={link} open={importable ? link : undefined} openLabel={t('在 VPN 应用里打开', 'Open in VPN app')}>
    <a className="mp-button" download="metatree-vpn.txt" href={'data:text/plain;charset=utf-8,' + encodeURIComponent(link)}>{t('下载配置', 'Download')}</a>
  </Import>;
}

function Import({ link, open, openLabel, children }: { link: string; open?: string; openLabel: string; children?: ReactNode }) {
  const { t } = useLang();
  return <>
    <pre>{link}</pre>
    <div className="mp-actions-left">
      <Copy text={link} label={t('复制配置', 'Copy')} />
      {children}
      {open && <a className="mp-button" href={open}>{openLabel}</a>}
    </div>
    <div className="mp-qr">
      <QrCode key={link} value={link} label={t('VPN 配置二维码', 'QR code of your VPN configuration')} />
      {open && <Install />}
    </div>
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
function Install() {
  const { t } = useLang();
  const [chosen, setChosen] = useState(here);
  const system = systems.find(one => one.id === chosen)!;
  return <div className="mp-install">
    <div className="mp-tabs">{systems.map(one => <button key={one.id} type="button" aria-pressed={one.id === chosen} onClick={() => setChosen(one.id)}>{one.name}</button>)}</div>
    <ol>
      <li>{t(`在 ${system.name} 上安装 Hiddify：`, `Install Hiddify on your ${system.name}: `)}<a className="mp-link" href={system.href} target="_blank" rel="noopener">{system.id === 'ios' ? 'App Store' : t('下载', 'Download')}</a></li>
      <li>{system.phone ? t('打开 Hiddify，点加号扫这个码；就在这台手机上看的话，复制链接，选“从剪贴板添加”。', 'Open Hiddify, tap plus and scan this code. If you are reading this on the same phone, copy the link and choose “Add from clipboard”.') : t('复制链接，打开 Hiddify，点加号，选“从剪贴板添加”。', 'Copy the link, open Hiddify, choose plus, then “Add from clipboard”.')}</li>
      <li>{t('点连接，并允许添加 VPN 配置。', 'Connect, and allow the app to add a VPN.')}</li>
    </ol>
  </div>;
}

function QrCode({ value, label }: { value: string; label: string }) {
  const { t } = useLang();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    import('qrcode').then(({ default: qr }) => qr.toCanvas(canvas.current, value, { width: 208, margin: 2 })).then(() => setFailed(false), () => setFailed(true));
  }, [value]);
  return failed ? <p>{t('二维码没有生成，请用复制或下载。', 'The QR code could not be made. Copy or download it instead.')}</p> : <canvas ref={canvas} role="img" aria-label={label} />;
}
