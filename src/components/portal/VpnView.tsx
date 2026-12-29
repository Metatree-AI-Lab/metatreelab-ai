import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from 'react';
import { localizedHref } from '../../config/site';
import { enterpriseServices } from '../../data/enterprise';
import { placeName, vpnRegions } from '../../data/vpn-regions';
import type { AdminPlan, PlanId } from './api';
import Countries from './Countries';
import { dropPurchase, keepApplicant, keepPurchase, keptPurchase } from './purchase';
import { countryOf } from './speed';
import Access from './VpnAccess';
import { allPlans, contactHref, dateTime, duration, money, planName, stateName, vpnRegion } from './text';
import type { Admin, Tools } from './types';
import { Badge, Card, Facts, Shortage, useLang } from './ui';

const dedicated = enterpriseServices.find(service => service.id === 'dedicated-vpn')!;

/** Ordered by what someone came for: buying while there is no plan, connecting once there is one. */
export default function VpnView(props: Admin) {
  const { lang } = useLang();
  const { plans, query, tools } = props;
  const own = plans['dedicated-vpn'];
  const shared = allPlans.find(plan => plan !== 'dedicated-vpn' && plans[plan]);
  const hasServer = Boolean(own && (own.active || own.suspended || own.validUntil || (own.gateway && own.gateway.state !== 'none')));
  const hasShared = Boolean(shared && (plans[shared]!.active || plans[shared]!.suspended));
  const wanted = query.get('plan');
  const server = !shared || wanted === 'dedicated-vpn' || (wanted !== shared && Boolean(own?.active) && !hasShared);
  const choose = (plan: PlanId) => tools.go({ view: 'vpn', plan }, true);
  const id: PlanId = server ? 'dedicated-vpn' : shared!;
  const running = server ? hasServer : hasShared;
  return (
    <div className="mp-vpn">
      {(!hasShared || hasServer || server) && <Choices shared={shared} server={server} cents={shared && plans[shared]!.plan.unitCents} serverCents={own?.plan.unitCents ?? dedicated.monthly.AUD * 100} open={{ shared: hasShared, server: Boolean(own?.active) }} choose={choose} />}
      {running ? <Running key={id} id={id} {...props} />
        : server ? <ServerRequest applicant={plans[shared ?? 'dedicated-vpn']} />
        : <Buy key={id} id={id} plan={plans[id]!} balance={props.ledger.balanceCents} tools={tools} />}
      {hasShared && !hasServer && !server && <section className="mp-card mp-offer">
        <div><h2>{lang === 'zh' ? '独立服务器' : 'Your own server'}</h2><p>{lang === 'zh' ? '公司独用一台服务器，固定 IP。客户系统要加白名单时选它。' : 'One server for your company only, with a fixed IP. Choose it when a client needs your address for an allowlist.'}</p></div>
        <strong>{money(own?.plan.unitCents ?? dedicated.monthly.AUD * 100)}{lang === 'zh' ? ' / 台 / 月' : ' per server per month'}</strong>
        <button type="button" className="mp-button" onClick={() => choose('dedicated-vpn')}>{lang === 'zh' ? '看可选国家' : 'See the locations'} →</button>
      </section>}
    </div>
  );
}

function Choices({ shared, server, cents, serverCents, open, choose }: { shared?: PlanId; server: boolean; cents?: number; serverCents: number; open: { shared: boolean; server: boolean }; choose: (plan: PlanId) => void }) {
  const { t } = useLang();
  const card = (plan: PlanId, on: boolean, name: string, price: string, unit: string, line: string, who: string, isOpen: boolean) => (
    <button type="button" className="mp-choice-card" aria-pressed={on} onClick={() => choose(plan)}>
      <span className="mp-choice-name"><b>{name}</b>{isOpen && <Badge good>{t('已开通', 'Open')}</Badge>}</span>
      <span className="mp-choice-price"><strong>{price}</strong> {unit}</span>
      <span>{line}</span>
      <small>{who}</small>
    </button>
  );
  return (
    <div className="mp-choices">
      {shared && card(shared, !server, t('共享 VPN', 'Shared VPN'), money(cents!), t('/ 人 / 月', 'per person per month'),
        t('付完马上能用，4 个国家随时换', 'Works as soon as you pay, 4 countries to switch between'), t('适合日常办公，不需要固定 IP', 'For everyday work without a fixed IP'), open.shared)}
      {card('dedicated-vpn', server, t('独立服务器', 'Your own server'), money(serverCents), t('/ 台 / 月', 'per server per month'),
        t(`公司独用，固定 IP，最多 ${dedicated.seats} 人`, `For your company only, with a fixed IP, up to ${dedicated.seats} people`), t('适合客户系统要加 IP 白名单的公司', 'For companies whose clients allow known IPs only'), open.server)}
    </div>
  );
}

/** Buying the shared VPN on one screen. */
function Buy({ id, plan: { plan, seats, regions, validUntil }, balance, tools }: { id: PlanId; plan: AdminPlan; balance: number; tools: Tools }) {
  const { lang, t } = useLang();
  const team = id === 'team-vpn';
  const least = Math.max(1, seats.length);
  const [kept] = useState(() => { const last = keptPurchase(); return last?.plan === id ? last : null; });
  const [people, setPeople] = useState(Math.max(least, kept?.seats ?? (team ? plan.seats || 1 : 1)));
  const cost = plan.unitCents * people;
  const missing = Math.max(0, cost - balance);
  const ready = Boolean(regions?.length);
  const buy = () => {
    // Forgotten first: whatever happens, it is not sent a second time by itself.
    dropPurchase();
    return tools.act(
      () => tools.consented(() => tools.request(`/business/${id}/purchase`, 'POST', { region: regions![0], ...(team ? { seats: people } : {}) })),
      t('开通了，现在就能连。', 'It is open. You can connect now.'),
    );
  };
  // Paid for this just now: finish what the button said.
  const resumed = useRef(false);
  useEffect(() => {
    if (!kept?.paid || !ready || missing || tools.busy || resumed.current) return;
    resumed.current = true;
    void buy();
  }, [ready, missing, tools.busy]);
  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!missing) return void buy();
    keepPurchase({ plan: id, ...(team ? { seats: people } : {}), missingCents: missing });
    tools.go({ view: 'topups' });
  }
  const step = (by: number) => setPeople(now => Math.min(999, Math.max(least, now + by)));
  return (
    <form className="mp-card mp-buy" onSubmit={submit}>
      {validUntil && <p className="mp-warn">{t(`上次的套餐已在 ${dateTime(validUntil, lang)} 到期，重新开通就能接着用。`, `The last plan ended on ${dateTime(validUntil, lang)}. Open it again to carry on.`)}</p>}
      <header><h2>{t('这 4 个国家都能用', 'You get all 4 countries')}</h2><p>{t('买一次，4 个国家都能用，随时切换。', 'Buy once, use all 4 countries and switch any time.')}</p></header>
      <Countries tools={tools} />
      {team && <div className="mp-people">
        <span><b id="people">{t('几个人用', 'How many people?')}</b><small>{t('每人一个账号', 'One account each')}</small></span>
        <span className="mp-stepper" role="group" aria-labelledby="people">
          <button type="button" aria-label={t('减少一人', 'One fewer')} disabled={people <= least} onClick={() => step(-1)}>−</button>
          <output aria-live="polite">{people}</output>
          <button type="button" aria-label={t('增加一人', 'One more')} disabled={people >= 999} onClick={() => step(1)}>+</button>
        </span>
      </div>}
      <dl className="mp-sum">
        <div><dt>{t('每月', 'Per month')}</dt><dd>{money(cost)}</dd></div>
        <div><dt>{t('现在余额', 'Your balance')}</dt><dd>{money(balance)}</dd></div>
        {missing > 0 && <div><dt>{t('还差', 'Still needed')}</dt><dd className="mp-missing">{money(missing)}</dd></div>}
      </dl>
      {ready ? <>
        <button className="mp-button mp-main mp-big" disabled={tools.busy}>{missing ? t(`充值并开通，还差 ${money(missing)}`, `Top up and open, ${money(missing)} to go`) : t(`开通，扣 ${money(cost)}`, `Open for ${money(cost)}`)}</button>
        <p className="mp-small">{t('从余额扣一个月，到期自动续费，随时可以关掉。', 'One month is taken from your balance. It renews automatically, and you can turn that off any time.')}</p>
      </> : <p className="mp-warn">{t('在线开通正在上线，暂时还不能购买。稍后点“刷新”再来。', 'Buying online is about to open and is not available yet. Choose Refresh in a while.')}</p>}
    </form>
  );
}

/** Our staff open a private server, so the choices made here go along to the request. */
function ServerRequest({ applicant }: { applicant?: AdminPlan }) {
  const { lang, t } = useLang();
  const [place, setPlace] = useState('');
  const href = contactHref(lang, 'dedicated-vpn').replace('#', (place ? '&location=' + encodeURIComponent(place) : '') + '#');
  return (
    <section className="mp-card mp-buy">
      <header><h2>{t('服务器放在哪里？', 'Where should your server be?')}</h2><p>{t('选一个地点，固定 IP 也在那里。', 'Choose one location. Your fixed IP is there too.')}</p></header>
      <div className="mp-places">
        {vpnRegions.map(region => (
          <fieldset key={region.name.en}><legend>{region.name[lang]}</legend>
            {region.places.map(one => { const name = placeName(one, lang); return <button key={name} type="button" className="mp-button" aria-pressed={place === name} onClick={() => setPlace(name)}>{name}</button>; })}
          </fieldset>
        ))}
      </div>
      <ul className="mp-points">{dedicated.included[lang].map(line => <li key={line}>{line}</li>)}</ul>
      {place ? <a className="mp-button mp-main mp-big" href={href} onClick={() => applicant && keepApplicant({ email: applicant.email, company: applicant.accountType === 'personal' ? undefined : applicant.company })}>{t(`先联系客服，要${place}的服务器`, `Contact us about a server in ${place}`)}</a>
        : <button type="button" className="mp-button mp-main mp-big" disabled>{t('先选一个地点', 'Choose a location first')}</button>}
      <p className="mp-small">{t('客服确认地区和价格后为你开通，这一步不收钱。', 'We confirm the location and the price, then set it up. Nothing is charged at this step.')} <a className="mp-link" href={localizedHref('/services/enterprise/vpn/dedicated/', lang)}>{t('了解独立服务器', 'More about your own server')} →</a></p>
    </section>
  );
}

function Running({ id, plans, ledger, tools }: Admin & { id: PlanId }) {
  const { lang, t } = useLang();
  const given = plans[id]!;
  const { active, suspended, validUntil, autoRenew, seats, plan, gateway, region } = given;
  const traffic = gateway?.traffic;
  const gb = (bytes: number) => (bytes / 1e9).toLocaleString('en-AU', { maximumFractionDigits: 3 }) + ' GB';
  const own = id === 'basic-vpn';
  const cost = plan.unitCents * (id === 'team-vpn' ? plan.seats : 1);
  const free = plan.seats - seats.length;
  const toggle = () => tools.act(
    () => tools.request(`/business/${id}/auto-renew`, 'POST', { enabled: !autoRenew }),
    autoRenew ? t('已关闭自动续费。', 'Automatic renewal is off.') : t('已打开自动续费。', 'Automatic renewal is on.'),
  );
  return (
    <div className="mp-grid">
      {suspended ? <Card wide title={t('套餐已暂停', 'This plan is suspended')}>
        <p>{t('配置都不能用了。恢复不收费，有效期不变，恢复后要重新获取配置。', 'No configuration works. Resuming is free and does not change the end date. A new configuration is needed afterwards.')}</p>
        <button type="button" className="mp-button mp-main" disabled={tools.busy} onClick={() => tools.act(() => tools.request(`/business/${id}/resume`, 'POST'), t('套餐已恢复。', 'The plan has been resumed.'))}>{t('恢复套餐', 'Resume plan')}</button>
      </Card> : active ? <Card wide title={t('连接 VPN', 'Connect to the VPN')}>
        {own ? <Access plan={id} tools={tools} /> : <OwnSeat id={id} plan={given} tools={tools} />}
      </Card> : gateway?.state === 'deploying' ? <Card wide title={t('正在开通独立服务器', 'Your server is being set up')}><div role="status">
        <p>{t(`通常几分钟，最长 45 分钟，页面会自动更新。${money(cost)} 已冻结，开通成功才扣款；没成功会全部退回余额。`, `This usually takes minutes, and 45 at most. The page updates by itself. ${money(cost)} is held and only charged once it works. If it does not, all of it returns to your balance.`)}{gateway.startedAt && Date.now() - Date.parse(gateway.startedAt) >= 60_000 && t(`已用 ${duration(gateway.startedAt, Date.now(), lang)}。`, ` ${duration(gateway.startedAt, Date.now(), lang)} so far.`)}</p>
      </div></Card> : <Card wide title={t('独立服务器没有在用', 'Your server is not running')}>
        {gateway?.state === 'failed' && <p className="mp-warn" role="alert">{t('上次没有开通成功，没有扣款，冻结的钱已退回余额。', 'The last setup failed. You were not charged, and the held money is back in your balance.')}</p>}
        <p>{validUntil && t(`套餐已在 ${dateTime(validUntil, lang)} 到期。`, `The plan ended on ${dateTime(validUntil, lang)}. `)}{t('要重新开通，请先联系客服。', 'To open it again, contact us first.')}</p>
        <a className="mp-button mp-main" href={contactHref(lang, id)}>{t('先联系客服', 'Contact us first')}</a>
      </Card>}
      {!own && active && !suspended && <Card title={t('给员工分配', 'Give it to your team')} action={<span className="mp-small">{free > 0 ? t(`还能分给 ${free} 人`, `${free} ${free === 1 ? 'seat' : 'seats'} left`) : t('都分出去了', 'All given out')}</span>}>
        {seats.length > 0 && <ul className="mp-list">{seats.map(seat => <li key={seat.id}><span>{seat.name ?? seat.email}</span><Badge good={seat.status === 'assigned'}>{stateName(seat.status, t)}</Badge></li>)}</ul>}
        <p>{t('员工登录后自己选国家、拿配置。', 'Employees sign in, choose a country and get their own configuration.')}</p>
        <button type="button" className="mp-button" onClick={() => tools.go({ view: 'staff' })}>{free > 0 ? t('添加员工', 'Add employees') : t('管理员工', 'Manage employees')} →</button>
      </Card>}
      {id === 'dedicated-vpn' && gateway && gateway.state !== 'none' && <Card title={t('服务器', 'Server')}>
        <Facts rows={[
          [t('网关状态', 'Gateway status'), gateway.state === 'failed' ? t('没有开通成功', 'Setup failed') : gateway.state === 'suspended' && !suspended ? stateName('inactive', t) : stateName(gateway.state, t)],
          ...(gateway.ipv4 ? [[t('固定出口 IP', 'Fixed outbound IP'), <code>{gateway.ipv4}</code>] as [string, ReactNode]] : []),
          ...(region ? [[t('地区', 'Location'), vpnRegion(countryOf(region), lang)] as [string, string]] : []),
          ...(traffic ? [[t('本月流量（UTC，双向合计）', 'Traffic this month (UTC, both directions)'), `${gb(traffic.inbound + traffic.outbound)} / ${gb(traffic.limit)}`] as [string, string], [t('其中下载 / 上传', 'Of which in / out'), `${gb(traffic.inbound)} / ${gb(traffic.outbound)}`] as [string, string]] : []),
        ]} />
        {traffic && <>
          <progress max={traffic.limit} value={traffic.inbound + traffic.outbound} aria-label={t('本月流量', 'Traffic this month')} />
          {traffic.capped && <p className="mp-warn">{t('本月流量已用完，下个月（UTC）恢复。', 'This month’s traffic is used up. It starts again next month (UTC).')}</p>}
          <p className="mp-small">{t('读数时间 ', 'Measured ')}{dateTime(traffic.measuredAt, lang)}</p>
        </>}
        {!active && gateway.state === 'suspended' && gateway.ipv4 && !suspended && <p>{t('到期后网关和 IP 保留 7 天，这期间重新开通马上恢复，IP 不变。', 'The gateway and its IP are kept for 7 days after the end date. Open the plan again within that time to get them back at once.')}</p>}
      </Card>}
      {active && !suspended && <Card title={t('续费', 'Renewal')} action={validUntil && <span className="mp-small">{t(`${dateTime(validUntil, lang)} 到期`, `Ends ${dateTime(validUntil, lang)}`)}</span>}>
        <p>{autoRenew
          ? t(`到期时从余额扣 ${money(cost)}，自动续一个月。余额不够就停用。`, `At the end date, ${money(cost)} is taken from your balance for another month. If the balance is too low, the plan stops.`)
          : t('到期后停用，不会扣款。', 'The plan stops at the end date and nothing is charged.')}</p>
        {autoRenew && <Shortage need={cost} balance={ledger.balanceCents} topUp={() => tools.go({ view: 'topups' })} />}
        <button type="button" className="mp-button" disabled={tools.busy} onClick={toggle}>{autoRenew ? t('关闭自动续费', 'Turn off automatic renewal') : t('打开自动续费', 'Turn on automatic renewal')}</button>
      </Card>}
    </div>
  );
}

/** An administrator who wants to use the VPN as well takes one of the paid seats. */
function OwnSeat({ id, plan, tools }: { id: PlanId; plan: AdminPlan; tools: Tools }) {
  const { t } = useLang();
  if (plan.seat === 'assigned') return <Access plan={id} tools={tools} />;
  if (plan.seat === 'invited') return <>
    <p>{t('有一个席位留给你，接受后就能获取配置。', 'A seat is reserved for you. Accept it to get your configuration.')}</p>
    <button type="button" className="mp-button mp-main" disabled={tools.busy} onClick={() => tools.act(() => tools.request(`/business/${id}/accept`, 'POST'), t('席位已生效，可以获取配置了。', 'Your seat is ready. You can get your configuration now.'))}>{t('接受席位', 'Accept the seat')}</button>
  </>;
  if (plan.seats.length >= plan.plan.seats) return <p>{t('席位都分出去了。要自己用，先在员工页撤销一个。', 'All seats are taken. To use one yourself, revoke one on the Employees page first.')}</p>;
  return <>
    <p>{t('你自己也要用的话，占用一个席位，不另外收费。', 'If you want to use the VPN yourself, take one of the seats. There is no extra charge.')}</p>
    <button type="button" className="mp-button mp-main" disabled={tools.busy} onClick={() => tools.act(() => tools.request(`/business/${id}/invitations`, 'POST', { email: plan.email }), t('席位已分给你，可以获取配置了。', 'The seat is yours. You can get your configuration now.'))}>{t('我也要用，给我开一个', 'Set up my VPN')}</button>
  </>;
}
