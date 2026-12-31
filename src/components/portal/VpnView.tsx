import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from 'react';
import { localizedHref } from '../../config/site';
import { enterpriseServices, sharedVpnRegions, vpnMonthlyPrice } from '../../data/enterprise';
import { HIDDIFY_GUIDE_PATH } from '../../data/hiddify';
import { placeName, vpnRegions } from '../../data/vpn-regions';
import type { AdminPlan, PlanId } from './api';
import Countries, { Flag } from './Countries';
import VpnMap from '../enterprise/VpnMap';
import { buyFor, dropPurchase, keepApplicant, keepPurchase, keptPurchase, onlyUser } from './purchase';
import { countryOf } from './speed';
import Access from './VpnAccess';
import { contactHref, dateTime, duration, isPersonal, listPrice, money, planName, stateName, vpnRegion } from './text';
import type { Admin, Tools } from './types';
import { Badge, Card, Facts, Shortage, useLang } from './ui';
import { vpnSelection } from './vpn-plan';

const dedicated = enterpriseServices.find(service => service.id === 'dedicated-vpn')!;

/** Ordered by what someone came for: buying while there is no plan, connecting once there is one. */
export default function VpnView(props: Admin) {
  const { lang, t } = useLang();
  const { plans, personal, query, tools } = props;
  const own = plans['dedicated-vpn'];
  const { id, shared, active, showServerChoice, running, paidAlternative, recommendTeam } = vpnSelection(plans, personal, query.get('plan'));
  const server = id === 'dedicated-vpn';
  const choose = (plan: PlanId) => tools.go({ view: 'vpn', plan }, true);
  const serverCents = own?.plan.unitCents ?? dedicated.monthly.AUD * 100;
  const choices = personal && active ? [active] : shared;
  return (
    <div className="mp-vpn">
      {(running || server) && <div className="mp-map"><VpnMap /></div>}
      {(!personal || !active || showServerChoice) && <Choices plans={plans} shared={choices} chosen={id} serverCents={showServerChoice ? serverCents : undefined} choose={choose} busy={tools.busy} recommendTeam={recommendTeam} />}
      {running ? <Running key={id} id={id} {...props} />
        : server ? <ServerRequest applicant={plans[shared[0] ?? 'dedicated-vpn']} />
        : paidAlternative ? <Card wide title={t('已有共享 VPN 套餐', 'You already have a shared VPN plan')}>
          <p>{plans[paidAlternative]?.renewalPending
            ? t('当前套餐正在续费。要换套餐，请先在当前套餐关闭自动续费。', 'Your current plan is due to renew. To choose another plan, turn off automatic renewal on the current plan first.')
            : t(`${planName(paidAlternative, lang, personal)}的当前付费周期还未结束。可以在原套餐里管理连接和续费。`, `The current paid period for ${planName(paidAlternative, lang, personal)} is still running. Manage your connection and renewal on that plan.`)}</p>
          <button type="button" className="mp-button mp-main" disabled={tools.busy} onClick={() => choose(paidAlternative)}>{t('管理当前套餐', 'Manage current plan')}</button>
        </Card>
        : <Buy key={id} id={id} plan={plans[id]!} balance={props.ledger.balanceCents} exclusive={!personal} buyer={onlyUser(props.people)?.email} tools={tools} />}
      {!showServerChoice && <section className="mp-card mp-offer">
        <div><h2>{lang === 'zh' ? '独立服务器' : 'Your own server'}</h2><p>{lang === 'zh' ? '公司独用一台服务器，固定 IP。客户系统要加白名单时选它。' : 'One server for your company only, with a fixed IP. Choose it when a client needs your address for an allowlist.'}</p></div>
        <strong>{listPrice(own?.plan.unitCents ?? dedicated.monthly.AUD * 100)}{lang === 'zh' ? ' / 台 / 月' : ' per server per month'}</strong>
        <button type="button" className="mp-button" onClick={() => choose('dedicated-vpn')}>{lang === 'zh' ? '看可选国家' : 'See the locations'} →</button>
      </section>}
    </div>
  );
}

function Choices({ plans, shared, chosen, serverCents, choose, busy, recommendTeam }: { plans: Admin['plans']; shared: PlanId[]; chosen: PlanId; serverCents?: number; choose: (plan: PlanId) => void; busy: boolean; recommendTeam: boolean }) {
  const { t } = useLang();
  const card = (plan: PlanId, name: string, cents: number, unit: string, line: string, who?: string) => (
    <button key={plan} type="button" className="mp-choice-card" aria-pressed={plan === chosen} disabled={busy} onClick={() => choose(plan)}>
      <span className="mp-choice-name"><b>{name}</b>{plans[plan]?.active ? <Badge good>{t('已开通', 'Open')}</Badge>
        : plan === 'team-vpn' && recommendTeam && <Badge good>{t('推荐', 'Recommended')}</Badge>}</span>
      <span className="mp-choice-price"><strong>{listPrice(cents)}</strong> {unit}
        {(plan === 'team-vpn' || plan === 'light-vpn') && <span className="mp-small mp-vpn-currencies">{vpnMonthlyPrice(cents).split(' / ').slice(1).join(' / ')}</span>}
      </span>
      <span>{line}</span>
      {who && <small>{who}</small>}
    </button>
  );
  const month = t('/ 月', 'per month');
  return (
    <div className="mp-choices">
      {shared.map(plan => {
        const cents = plans[plan]!.plan.unitCents;
        return plan === 'light-vpn' ? card(plan, t('VPN 轻量版', 'VPN Light'), cents, month, t('1 人用 1 个国家，续费时可换', '1 person, 1 country. Change at renewal.'))
          : plan === 'basic-vpn' ? card(plan, t('个人版', 'Personal'), cents, month, t('4 个国家都能用，随时换', 'All 4 countries, switch any time'), t('适合要用几个国家的人', 'If you need several countries'))
          : card(plan, t('团队 VPN', 'Team VPN'), cents, t('/ 人 / 月', 'per person per month'),
            t('统一管理员工席位，新加坡、日本、韩国、澳洲随时切换。', 'Manage seats. Switch anytime between Singapore, Japan, South Korea and Australia.'));
      })}
      {serverCents !== undefined && card('dedicated-vpn', t('独享 VPN', 'Dedicated VPN'), serverCents, t('/ 台 / 月', 'per server per month'),
        t(`独享服务器，固定 IP，最多 ${dedicated.seats} 人`, `For your company only, with a fixed IP, up to ${dedicated.seats} people`), t('适合客户系统要加 IP 白名单的公司', 'For companies whose clients allow known IPs only'))}
    </div>
  );
}

/** Pays from the balance. If that is too low it leads to the top-up page, and goes on by itself after the payment. */
function usePurchase(id: PlanId, cost: number, balance: number, order: { region?: string; seats?: number; exclusive?: true }, tools: Tools, give?: () => Promise<unknown>) {
  const { t } = useLang();
  const [kept] = useState(() => { const last = keptPurchase(); return last?.plan === id ? last : null; });
  const buying = useRef(false);
  const missing = Math.max(0, cost - balance);
  const buy = async () => {
    if (buying.current || tools.busy || !order.region || missing) return;
    buying.current = true;
    // Forgotten first: whatever happens, it is not sent a second time by itself.
    dropPurchase();
    await tools.act(
      () => buyFor(() => tools.consented(() => tools.request(`/business/${id}/purchase`, 'POST', { ...order, cents: cost })), give),
      t('开通了，现在就能连。', 'It is open. You can connect now.'),
    ).finally(() => { buying.current = false; });
  };
  // Paid for this just now: finish what the button said.
  const resumed = useRef(false);
  useEffect(() => {
    if (!kept?.paid || tools.busy || resumed.current) return;
    resumed.current = true;
    if (kept.cents !== cost || kept.region !== order.region || kept.seats !== order.seats || !order.region || missing) {
      if (keptPurchase()?.attempt === kept.attempt) keepPurchase({ ...kept, paid: false });
      return;
    }
    void buy();
  }, [cost, order.region, order.seats, missing, tools.busy]);
  const topUp = () => {
    keepPurchase({ plan: id, region: order.region, seats: order.seats, cents: cost, missingCents: missing });
    tools.go({ view: 'topups', plan: id });
  };
  return { missing, buy, topUp };
}

/** Buying the shared VPN on one screen. */
function Buy({ id, plan: { plan, seats, regions, validUntil }, balance, buyer, tools, exclusive }: { id: PlanId; plan: AdminPlan; balance: number; /** The email of whoever gets a single seat at once. */ buyer?: string; tools: Tools; exclusive: boolean }) {
  const { lang, t } = useLang();
  const team = id === 'team-vpn';
  const least = Math.max(1, seats.length);
  const light = id === 'light-vpn';
  const [kept] = useState(() => { const last = keptPurchase(); return last?.plan === id ? last : null; });
  const [people, setPeople] = useState(Math.max(least, kept?.seats ?? (team ? plan.seats || 1 : 1)));
  // Light keeps its country for a month, so nothing is chosen for the customer.
  const [chosen, setChosen] = useState(kept?.region ?? '');
  const region = light ? regions?.find(one => one === chosen) : regions?.[0];
  const cost = plan.unitCents * people;
  const ready = Boolean(regions?.length);
  const { missing, buy, topUp } = usePurchase(id, cost, balance, { region, ...(team ? { seats: people } : {}), ...(exclusive ? { exclusive: true } : {}) }, tools,
    team && people === 1 && !seats.length && buyer ? () => tools.request(`/business/${id}/invitations`, 'POST', { email: buyer }) : undefined);
  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!region || tools.busy) return;
    if (missing) topUp(); else void buy();
  }
  const step = (by: number) => setPeople(now => Math.min(999, Math.max(least, now + by)));
  return (
    <form className="mp-card mp-buy" onSubmit={submit}>
      <div className="mp-map"><VpnMap lit={light && region ? countryOf(region) : undefined} /></div>
      {validUntil && <p className="mp-warn">{t(`上次的套餐已在 ${dateTime(validUntil, lang)} 到期，重新开通就能接着用。`, `The last plan ended on ${dateTime(validUntil, lang)}. Open it again to carry on.`)}</p>}
      {light ? <header><h2>{t('你要用哪个国家？', 'Which country do you need?')}</h2><p>{t('选一个，只能连这个国家。下次续费时可以换，月中不能换。', 'Choose one. You can connect only there. You can change it at the next renewal, but not during the month.')}</p></header>
        : <header><h2>{t('这 4 个国家都能用', 'You get all 4 countries')}</h2><p>{t('买一次，4 个国家都能用，随时切换。', 'Buy once, use all 4 countries and switch any time.')}</p></header>}
      {light && ready ? <Countries tools={tools} regions={inOrder(regions!)} value={region} change={setChosen} disabled={tools.busy} /> : <Countries tools={tools} />}
      {team && <div className="mp-people">
        <span><b id="people">{t('几个人用', 'How many people?')}</b><small>{t('每人一个账号', 'One account each')}</small></span>
        <span className="mp-stepper" role="group" aria-labelledby="people">
          <button type="button" aria-label={t('减少一人', 'One fewer')} disabled={people <= least} onClick={() => step(-1)}>−</button>
          <output aria-live="polite">{people}</output>
          <button type="button" aria-label={t('增加一人', 'One more')} disabled={people >= 999} onClick={() => step(1)}>+</button>
        </span>
      </div>}
      <div className="mp-paybar">
        <dl className="mp-sum">
          <div><dt>{t('每月', 'Per month')}</dt><dd>{money(cost)}</dd></div>
          <div><dt>{t('现在余额', 'Your balance')}</dt><dd>{money(balance)}</dd></div>
          {missing > 0 && <div><dt>{t('还差', 'Still needed')}</dt><dd className="mp-missing">{money(missing)}</dd></div>}
        </dl>
        {ready && <button className="mp-button mp-main mp-big" disabled={tools.busy || !region}>{!region ? t('先选一个国家', 'Choose a country first') : missing ? t(`充值并开通，还差 ${money(missing)}`, `Top up and open, ${money(missing)} to go`) : t(`开通，扣 ${money(cost)}`, `Open for ${money(cost)}`)}</button>}
      </div>
      {ready ? <p className="mp-small">{t('从余额扣一个月，到期自动续费，随时可以关掉。', 'One month is taken from your balance. It renews automatically, and you can turn that off any time.')}{' '}<a className="mp-link" href={localizedHref(HIDDIFY_GUIDE_PATH, lang)} target="_blank" rel="noopener noreferrer">{t('先看 Hiddify 安装与终端代理指引 →', 'See Hiddify setup & terminal guide →')}</a></p>
        : <p className="mp-warn">{t('在线开通正在上线，暂时还不能购买。请稍后再来。', 'Buying online is about to open and is not available yet. Please come back in a while.')}</p>}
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
  const { active, suspended, validUntil, autoRenew, renewalPending, seats, plan, gateway, region } = given;
  const traffic = gateway?.traffic;
  const gb = (bytes: number) => (bytes / 1e9).toLocaleString('en-AU', { maximumFractionDigits: 3 }) + ' GB';
  const own = isPersonal(id);
  const full = plans['basic-vpn'];
  const cost = plan.unitCents * (id === 'team-vpn' ? plan.seats : 1);
  const free = plan.seats - seats.length;
  const toggle = () => tools.act(
    () => tools.request(`/business/${id}/auto-renew`, 'POST', { enabled: !autoRenew }),
    autoRenew ? t('已关闭自动续费。', 'Automatic renewal is off.') : t('已打开自动续费。', 'Automatic renewal is on.'),
  );
  return (
    <div className="mp-grid">
      {suspended ? <Card wide title={t('套餐已暂停', 'This plan is suspended')}>
        <p>{t('二维码都不能用了。恢复不收费，有效期不变，恢复后要重新扫码。', 'No QR code works. Resuming is free and does not change the end date. Scan the new code afterwards.')}</p>
        <button type="button" className="mp-button mp-main" disabled={tools.busy} onClick={() => tools.act(() => tools.request(`/business/${id}/resume`, 'POST'), t('套餐已恢复。', 'The plan has been resumed.'))}>{t('恢复套餐', 'Resume plan')}</button>
      </Card> : renewalPending ? <Card wide title={t('等待续费', 'Renewal due')}>
        <p>{t(`上一期已结束。自动续费成功后可继续使用，每月 ${money(cost)}。`, `The previous period has ended. Access resumes after automatic renewal at ${money(cost)} per month.`)}</p>
        <button type="button" className="mp-button" disabled={tools.busy} onClick={toggle}>{t('关闭自动续费', 'Turn off automatic renewal')}</button>
      </Card> : active ? <Card wide title={t('连接 VPN', 'Connect to the VPN')}>
        {own ? <Access plan={id} validUntil={validUntil} tools={tools} /> : <OwnSeat id={id} plan={given} tools={tools} />}
      </Card> : gateway?.state === 'deploying' ? <Card wide title={t('正在开通独立服务器', 'Your server is being set up')}><div role="status">
        <p>{t(`通常几分钟，最长 45 分钟，页面会自动更新。${money(cost)} 已冻结，开通成功才扣款；没成功会全部退回余额。`, `This usually takes minutes, and 45 at most. The page updates by itself. ${money(cost)} is held and only charged once it works. If it does not, all of it returns to your balance.`)}{gateway.startedAt && Date.now() - Date.parse(gateway.startedAt) >= 60_000 && t(`已用 ${duration(gateway.startedAt, Date.now(), lang)}。`, ` ${duration(gateway.startedAt, Date.now(), lang)} so far.`)}</p>
      </div></Card> : <Card wide title={t('独立服务器没有在用', 'Your server is not running')}>
        {gateway?.state === 'failed' && <p className="mp-warn" role="alert">{t('上次没有开通成功，没有扣款，冻结的钱已退回余额。', 'The last setup failed. You were not charged, and the held money is back in your balance.')}</p>}
        <p>{validUntil && t(`套餐已在 ${dateTime(validUntil, lang)} 到期。`, `The plan ended on ${dateTime(validUntil, lang)}. `)}{t('要重新开通，请先联系客服。', 'To open it again, contact us first.')}</p>
        <a className="mp-button mp-main" href={contactHref(lang, id)}>{t('先联系客服', 'Contact us first')}</a>
      </Card>}
      {!own && active && !suspended && <Card title={t('给员工分配', 'Give it to your team')} action={<span className="mp-small">{free > 0 ? t(`还能分给 ${free} 人`, `${free} ${free === 1 ? 'seat' : 'seats'} left`) : t('都分出去了', 'All given out')}</span>}>
        {seats.length > 0 && <ul className="mp-list">{seats.map(seat => <li key={seat.id}><span>{seat.name ?? seat.email}</span><Badge good={seat.status === 'assigned'}>{stateName(seat.status, t)}</Badge></li>)}</ul>}
        <p>{t('员工登录后就能看到每个国家的二维码。', 'Employees sign in and see their own QR code for every country.')}</p>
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
      {id === 'light-vpn' && active && !suspended && autoRenew && <NextCountry plan={given} tools={tools} />}
      {id === 'light-vpn' && active && !suspended && full?.upgrade && <Upgrade plan={full} upgrade={full.upgrade} region={region} balance={ledger.balanceCents} tools={tools} />}
    </div>
  );
}

const inOrder = (regions: string[]) => {
  const place = (one: string) => sharedVpnRegions.findIndex(country => country === countryOf(one));
  return [...regions].sort((a, b) => place(a) - place(b));
};

/** Light plan: the only time the country can change is when a new month is paid for. */
function NextCountry({ plan: { region, nextRegion, regions = [], validUntil }, tools }: { plan: AdminPlan; tools: Tools }) {
  const { lang, t } = useLang();
  const [open, setOpen] = useState(false);
  const next = nextRegion ?? region ?? '';
  const name = vpnRegion(countryOf(next), lang);
  const when = dateTime(validUntil!, lang);
  const change = (to: string) => void tools.act(
    () => tools.request('/business/light-vpn/next-region', 'POST', { region: to }),
    to === region ? t('好的，继续用现在的国家。', 'All right, you keep the current country.') : t(`记下了，续费后换到${vpnRegion(countryOf(to), lang)}。`, `Noted. It changes to ${vpnRegion(countryOf(to), lang)} when the plan renews.`),
  ).then(done => { if (done) setOpen(false); });
  return <Card wide={open} title={t('下个月用哪个国家', 'Country for next month')}>
    <p className="mp-fixed"><Flag country={countryOf(next)} /><span>{nextRegion
      ? t(`${when} 续费后换到${name}。到时候旧二维码会失效，回来重新扫一次就行。`, `Changes to ${name} when the plan renews on ${when}. The current QR code stops then, so come back and scan the new one.`)
      : t(`继续用${name}，不用重新扫码。`, `Stays in ${name}, and your configuration keeps working.`)}</span></p>
    {open ? <Countries tools={tools} regions={inOrder(regions)} value={next} change={change} disabled={tools.busy} />
      : <button type="button" className="mp-button" onClick={() => setOpen(true)}>{t('换国家', 'Change country')}</button>}
  </Card>;
}

/** From light to all countries, with the unused days taken off. */
function Upgrade({ plan, upgrade: { cents, creditCents }, region, balance, tools }: { plan: AdminPlan; upgrade: { cents: number; creditCents: number }; region?: string | null; balance: number; tools: Tools }) {
  const { t } = useLang();
  const to = plan.regions?.find(one => one === region) ?? plan.regions?.[0];
  const { missing, buy, topUp } = usePurchase('basic-vpn', cents, balance, { region: to }, tools);
  const start = async () => {
    if (missing) return topUp();
    if (await tools.ask({
      title: t('升级到个人版？', 'Upgrade to Personal?'),
      body: t(`现在扣 ${money(cents)}，新的一个月从今天算起。现在的二维码会失效，升级后重新扫一次。`, `${money(cents)} is taken now, and a new month starts today. Your current QR code stops, so scan the new one afterwards.`),
      action: t(`升级，扣 ${money(cents)}`, `Upgrade for ${money(cents)}`),
    }) === true) await buy();
  };
  return <Card title={t('想用 4 个国家？', 'Want all 4 countries?')}>
    <p>{t(`个人版 ${listPrice(plan.plan.unitCents)} / 月，4 个国家随时换。这个月没用完的天数抵 ${money(creditCents)}，现在升级只要 ${money(cents)}。`, `Personal is ${listPrice(plan.plan.unitCents)} per month, and you can switch between 4 countries at any time. Your unused days take off ${money(creditCents)}, so upgrading now costs ${money(cents)}.`)}</p>
    <button type="button" className="mp-button" disabled={tools.busy || !to} onClick={() => void start()}>{missing ? t(`充值并升级，还差 ${money(missing)}`, `Top up and upgrade, ${money(missing)} to go`) : t(`升级，扣 ${money(cents)}`, `Upgrade for ${money(cents)}`)}</button>
  </Card>;
}

/** An administrator who wants to use the VPN as well takes one of the paid seats. */
function OwnSeat({ id, plan, tools }: { id: PlanId; plan: AdminPlan; tools: Tools }) {
  const { t } = useLang();
  if (plan.seat === 'assigned') return <Access plan={id} validUntil={plan.validUntil} tools={tools} />;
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
