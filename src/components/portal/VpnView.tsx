import { useState, type SubmitEvent } from 'react';
import { enterpriseServices, sharedVpnCountries } from '../../data/enterprise';
import type { AdminPlan, PlanId } from './api';
import Access from './VpnAccess';
import { allPlans, applyText, contactHref, dateTime, duration, money, planName, stateName, vpnRegion } from './text';
import type { Admin, Tools } from './types';
import { Badge, Card, Facts, None, Shortage, useLang } from './ui';

const dedicated = enterpriseServices.find(service => service.id === 'dedicated-vpn')!;

export default function VpnView(props: Admin) {
  const { lang } = useLang();
  const ids = allPlans.filter(plan => props.plans[plan]);
  const id = ids.find(plan => plan === props.query.get('plan')) ?? ids.find(plan => props.plans[plan]!.active) ?? ids.at(-1)!;
  return (
    <>
      {ids.length > 1 && <div className="mp-tabs">
        {ids.map(plan => (
          <button key={plan} type="button" aria-pressed={plan === id} onClick={() => props.tools.go({ view: 'vpn', plan }, true)}>{planName(plan, lang)}</button>
        ))}
      </div>}
      <Plan key={id} id={id} {...props} />
    </>
  );
}

function Plan({ id, plans, ledger, tools }: Admin & { id: PlanId }) {
  const { lang, t } = useLang();
  const { active, suspended, validUntil, autoRenew, seats, plan, gateway, region } = plans[id]!;
  const traffic = gateway?.traffic;
  const gb = (bytes: number) => (bytes / 1e9).toLocaleString('en-AU', { maximumFractionDigits: 3 }) + ' GB';
  const team = id === 'team-vpn';
  const own = id === 'basic-vpn';
  const cost = plan.unitCents * (team ? plan.seats : 1);
  // Without a gateway there is nothing to show about one, so opening or renewing the plan takes its place.
  const plain = team || (!active && !own && (!gateway || gateway.state === 'none'));
  const toggle = () => tools.act(
    () => tools.request(`/business/${id}/auto-renew`, 'POST', { enabled: !autoRenew }),
    autoRenew ? t('已关闭自动续费。', 'Automatic renewal is off.') : t('已打开自动续费。', 'Automatic renewal is on.'),
  );
  return (
    <div className="mp-grid">
      <Card title={t('套餐', 'Plan')} action={
        <Badge good={active}>{suspended ? stateName('suspended', t) : active ? t('已开通', 'Open') : validUntil ? t('已到期', 'Ended') : t('未开通', 'Not open')}</Badge>
      }>
        <Facts rows={[
          [t('到期日', 'End date'), validUntil ? dateTime(validUntil, lang) : <None />],
          [t('月费', 'Monthly price'), money(plan.unitCents) + (team ? t(' / 席', ' per seat') : '')],
          own || team ? [t('可选国家', 'Countries'), sharedVpnCountries[lang]] : [t('地区', 'Region'), region ? vpnRegion(region, lang) : <None />],
          ...(own ? [] : [[t('席位', 'Seats'), t(`已占用 ${seats.length} / ${plan.seats}`, `${seats.length} of ${plan.seats} in use`)] as [string, string]]),
        ]} />
        {own ? <p>{t('一个人用一个账号，和其他客户共用服务器，没有固定 IP。', 'One account for one person, on servers shared with other customers, without a fixed IP.')}</p> : team
          ? <p>{t('和其他客户共用服务器，没有固定 IP。按员工人数买席位，每个人自己选国家，随时能换。', 'Servers shared with other customers, without a fixed IP. One seat per employee, and each person chooses a country and can switch at any time.')}</p>
          : <ul className="mp-points">{dedicated.included[lang].map(line => <li key={line}>{line}</li>)}</ul>}
        {!own && <button type="button" className="mp-link" onClick={() => tools.go({ view: 'staff' })}>{t('管理员工席位', 'Manage employee seats')} →</button>}
      </Card>
      {own ? <Card title={t('我的配置', 'My configuration')}>
        {active ? <Access plan={id} tools={tools} /> : <p>{t('开通后，在这里获取配置或扫码。', 'Once the plan is open, get your configuration or scan the code here.')}</p>}
      </Card> : !plain && <Card title={t('网关', 'Gateway')}>
        <Facts rows={[
          [t('网关状态', 'Gateway status'), gateway && gateway.state !== 'none' ? gateway.state === 'failed' ? t('没有开通成功', 'Setup failed') : gateway.state === 'suspended' && !suspended ? stateName('inactive', t) : stateName(gateway.state, t) : <None />],
          [t('固定出口 IP', 'Fixed outbound IP'), gateway?.ipv4 ? <code>{gateway.ipv4}</code> : <None />],
          [t('本月流量（UTC，双向合计）', 'Traffic this month (UTC, both directions)'), traffic ? `${gb(traffic.inbound + traffic.outbound)} / ${gb(traffic.limit)}` : <None />],
          ...(traffic ? [[t('其中下载 / 上传', 'Of which in / out'), `${gb(traffic.inbound)} / ${gb(traffic.outbound)}`] as [string, string]] : []),
        ]} />
        {traffic && <>
          <progress max={traffic.limit} value={traffic.inbound + traffic.outbound} aria-label={t('本月流量', 'Traffic this month')} />
          {traffic.capped && <p className="mp-warn">{t('本月流量已用完，下个月（UTC）恢复。', 'This month’s traffic is used up. It starts again next month (UTC).')}</p>}
          <p className="mp-small">{t('读数时间 ', 'Measured ')}{dateTime(traffic.measuredAt, lang)}</p>
        </>}
        {!active && gateway?.state === 'suspended' && gateway.ipv4 && !suspended && <p>{t('到期后网关和 IP 保留 7 天，这期间重新开通马上恢复，IP 不变。', 'The gateway and its IP are kept for 7 days after the end date. Open the plan again within that time to get them back at once.')}</p>}
      </Card>}
      <Card wide={!plain} title={active ? t('续费', 'Renewal') : t('开通', 'Open this plan')}>
        {active && !suspended ? <>
          <p>{autoRenew
            ? t(`到期时从余额扣 ${money(cost)}，自动续一个月。余额不够就停用。`, `At the end date, ${money(cost)} is taken from your balance for another month. If the balance is too low, the plan stops.`)
            : t('到期后停用，不会扣款。', 'The plan stops at the end date and nothing is charged.')}</p>
          {autoRenew && <Shortage need={cost} balance={ledger.balanceCents} topUp={() => tools.go({ view: 'topups' })} />}
          <button type="button" className="mp-button" disabled={tools.busy} onClick={toggle}>{autoRenew ? t('关闭自动续费', 'Turn off automatic renewal') : t('打开自动续费', 'Turn on automatic renewal')}</button>
        </> : <Open id={id} plan={plans[id]!} balance={ledger.balanceCents} tools={tools} />}
      </Card>
      {!own && active && plans[id]!.seat && <Card wide title={t('我的配置', 'My configuration')}><OwnSeat id={id} plan={plans[id]!} tools={tools} /></Card>}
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
    <button type="button" className="mp-button" disabled={tools.busy} onClick={() => tools.act(() => tools.request(`/business/${id}/invitations`, 'POST', { email: plan.email }), t('席位已分给你，可以获取配置了。', 'The seat is yours. You can get your configuration now.'))}>{t('给我一个席位', 'Give me a seat')}</button>
  </>;
}

function Open({ id, plan: { plan, seats, suspended, regions, gateway }, balance, tools }: { id: PlanId; plan: AdminPlan; balance: number; tools: Admin['tools'] }) {
  const { lang, t } = useLang();
  const team = id === 'team-vpn';
  const shared = id !== 'dedicated-vpn';
  const least = Math.max(1, seats.length);
  const [count, setCount] = useState(String(Math.max(least, team ? plan.seats : 1)));
  const [chosen, setChosen] = useState('');
  const quantity = team ? Number(count) : 1;
  const cost = plan.unitCents * quantity;
  const valid = Number.isSafeInteger(quantity) && quantity >= least;

  if (suspended) return <>
    <p>{t('套餐已暂停，配置都不能用。恢复不收费，有效期不变，恢复后要重新获取配置。', 'This plan is suspended and no configuration works. Resuming is free and does not change the end date. A new configuration is needed afterwards.')}</p>
    <button type="button" className="mp-button mp-main" disabled={tools.busy} onClick={() => tools.act(() => tools.request(`/business/${id}/resume`, 'POST'), t('套餐已恢复。', 'The plan has been resumed.'))}>{t('恢复套餐', 'Resume plan')}</button>
  </>;
  if (gateway?.state === 'deploying') return <div role="status">
    <p><b>{t('正在开通专属网关', 'Your dedicated gateway is being set up')}</b>{gateway.startedAt && Date.now() - Date.parse(gateway.startedAt) >= 60_000 && t(`，已用 ${duration(gateway.startedAt, Date.now(), lang)}`, `, ${duration(gateway.startedAt, Date.now(), lang)} so far`)}</p>
    <p>{t(`通常几分钟，最长 45 分钟，页面会自动更新。${money(cost)} 已冻结，开通成功才扣款；没成功会全部退回余额。`, `This usually takes minutes, and 45 at most. The page updates by itself. ${money(cost)} is held and only charged once it works. If it does not, all of it returns to your balance.`)}</p>
  </div>;
  if (!regions?.length) return <><p>{applyText(t)}</p><a className="mp-button mp-main" href={contactHref(lang, id)}>{t('联系我们开通', 'Request this plan')}</a></>;

  // Shared plans work in every country; the person chooses one when getting the configuration.
  const region = regions.includes(chosen) ? chosen : regions[0];
  const failed = gateway?.state === 'failed';
  async function submit(event: SubmitEvent) {
    event.preventDefault();
    const name = planName(id, lang) + (shared ? '' : ' · ' + vpnRegion(region, lang));
    if (await tools.ask({
      title: t(`开通${name}？`, `Open ${name}?`),
      body: shared ? t(`现在从余额扣 ${money(cost)}，用一个月。`, `${money(cost)} is taken from your balance now for one month.`)
        : t(`现在冻结 ${money(cost)}，网关开通成功才扣款，并从那时起用一个月。`, `${money(cost)} is held now and charged once the gateway works. The month starts then.`),
      action: t('确认开通', 'Open plan'),
    })) await tools.act(
      () => tools.consented(() => tools.request(`/business/${id}/purchase`, 'POST', team ? { region, seats: quantity } : { region })),
      shared ? t('套餐已开通。', 'The plan is open.') : t('已提交，进度见本页。', 'Submitted. Follow the progress on this page.'),
    );
  }
  return (
    <form className="mp-form" onSubmit={submit}>
      {failed && <p className="mp-warn" role="alert">{gateway.failure === 'TIMEOUT' ? t('上次开通超时了，没有扣款，冻结的钱已退回余额。可以再试一次。', 'The last setup took too long. You were not charged, and the held money is back in your balance. You can try again.')
        : t('上次没有开通成功，没有扣款，冻结的钱已退回余额。可以再试一次。', 'The last setup failed. You were not charged, and the held money is back in your balance. You can try again.')}</p>}
      <p>{shared ? t('从余额扣一个月费用，马上开通，到期自动续费。', 'One month is taken from your balance and the plan opens right away. It renews automatically.')
        : t('先冻结一个月费用，自动部署专属网关，开通成功才扣款，之后到期自动续费。', 'One month is held while your gateway is set up, and charged once it works. It then renews automatically.')}</p>
      {shared ? <p>{t(`开通后每个人自己选国家，随时能换：${sharedVpnCountries.zh}。`, `Each person then chooses a country and can switch at any time: ${sharedVpnCountries.en}.`)}</p> : <label>{t('地区', 'Region')}<select name="region" value={region} onChange={event => setChosen(event.target.value)}>{regions.map(one => <option key={one} value={one}>{vpnRegion(one, lang)}</option>)}</select></label>}
      {team && <label>{t('席位数量', 'Number of seats')}<input type="number" min={least} step="1" inputMode="numeric" required value={count} onChange={event => setCount(event.target.value)} /></label>}
      {valid && <Shortage need={cost} balance={balance} topUp={() => tools.go({ view: 'topups' })} />}
      <button className="mp-button mp-main" disabled={tools.busy || (valid && balance < cost)}>{(failed ? t('重试开通', 'Try again') : t('开通一个月', 'Open for one month')) + (valid ? ' · ' + money(cost) : '')}</button>
    </form>
  );
}
