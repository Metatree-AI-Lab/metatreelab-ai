import { useState, type SubmitEvent } from 'react';
import { ApiError, type MacAccess, type MacCheck, type MacConnection, type MacRun, type Macs, type MacSharing } from './api';
import DesktopNotes from './DesktopNotes';
import { dateTime } from './text';
import type { Tools } from './types';
import { appleTerms, Copy, Facts, None, useLang } from './ui';

type Props = { run: MacRun; macs: Macs; tools: Tools };

/** What a running Mac offers: the ways to connect, and the automatic shutdown. */
export default function MacConnect({ run, macs, tools }: Props) {
  return <>
    <Connection run={run} macs={macs} tools={tools} />
    {run.status && <AutoStop run={run} tools={tools} />}
  </>;
}

function Connection({ run, macs, tools }: Props) {
  const { lang, t } = useLang();
  const [connection, setConnection] = useState<MacConnection>();
  const [sharing, setSharing] = useState<MacSharing>();
  const [found, setFound] = useState('');
  const { access } = macs;
  const path = `/business/cloud-macs/${run.id}`;
  if (!access || !run.status) return <Facts rows={[[t('连接方式', 'How to connect'), <None />]]} />;

  async function agree() {
    if (await tools.ask({ title: t('连接前请确认', 'Before you connect'), body: '', agree: appleTerms(t), action: t('同意', 'Agree') }))
      await tools.act(() => tools.request('/business/cloud-macs/terms', 'POST', { version: access!.terms.version }));
  }
  async function openDesktop() {
    // Opened during the click, or the browser would block it as a pop-up.
    const tab = window.open('', '_blank');
    if (tab) tab.opener = null;
    const opened = await tools.act(async () => {
      const { url } = await tools.request<{ url: string }>(path + '/desktop', 'POST');
      if (new URL(url).protocol !== 'https:') throw new Error('Unexpected desktop address');
      if (tab) tab.location.href = url;
      else location.assign(url);
    });
    if (opened) return setFound('');
    tab?.close();
    void check();
  }
  /** Tells our fault from the customer's own network. */
  async function check() {
    setFound(t('正在检查…', 'Checking…'));
    const unknown = t('这次没有查出原因，请过一会儿再点“重新连接”。', 'The cause could not be found. Choose Reconnect again shortly.');
    try {
      const { machine, gateway, gatewayUrl } = await tools.request<MacCheck>(path + '/check');
      const reached = await fetch(gatewayUrl, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(8000) }).then(response => response.ok, () => false);
      setFound(machine === 'starting' ? t('机器还在开机，请等它准备好。', 'The Mac is still starting. Wait until it is ready.')
        : machine === 'paused' || machine === 'stopped' ? t('这台 Mac 已经暂停或关机，请刷新页面查看。', 'This Mac is paused or shut down. Refresh the page to see it.')
        : machine === 'unreachable' ? t('这台 Mac 没有响应，是我们这边的问题，故障期间不扣小时数。请过几分钟再点“重新连接”。', 'This Mac is not responding. The fault is ours, and no hours are taken for it. Choose Reconnect in a few minutes.')
        : gateway === 'unreachable' ? t('连接网关出了故障，是我们这边的问题，故障期间不扣小时数。请过几分钟再点“重新连接”。', 'The connection gateway has a fault. It is ours, and no hours are taken for it. Choose Reconnect in a few minutes.')
        : !reached ? t('机器和网关都正常，是你现在的网络连不上网关。请换个网络，或者关掉 VPN、公司代理后再试。', 'The Mac and the gateway are fine, but your network cannot reach the gateway. Try another network, or turn off your VPN or company proxy.')
        : t('机器、网关和你的网络都正常，请点“重新连接”。', 'The Mac, the gateway and your network are all fine. Choose Reconnect.'));
    } catch (error) {
      setFound(error instanceof ApiError && error.status === 0 ? t('你的网络现在连不上我们的服务，请检查网络后再试。', 'Your network cannot reach our service right now. Check it and try again.') : unknown);
    }
  }
  const share = () => tools.act(async () => setSharing(await tools.request<MacSharing>(path + '/screen-sharing', 'POST')));
  const load = () => tools.act(async () => setConnection(await tools.request<MacConnection>(path + '/connection')));
  async function reset() {
    if (await tools.ask({ title: t('重置密码？', 'Reset the password?'), body: t('旧密码马上失效，正在连接的屏幕共享会断开。', 'The old password stops working at once, and open screen sharing is disconnected.'), action: t('重置密码', 'Reset password') }))
      await tools.act(async () => { await tools.request(path + '/password', 'POST'); setSharing(undefined); }, t('密码已重置，旧密码不能再用。要用屏幕共享请重新获取命令。', 'The password has been reset and the old one no longer works. Get a new command for Screen Sharing.'));
  }
  return (
    <section className="mp-connect" aria-label={t('连接这台 Mac', 'Connect to this Mac')}>
      <h3>{t('连接这台 Mac', 'Connect to this Mac')}</h3>
      {!access.terms.accepted ? <button type="button" className="mp-button mp-main" disabled={tools.busy} onClick={agree}>{t('同意 Apple 条款后连接', 'Agree to the Apple terms to connect')}</button> : <>
        <div>
          <button type="button" className="mp-button mp-main" disabled={tools.busy} onClick={openDesktop}>{t('打开桌面', 'Open desktop')}</button>
          <DesktopNotes />
          <button type="button" className="mp-link" disabled={tools.busy} onClick={check}>{t('连不上？检查原因', 'Cannot connect? Find out why')}</button>
          <div role="status">{found && <p>{found} <button type="button" className="mp-link" disabled={tools.busy} onClick={openDesktop}>{t('重新连接', 'Reconnect')} →</button></p>}</div>
        </div>
        <details>
          <summary>{t('用屏幕共享连接（你自己也用 Mac）', 'Connect with Screen Sharing (from your own Mac)')}</summary>
          {!sharing ? <button type="button" className="mp-button" disabled={tools.busy} onClick={share}>{t('获取连接命令', 'Get the command')}</button> : <>
            <ol>
              <li>{t('打开“终端”，运行下面的命令，窗口不要关。', 'Open Terminal, run this command and keep the window open.')}<pre>{sharing.tunnel}</pre><Copy text={sharing.tunnel} label={t('复制命令', 'Copy command')} /></li>
              <li>{t('打开“屏幕共享”，输入 ', 'Open Screen Sharing and enter ')}<code>{sharing.address}</code></li>
              <li>{t(`账号填 ${sharing.username}，密码填：`, `Sign in as ${sharing.username} with this password:`)}<pre>{sharing.password}</pre><Copy text={sharing.password} label={t('复制密码', 'Copy password')} /></li>
            </ol>
            <p className="mp-small">{t(`命令只能用一次，${dateTime(sharing.expiresAt, lang)} 前有效。`, `The command works once, until ${dateTime(sharing.expiresAt, lang)}.`)}</p>
            <div className="mp-actions-left">
              <button type="button" className="mp-button" disabled={tools.busy} onClick={share}>{t('重新获取命令', 'Get a new command')}</button>
              <button type="button" className="mp-button" disabled={tools.busy} onClick={reset}>{t('重置密码', 'Reset password')}</button>
            </div>
          </>}
        </details>
        <details>
          <summary>{t('用 SSH 连接（开发人员、自动构建）', 'Connect with SSH (developers and automated builds)')}</summary>
          <SshKeys keys={access.keys} tools={tools} />
          {access.keys.length > 0 && (!connection ? <button type="button" className="mp-button" disabled={tools.busy} onClick={load}>{t('显示 SSH 命令', 'Show the SSH command')}</button> : <>
            <p>{t('运行这条命令连接。VS Code 远程开发和自动构建也用这个地址。', 'Run this command to connect. VS Code Remote and automated builds use the same address.')}</p>
            <pre>{connection.ssh}</pre><Copy text={connection.ssh} label={t('复制命令', 'Copy command')} />
          </>)}
        </details>
      </>}
    </section>
  );
}

function SshKeys({ keys, tools }: { keys: MacAccess['keys']; tools: Tools }) {
  const { t } = useLang();
  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const body = { name: String(data.get('name')).trim(), publicKey: String(data.get('key')).trim() };
    if (await tools.act(() => tools.request('/business/cloud-macs/keys', 'POST', body), t('公钥已保存。', 'Your public key has been saved.'))) form.reset();
  }
  return (
    <div className="mp-form">
      <p>{t(`我的公钥（${keys.length} 把）`, `My public keys (${keys.length})`)}</p>
      {!keys.length && <p>{t('第一次用要先保存你的公钥。', 'Save your public key first.')}</p>}
      <ul className="mp-list">{keys.map(key => <li key={key.id}><span><b>{key.name}</b><small className="mp-block">{key.fingerprint}</small></span>
        <button type="button" className="mp-button" disabled={tools.busy} aria-label={t('删除公钥 ', 'Delete key ') + key.name} onClick={() => tools.act(() => tools.request('/business/cloud-macs/keys/' + key.id, 'DELETE'), t('公钥已删除。', 'The key has been deleted.'))}>{t('删除', 'Delete')}</button></li>)}</ul>
      <form className="mp-form" onSubmit={save}>
        <label>{t('名称，例如“办公室电脑”', 'Name, such as “Office laptop”')}<input name="name" required maxLength={60} autoComplete="off" /></label>
        <label>{t('SSH 公钥', 'SSH public key')}<input name="key" required placeholder="ssh-ed25519 …" autoComplete="off" spellCheck={false} /></label>
        <button className="mp-button" disabled={tools.busy}>{t('保存公钥', 'Save public key')}</button>
      </form>
    </div>
  );
}

function AutoStop({ run, tools }: Pick<Props, 'run' | 'tools'>) {
  const { lang, t } = useLang();
  const at = run.status?.autoStopAt;
  const set = (at: string | null) => tools.act(
    () => tools.request(`/business/cloud-macs/${run.id}/auto-stop`, 'PUT', { at }),
    at ? t(`会在 ${dateTime(at, lang)} 自动关机。`, `The Mac will shut down at ${dateTime(at, lang)}.`) : t('已取消自动关机。', 'Automatic shutdown is off.'),
  );
  if (at) return (
    <p>{t('自动关机时间 ', 'Shuts down automatically at ')}{dateTime(at, lang)} <button type="button" className="mp-link" disabled={tools.busy} onClick={() => set(null)}>{t('取消', 'Cancel')}</button></p>
  );
  return (
    <form className="mp-form mp-inline" onSubmit={event => {
      event.preventDefault();
      const at = new Date(String(new FormData(event.currentTarget).get('at')));
      if (at.getTime() > Date.now()) void set(at.toISOString());
    }}>
      <label>{t('自动关机时间（防止忘关）', 'Automatic shutdown (in case you forget)')}<input type="datetime-local" name="at" required min={new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16)} /></label>
      <button className="mp-button" disabled={tools.busy}>{t('设定', 'Set')}</button>
    </form>
  );
}
