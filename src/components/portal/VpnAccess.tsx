import { useEffect, useRef, useState } from 'react';
import { localizedHref } from '../../config/site';
import { LIGHT_VPN_TRAFFIC_GB, sharedVpnCountries, sharedVpnRegions } from '../../data/enterprise';
import { HIDDIFY_GUIDE_PATH, HIDDIFY_MIXED_PORT, hiddifyCommands, hiddifyDownloads, type HiddifyPlatform } from '../../data/hiddify';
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
          <a className="mp-button" download="metatree-vpn.txt" href={'data:text/plain;charset=utf-8,' + encodeURIComponent(link)}>{t('保存配置', 'Save config')}</a>
        </div>
        <HiddifyDownloads />
        <p className="mp-small">{t('只给你自己用，不要转发给别人。', 'This is for you only. Do not pass it on.')}{plan === 'light-vpn' && t(` 轻量版每付费月含 ${LIGHT_VPN_TRAFFIC_GB} GB 流量，下次续费时可以换国家。`, ` Light includes ${LIGHT_VPN_TRAFFIC_GB} GB per billing month, and you can change the country at the next renewal.`)}</p>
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
    <ol>
      <li>{t('用上面的下载入口安装 Hiddify（iPhone / iPad 需使用海外 Apple ID 在 App Store 下载；macOS 直装版未签名，如被拦截可在「系统设置 → 隐私与安全性」点「仍要打开」）。', 'Install Hiddify using the download link above (iPhone / iPad requires a non-mainland Apple ID in the App Store; on macOS, if Gatekeeper blocks the direct DMG, allow it in System Settings → Privacy & Security → Open Anyway).')}</li>
      <li>{t('在 Hiddify 里点加号，扫码导入。要在当前设备上导入，点“复制链接”，再在 Hiddify 里选“从剪贴板添加”。', 'In Hiddify, tap the plus sign and scan the QR code. To import on this device, copy the link and choose “Add from clipboard” in Hiddify.')}</li>
      <li>{t('点连接，并允许添加 VPN 配置。', 'Connect and allow Hiddify to add a VPN configuration.')}{servers.length > 1 && t(`建议把${sharedVpnCountries.zh} 4 个国家都导入备用，连上后测延迟选最快的。`, ` Import all 4 countries (${sharedVpnCountries.en}) as backups, then test latency to pick the fastest.`)}</li>
    </ol>
    <div className="mp-vpn-guide">
      <details className="mp-vpn-tip">
        <summary>{t('在终端里用 Claude Code / OpenCode / Codex，或 macOS 提示“已损坏”？', 'Using Claude Code / OpenCode / Codex in Terminal, or macOS says “damaged”?')}</summary>
        <div className="mp-vpn-tip-body">
          <p>{t('终端工具最省心：在 Hiddify 的 Settings → Config Options → Service Mode 选择 VPN（TUN 虚拟网卡模式）并重连。macOS 首次开启输入开机密码授权；Windows 请先彻底退出后右键“以管理员身份运行”再切 VPN。', 'Easiest for CLI tools: set Hiddify → Settings → Config Options → Service Mode to VPN (TUN mode) and reconnect. macOS asks for your login password once; on Windows, quit Hiddify first and Run as administrator.')}</p>
          <div className="mp-vpn-snippet">
            <div className="mp-vpn-snippet-bar">
              <span>{t(`不开 TUN 时 · macOS / Linux 终端代理（端口 ${HIDDIFY_MIXED_PORT}）`, `Without TUN · macOS / Linux terminal proxy (port ${HIDDIFY_MIXED_PORT})`)}</span>
              <Copy text={hiddifyCommands.unixSession} label={t('复制命令', 'Copy')} />
            </div>
            <pre><code>{hiddifyCommands.unixSession}</code></pre>
          </div>
          <div className="mp-vpn-snippet">
            <div className="mp-vpn-snippet-bar">
              <span>{t(`不开 TUN 时 · Windows PowerShell 代理（端口 ${HIDDIFY_MIXED_PORT}）`, `Without TUN · Windows PowerShell proxy (port ${HIDDIFY_MIXED_PORT})`)}</span>
              <Copy text={hiddifyCommands.pwshSet} label={t('复制命令', 'Copy')} />
            </div>
            <pre><code>{hiddifyCommands.pwshSet}</code></pre>
          </div>
          <div className="mp-vpn-snippet">
            <div className="mp-vpn-snippet-bar">
              <span>{t('macOS 提示“已损坏，无法打开” · 终端一行放行', 'macOS “is damaged” warning · 1-line Terminal fix')}</span>
              <Copy text={hiddifyCommands.macGatekeeper} label={t('复制命令', 'Copy')} />
            </div>
            <pre><code>{hiddifyCommands.macGatekeeper}</code></pre>
          </div>
        </div>
      </details>
      <div className="mp-actions-left">
        <a className="mp-button" href={localizedHref(HIDDIFY_GUIDE_PATH, lang)} target="_blank" rel="noopener noreferrer">
          {t('查看完整配置、终端代理与回国排障指引 →', 'Full setup, terminal proxy & travel troubleshooting guide →')}
        </a>
      </div>
    </div>
    <p className="mp-small">{t('哪天连不上了，回这里重新扫码，或者重新复制链接。二维码泄露了，或者想让旧设备失效？', 'If it stops connecting, come back and scan the code or copy the link again. Has a code leaked, or should an old device stop working?')} <button type="button" className="mp-link" disabled={tools.busy || state === 'loading'} onClick={() => void renew()}>{t('重新生成', 'Create new ones')}</button></p>
  </>;
}

function currentSystem(): HiddifyPlatform | undefined {
  const { userAgent, maxTouchPoints } = navigator;
  if (/iPhone|iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(userAgent)) return 'android';
  if (/Windows/.test(userAgent)) return 'windows';
  if (/Macintosh/.test(userAgent)) return 'mac';
}

function HiddifyDownloads() {
  const { t } = useLang();
  const platform = currentSystem();
  const current = hiddifyDownloads.find(system => system.id === platform);
  return <div className="mp-vpn-downloads">
    {current && <a className="mp-link" href={current.href} target="_blank" rel="noopener noreferrer">
      {current.isStore ? t('在 App Store 获取 Hiddify', 'Get Hiddify on the App Store') : t(`下载 Hiddify 6 Beta（${current.name}）`, `Download Hiddify 6 Beta for ${current.name}`)}
    </a>}
    <details>
      <summary>{current ? t('其他系统', 'Other systems') : t('选择系统下载 Hiddify', 'Choose a system to download Hiddify')}</summary>
      <ul>{hiddifyDownloads.filter(system => system !== current).map(system => <li key={system.id}>
        <a className="mp-link" href={system.href} target="_blank" rel="noopener noreferrer">{system.name}{system.isStore ? ' · App Store' : ' · 6 Beta'}</a>
      </li>)}</ul>
    </details>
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
