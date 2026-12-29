import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { PlanId } from './api';
import type { Tools } from './types';
import { Copy, Facts, None, useLang } from './ui';

/** Kept on this page only: never in storage, and the QR code is drawn here. */
export default function Access({ plan, tools }: { plan: PlanId; tools: Tools }) {
  const { t } = useLang();
  const path = `/business/${plan}/access`;
  const [available, setAvailable] = useState<boolean>();
  const [config, setConfig] = useState<Issued>();
  useEffect(() => {
    tools.request<{ authorized: boolean }>(path).then(access => setAvailable(access.authorized), () => setAvailable(false));
  }, [tools.request, path]);

  async function issue(again: boolean) {
    if (again && !await tools.ask({
      title: t('重新生成配置？', 'Create a new configuration?'),
      body: t('旧配置马上失效，已经装好的设备都要重新导入。', 'The old one stops working at once. Import the new one on every device.'),
      action: t('重新生成', 'Create new one'),
    })) return;
    await tools.act(async () => {
      setConfig(undefined);
      setConfig(await tools.request<Issued>(path + (again ? '/reissue' : ''), 'POST'));
    });
  }
  if (!available) return <Facts rows={[[t('VPN 配置', 'VPN configuration'), available === undefined ? t('正在读取…', 'Loading…') : <None />]]} />;
  return <>
    <div className="mp-actions-left">
      {!config && <button type="button" className="mp-button mp-main" disabled={tools.busy} onClick={() => issue(false)}>{t('获取我的配置', 'Get my configuration')}</button>}
      <button type="button" className="mp-button" disabled={tools.busy} onClick={() => issue(true)}>{t('重新生成', 'Create new one')}</button>
    </div>
    {config && <>
      <p>{t('这份配置只给你自己用，不要转发给别人。', 'This is for you only. Do not pass it on.')}</p>
      {config.subscription ? <>
        <p>{t('用这个链接导入一次就行。以后换服务器，在 VPN 应用里点更新就能拿到新地址。', 'Import this link once. When a server changes, update it in your VPN app to get the new address.')}</p>
        <Import link={config.subscription} open={'hiddify://import/' + config.subscription} openLabel={t('在 Hiddify 里打开', 'Open in Hiddify')} />
        <details>
          <summary>{t('应用不支持更新链接？只导入这一台服务器', 'Your app cannot update a link? Import this one server')}</summary>
          <p>{t('换服务器后，用这种方式导入的要回来重新获取。', 'If the server changes, come back and get a new one.')}</p>
          <Single link={config.credential} />
        </details>
      </> : <Single link={config.credential} />}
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
      {open && <ol>
        <li>{t('安装 Hiddify：', 'Install Hiddify: ')}<a className="mp-link" href="https://apps.apple.com/us/app/hiddify-proxy-vpn/id6596777532" target="_blank" rel="noopener">iPhone / iPad</a>{t('，', ', ')}<a className="mp-link" href="https://github.com/hiddify/hiddify-app/releases" target="_blank" rel="noopener">Android / Mac / Windows</a></li>
        <li>{t('手机扫码，或复制配置后选“从剪贴板添加”。', 'Scan the code on a phone, or copy the configuration and choose “Add from clipboard”.')}</li>
        <li>{t('点连接，并允许添加 VPN 配置。', 'Connect, and allow the app to add a VPN.')}</li>
      </ol>}
    </div>
  </>;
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
