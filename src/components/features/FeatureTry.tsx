import { useId, useState, type ReactNode } from 'react';
import type { Locale } from '../../config/site';
import { LIGHT_VPN_PRICE, LIGHT_VPN_TRAFFIC_GB, officialPlans, proxyPay, proxyPayTiers, sharedVpnRegions, VPN_PRICE_FROM } from '../../data/enterprise';
import type { FeatureTry as Kind } from '../../data/features/types';
import { Badge, Card, Facts, Lang, useLang } from '../demo/ui';
import '../demo/demo.css';
import { Lang as PortalLang } from '../portal/ui';
import { vpnRegion } from '../portal/text';
import VpnConfigCode from '../portal/VpnConfigCode';
import { checkLink, type LinkProblem } from './link';
import { hostOf, wayOf, type Mode } from './route';
import './try.css';

const money = (value: number) => 'A$' + (Number.isInteger(value) ? value : value.toFixed(2));
/** example.com belongs to nobody, so this link leads nowhere. */
const placeholder = (region: string) => `vless://00000000-0000-4000-8000-000000000000@${region}.example.com:443?encryption=none&flow=xtls-rprx-vision&security=reality&sni=www.example.com&fp=chrome&pbk=${'A'.repeat(43)}&sid=00&type=tcp#${region}`;

export default function FeatureTry({ locale, kind, mode }: { locale: Locale; kind: Exclude<Kind, 'seats' | 'mac'>; mode?: Mode }) {
  const Show = parts[kind];
  return <Lang.Provider value={locale}><PortalLang.Provider value={locale}><div className="dm try"><Show mode={mode} /></div></PortalLang.Provider></Lang.Provider>;
}

function Options<V extends string | number>({ legend, value, options, change, packs }: { legend: string; value: V; options: [V, ReactNode][]; change: (value: V) => void; packs?: boolean }) {
  const name = useId();
  return <fieldset className="dm-choice"><legend>{legend}</legend>
    <div className={'dm-options' + (packs ? ' dm-packs' : '')}>
      {options.map(([id, text]) => <label key={id} className="dm-option"><input type="radio" name={name} checked={value === id} onChange={() => change(id)} /><span>{text}</span></label>)}
    </div>
  </fieldset>;
}

function CopyText({ text, label }: { text: string; label: string }) {
  const { t } = useLang();
  const [done, setDone] = useState<'yes' | 'no'>();
  return <>
    <button type="button" className="dm-button dm-main" onClick={() => void navigator.clipboard.writeText(text).then(() => setDone('yes'), () => setDone('no'))}>{done === 'yes' ? t('已复制', 'Copied') : label}</button>
    <span role="status" className="dm-small">{done === 'no' && t('没有复制成功，请选中文字自己复制。', 'Could not copy. Select the text and copy it yourself.')}</span>
  </>;
}

function LinkTry() {
  const { t } = useLang();
  const [text, setText] = useState('');
  const answer = checkLink(text);
  const problems: Record<LinkProblem, string> = {
    empty: t('粘贴一条链接，马上告诉你能不能用。', 'Paste a link to see whether it would work.'),
    subscription: t('这是网址或订阅链接。App 要的是 vless:// 开头的那一条。', 'This is a web or subscription link. The app needs one that starts with vless://.'),
    kind: t('开头不是 vless://，App 不支持这种链接。', 'It does not start with vless://, so the app does not support it.'),
    incomplete: t('链接不完整，可能少复制了一段。请重新复制整条。', 'The link is incomplete. A part may be missing, so copy all of it again.'),
    transport: t('这条链接的传输方式不是 TCP，App 不支持。', 'This link does not use TCP, which the app needs.'),
    reality: t('这条链接没有使用 Reality，或者缺少它的参数。', 'This link does not use Reality, or its settings are missing.'),
  };
  return <Card title={t('检查你的链接', 'Check your link')}>
    <div className="dm-form">
      <label className="try-wide">{t('VLESS 链接', 'VLESS link')}<textarea rows={3} value={text} spellCheck={false} autoComplete="off" onChange={event => setText(event.target.value)} placeholder="vless://…" /></label>
      <button type="button" className="dm-button" onClick={() => setText(placeholder('japan'))}>{t('填一条看看', 'Fill one in')}</button>
    </div>
    <p role="status" className={text && !answer.ok ? 'dm-warn' : undefined}>{answer.ok ? <><Badge good>{t('格式正确', 'Format is right')}</Badge> {t(`导入后显示为“${answer.name}”。能不能连上，要在 App 里连接时才知道。`, `It would be listed as “${answer.name}”. Whether it connects is only known in the app.`)}</> : problems[answer.problem]}</p>
    <p className="dm-small">{t('检查在你的浏览器里完成，链接不会发给任何人。', 'This is checked in your browser. The link is not sent to anyone.')}</p>
  </Card>;
}

function ConnectTry() {
  const { lang, t } = useLang();
  const [region, setRegion] = useState<string>('singapore');
  const [state, setState] = useState<'off' | 'busy' | 'on'>('off');
  const go = (next: string) => { setRegion(next); setState('busy'); setTimeout(() => setState('on'), 900); };
  const name = vpnRegion(region, lang);
  return <Card title={t('选国家，按连接', 'Choose a country and connect')} action={<Badge good={state === 'on'}>{{ off: t('未连接', 'Not connected'), busy: t('正在连接…', 'Connecting…'), on: t('已安全连接', 'Protected and connected') }[state]}</Badge>}>
    <Options legend={t('国家', 'Country')} value={region} packs options={sharedVpnRegions.map(id => [id as string, vpnRegion(id, lang)])} change={next => state === 'off' ? setRegion(next) : go(next)} />
    <button type="button" className={'dm-button' + (state === 'on' ? '' : ' dm-main')} disabled={state === 'busy'} onClick={() => state === 'on' ? setState('off') : go(region)}>{state === 'on' ? t('断开连接', 'Disconnect') : t('一键连接', 'Connect')}</button>
    <p role="status">{{
      off: t(`按下后，App 会连到${name}，并接管系统代理。`, `The app would connect to ${name} and set the system proxy.`),
      busy: t('先开隧道，再确认真的能传数据。', 'The tunnel opens first, then the app checks that data passes.'),
      on: t(`现在走${name}。连着的时候换国家，会自动重新连接。`, `You are on ${name}. Change country now and it reconnects by itself.`),
    }[state]}</p>
    <p className="dm-small">{t('这里只带你走一遍操作，不会改动你电脑的网络。', 'This walks you through the steps and does not change your computer’s network.')}</p>
  </Card>;
}

function RouteTry({ mode: first = 'smart' }: { mode?: Mode }) {
  const { t } = useLang();
  const [mode, setMode] = useState<Mode>(first);
  const [text, setText] = useState('claude.ai');
  const host = hostOf(text);
  const way = host && wayOf(host, mode);
  return <Card title={t('输入网址，看它走哪条路', 'Enter an address and see its route')}>
    <Options legend={t('模式', 'Mode')} value={mode} options={[['smart', t('智能分流', 'Smart routing')], ['travel', t('差旅强连', 'Travel mode')]]} change={setMode} />
    <div className="dm-form"><label className="try-wide">{t('网址', 'Address')}<input type="text" inputMode="url" autoCapitalize="none" spellCheck={false} value={text} onChange={event => setText(event.target.value)} /></label></div>
    <div className="dm-actions">{['claude.ai', 'github.com', 'baidu.com', '192.168.1.1'].map(one => <button key={one} type="button" className="dm-button" aria-pressed={text === one} onClick={() => setText(one)}>{one}</button>)}</div>
    <p role="status" className="try-answer">{!way ? t('请输入一个网址，比如 claude.ai。', 'Enter an address such as claude.ai.') : <>
      <Badge good={!way.direct}>{way.direct ? t('直接访问', 'Direct') : t('走 VPN', 'Through the VPN')}</Badge>{' '}
      {{
        lan: t('这是局域网地址，两种模式都直接访问。', 'A local network address goes direct in both modes.'),
        chinese: t('它在国内网站名单里，不绕路。', 'It is on the list of Chinese sites, so it does not take the long way.'),
        named: t('AI 和开发工具固定走 VPN。', 'AI and developer tools always use the VPN.'),
        all: t('差旅强连下，局域网以外的网站都走 VPN。', 'In travel mode every site outside the local network uses the VPN.'),
        other: t('默认走 VPN。App 还会核对完整名单和 IP，个别国内网站结果可能不同。', 'The VPN is the default. The app also checks the full list and the IP, so a few Chinese sites may differ.'),
      }[way.why]}</>}</p>
  </Card>;
}

const PORT = 12334;
const shells = {
  zsh: { name: 'macOS · zsh', on: `export HTTPS_PROXY=http://127.0.0.1:${PORT}\nexport HTTP_PROXY="$HTTPS_PROXY"\nexport https_proxy="$HTTPS_PROXY"\nexport http_proxy="$HTTP_PROXY"\nexport ALL_PROXY=socks5://127.0.0.1:${PORT}\nexport all_proxy="$ALL_PROXY"`, off: 'unset HTTP_PROXY HTTPS_PROXY ALL_PROXY http_proxy https_proxy all_proxy' },
  powershell: { name: 'Windows · PowerShell', on: `$env:HTTP_PROXY = "http://127.0.0.1:${PORT}"\n$env:HTTPS_PROXY = "http://127.0.0.1:${PORT}"\n$env:ALL_PROXY = "socks5://127.0.0.1:${PORT}"`, off: 'Remove-Item Env:HTTP_PROXY, Env:HTTPS_PROXY, Env:ALL_PROXY -ErrorAction SilentlyContinue' },
  cmd: { name: 'Windows · CMD', on: `set "HTTP_PROXY=http://127.0.0.1:${PORT}"\nset "HTTPS_PROXY=http://127.0.0.1:${PORT}"\nset "ALL_PROXY=socks5://127.0.0.1:${PORT}"`, off: 'set "HTTP_PROXY="\nset "HTTPS_PROXY="\nset "ALL_PROXY="' },
};
function TerminalTry() {
  const { t } = useLang();
  const [shell, setShell] = useState<keyof typeof shells>('zsh');
  const [job, setJob] = useState<'on' | 'off'>('on');
  const text = shells[shell][job];
  return <Card title={t('选终端，复制命令', 'Choose your shell and copy')}>
    <Options legend={t('终端', 'Shell')} value={shell} options={Object.entries(shells).map(([id, { name }]) => [id as keyof typeof shells, name])} change={setShell} />
    <div className="dm-tabs">
      <button type="button" aria-pressed={job === 'on'} onClick={() => setJob('on')}>{t('使用代理', 'Use the proxy')}</button>
      <button type="button" aria-pressed={job === 'off'} onClick={() => setJob('off')}>{t('还原', 'Undo')}</button>
    </div>
    <pre className="try-code" tabIndex={0} aria-label={t('命令', 'Command')}><code>{text}</code></pre>
    <div className="dm-actions"><CopyText key={shell + job} text={text} label={t('复制命令', 'Copy the command')} /></div>
    <p className="dm-small">{job === 'on' ? t('先连上 VPN，再在同一个窗口里运行 claude、codex、git 或 npm。', 'Connect the VPN first, then run claude, codex, git or npm in the same window.') : t('断开 VPN 后运行，这个窗口就恢复原样。', 'Run this after you disconnect to put the window back.')}</p>
  </Card>;
}

function ConfigTry() {
  const { lang, t } = useLang();
  const [region, setRegion] = useState<string>('japan');
  const name = vpnRegion(region, lang);
  return <Card title={t('选国家，看它的二维码和链接', 'Choose a country for its code and link')}>
    <Options legend={t('国家', 'Country')} value={region} packs options={sharedVpnRegions.map(id => [id as string, vpnRegion(id, lang)])} change={setRegion} />
    <div className="try-config">
      <VpnConfigCode country={region} name={name} link={placeholder(region)} />
      <div className="try-stack">
        <p>{t('手机：用 Hiddify 扫左边的码。电脑：复制链接，在 Hiddify 里从剪贴板添加。', 'Phone: scan the code with Hiddify. Computer: copy the link and add it from the clipboard in Hiddify.')}</p>
        <div className="dm-actions"><CopyText key={region} text={placeholder(region)} label={t('复制链接', 'Copy link')} /></div>
        <p>{t('这个码只用来看格式，连不上网。开通后，这里换成你自己的配置。', 'This code only shows the format and does not connect. After you subscribe, your own configuration is here.')}</p>
      </div>
    </div>
  </Card>;
}

function TopUpTry() {
  const { t } = useLang();
  const plans = { light: [t('轻量版', 'Light'), LIGHT_VPN_PRICE], four: [t('四国个人版', 'Four-country individual'), VPN_PRICE_FROM], team: [t('团队 3 人', 'Team of 3'), VPN_PRICE_FROM * 3] } as const;
  const [plan, setPlan] = useState<keyof typeof plans>('four');
  const [balance, setBalance] = useState('5');
  const have = Number(balance);
  const valid = balance.trim() !== '' && have >= 0 && Number.isFinite(have);
  const total = plans[plan][1];
  const rest = Math.max(0, Math.round((total - have) * 100) / 100);
  return <Card title={t('算一算要付多少', 'Work out what you would pay')}>
    <Options legend={t('要开的套餐', 'Plan')} value={plan} options={Object.entries(plans).map(([id, [name, price]]) => [id as keyof typeof plans, <>{name}<small>{money(price)} / {t('月', 'month')}</small></>])} change={setPlan} />
    <label className="dm-short">{t('账户余额（澳元）', 'Your balance (AUD)')}<input type="number" min="0" step="0.01" inputMode="decimal" value={balance} onChange={event => setBalance(event.target.value)} /></label>
    {valid ? <div role="status" className="try-wide"><Facts rows={[
      [t('订单', 'Order'), money(total)], [t('余额抵扣', 'From your balance'), money(Math.min(have, total))], [t('还要付', 'Left to pay'), <strong>{money(rest)}</strong>],
    ]} /></div> : <p role="status" className="dm-warn">{t('请填 0 或更大的数。', 'Enter 0 or more.')}</p>}
    {valid && <p>{rest ? t('付的钱到账后自动开通。', 'The plan opens once the payment arrives.') : t('余额够用，不会打开付款页。', 'Your balance covers it, so no payment page opens.')}</p>}
  </Card>;
}

function UpgradeTry() {
  const { t } = useLang();
  const [days, setDays] = useState(20);
  const credit = Math.round(LIGHT_VPN_PRICE * days / 30 * 100) / 100;
  return <Card title={t('轻量版还剩几天？', 'How many days of Light are left?')}>
    <label className="try-wide"><span className="dm-bar"><span>{t('剩余天数', 'Days left')}</span><strong>{t(`${days} 天`, `${days} days`)}</strong></span><input type="range" min="0" max="30" value={days} onChange={event => setDays(Number(event.target.value))} /></label>
    <div role="status" className="try-wide"><Facts rows={[
      [t('四国个人版，一个月', 'Four-country individual, one month'), money(VPN_PRICE_FROM)], [t('剩余天数折抵', 'Credit for unused days'), '−' + money(credit)], [t('大约要付', 'You would pay about'), <strong>{money(Math.round((VPN_PRICE_FROM - credit) * 100) / 100)}</strong>],
    ]} /></div>
    <p>{t('这里按 30 天估算。准确金额在客户后台确认前会写出来。', 'This assumes a 30-day month. The client portal shows the exact amount before you confirm.')}</p>
  </Card>;
}

function TrafficTry() {
  const { t } = useLang();
  const [used, setUsed] = useState(32);
  const left = LIGHT_VPN_TRAFFIC_GB - used;
  const percent = Math.round(used / LIGHT_VPN_TRAFFIC_GB * 100);
  return <Card title={t('拖一拖，看会发生什么', 'Move the slider to see what happens')} action={<Badge good={percent < 80}>{percent < 80 ? t('正常使用', 'In use') : percent < 100 ? t('快用完了', 'Almost used up') : t('已停用', 'Stopped')}</Badge>}>
    <label className="try-wide"><span className="dm-bar"><span>{t('这个付费月已用', 'Used this paid month')}</span><strong>{used} / {LIGHT_VPN_TRAFFIC_GB} GB</strong></span><input type="range" min="0" max={LIGHT_VPN_TRAFFIC_GB} value={used} onChange={event => setUsed(Number(event.target.value))} /></label>
    <p role="status" className={percent < 80 ? undefined : 'dm-warn'}>{percent < 80 ? t(`还剩 ${left} GB。`, `${left} GB left.`)
      : percent < 100 ? t(`还剩 ${left} GB，已经提醒过你。想不断，就升级四国版。`, `${left} GB left, and you have been alerted. Upgrade to four countries to keep going.`)
      : t('流量用完，连接停了，不会多扣钱。升级四国版马上能用，或者等下一个付费月。', 'The data is used up and the connection has stopped. Nothing extra is charged. Upgrade to go on now, or wait for the next paid month.')}</p>
  </Card>;
}

function BudgetTry() {
  const { t } = useLang();
  const [plan, setPlan] = useState<string>(officialPlans[0][0]);
  const price = officialPlans.find(([name]) => name === plan)![1];
  const usd = (value: number) => 'US$' + (Number.isInteger(value) ? value : value.toFixed(2));
  const tier = proxyPayTiers.find(one => one - proxyPay.feeUsd >= price)!;
  const most = tier - proxyPay.feeUsd;
  return <Card title={t('选订阅，看要哪一档', 'Choose a subscription to see its tier')}>
    <label className="dm-short">{t('官方套餐', 'Official plan')}<select value={plan} onChange={event => setPlan(event.target.value)}>{officialPlans.map(([name]) => <option key={name}>{name}</option>)}</select></label>
    <div role="status" className="try-wide"><Facts rows={[
      [t('官方月费（未含税）', 'Official price, before tax'), usd(price)], [t('你每月付', 'You pay a month'), <strong>{usd(tier)}</strong>], [t('其中服务费', 'Our fee in that'), usd(proxyPay.feeUsd)], [t('最多替你付官方', 'The most we pay the provider'), usd(most)],
    ]} /></div>
    <p>{price === most ? t('官方如果另外收税，这一档会不够，要选高一档。', 'If the provider adds tax, this tier is not enough and you need the next one.') : t('官方实收更少时，差额退回你的余额。', 'If the provider charges less, the difference returns to your balance.')}</p>
    <p className="dm-small">{t('官方价格核对于 2026-12-30，下单时以客户后台为准。', 'Official prices checked on 2026-12-30. The client portal shows the current ones when you order.')}</p>
  </Card>;
}

const parts: Record<Exclude<Kind, 'seats' | 'mac'>, (props: { mode?: Mode }) => ReactNode> = {
  link: LinkTry, connect: ConnectTry, route: RouteTry, terminal: TerminalTry, config: ConfigTry, topup: TopUpTry, upgrade: UpgradeTry, traffic: TrafficTry, budget: BudgetTry,
};
