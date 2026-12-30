import { byDay } from '../../data/enterprise';
import VpnMap from '../enterprise/VpnMap';
import type { PlanId } from './api';
import { amountIn, isOpen } from './billing';
import { heldUntil } from './hours';
import { subscriptionState, waitingFor } from './proxy-pay';
import { monthOf, spending, spentCents, type Group } from './ledger';
import { allPlans, dateTime, isPersonal, money, monthName, planName, regionName } from './text';
import type { Admin } from './types';
import { Badge, Card, None, useLang } from './ui';
import { useMonth } from './useMonth';

const SOON = 7 * 86_400_000;

export default function Overview({ plans, personal, macs, ai, proxyPay, billing, ledger, tools }: Admin) {
  const { lang, t } = useLang();
  const name = (id: PlanId) => planName(id, lang, personal);
  const month = monthOf(new Date());
  const { ready, failed, retry } = useMonth(ledger, month);
  const spent = (group: Group) => ready ? money(spentCents(spending(ledger.entries, group, month)))
    : failed ? t('读取失败', 'Not loaded') : t('正在读取…', 'Loading…');
  const running = macs.runs.filter(run => run.state === 'running');
  const ending = allPlans.filter(id => plans[id]?.active && new Date(plans[id].validUntil!).getTime() - Date.now() < SOON);
  const short = running.filter(run => run.endsAt);
  const paused = macs.runs.filter(run => ['pausing', 'paused', 'resuming'].includes(run.state));
  const pauses = macs.rules.holdHours !== undefined;
  const subscriptions = proxyPay?.subscriptions ?? [];
  const live = subscriptions.filter(item => item.state !== 'ended');
  const months: [string, string, Record<string, string>][] = [
    [t('VPN', 'VPN'), spent('vpn'), { view: 'spending', type: 'vpn' }],
    ...(ai ? [['AI', spent('ai'), { view: 'spending', type: 'ai' }] as [string, string, Record<string, string>]] : []),
    [t('云端 Mac', 'Cloud Mac'), spent('mac'), { view: 'spending', type: 'mac' }],
    ...(subscriptions.length ? [[t('代付订阅', 'Subscriptions'), spent('proxy-pay'), { view: 'spending', type: 'proxy-pay' }] as [string, string, Record<string, string>]] : []),
  ];
  const asking = waitingFor(subscriptions, ledger.balanceCents);
  const profile = billing && !billing.profile.country;
  const unpaid = billing?.requests.filter(isOpen) ?? [];
  const empty = ledger.balanceCents <= 0;
  const broken = allPlans.filter(id => plans[id]?.suspended || (!plans[id]?.active && plans[id]?.gateway?.state === 'failed'));
  const waiting = allPlans.filter(id => plans[id]?.active && plans[id]?.seat === 'invited');
  const todo = Boolean(ending.length || short.length || paused.length || profile || unpaid.length || empty || broken.length || waiting.length || asking.length);
  const seats = ai?.seats ?? [];
  const on = (id: PlanId) => Boolean(plans[id]?.active || plans[id]?.suspended);
  const serviceIds: PlanId[] = personal ? allPlans : ['team-vpn', 'light-vpn', 'dedicated-vpn'];
  const services: [string, string, boolean, Record<string, string>][] = [
    // Of the two personal plans, the other one is no news while one is open.
    ...serviceIds.filter(id => plans[id] && !(personal && isPersonal(id) && !on(id) && allPlans.some(other => isPersonal(other) && on(other)))).map((id): [string, string, boolean, Record<string, string>] => {
      const plan = plans[id]!;
      return [name(id), plan.renewalPending ? t('等待续费', 'Renewal due') : plan.suspended ? t('已暂停', 'Suspended') : plan.active ? isPersonal(id) ? t('已开通', 'Open') : t(`已开通，席位用了 ${plan.seats.length} / ${plan.plan.seats}`, `Open, ${plan.seats.length} of ${plan.plan.seats} seats used`)
        : plan.gateway?.state === 'deploying' ? t('正在开通', 'Being set up') : t('未开通', 'Not open'), plan.active, { view: 'vpn', plan: id }];
    }),
    ...(ai ? [[t('AI 会员', 'AI membership'), seats.length ? t(`${seats.length} 个席位，${seats.filter(seat => !seat.userId).length} 个没分配`, `${seats.length} seats, ${seats.filter(seat => !seat.userId).length} free`) : t('还没有席位', 'No seats yet'), seats.length > 0, { view: 'ai-seats' }] as [string, string, boolean, Record<string, string>]] : []),
    [t('云端 Mac', 'Cloud Mac'), running.length ? t(`${running.length} 台运行中`, `${running.length} running`) : macs.hours.some(item => item.minutesLeft > 0) ? t('没有机器在运行', 'None running') : macs.available ? t('还没有小时数', 'No hours yet') : t('提交申请后由我们开通', 'Opened by us on request'), running.length > 0, { view: 'macs' }],
    ...(proxyPay && (proxyPay.open || live.length) ? [[t('代付订阅', 'Subscription payments'), live.length === 1 ? subscriptionState(live[0], lang, t).text : live.length ? t(`${live.length} 个订阅`, `${live.length} subscriptions`) : t('还没有订阅', 'None yet'), live.length > 0 && !asking.length, { view: 'proxy-pay' }] as [string, string, boolean, Record<string, string>]] : []),
  ];
  return (
    <div className="mp-grid">
      <section className="mp-card mp-money">
        <VpnMap />
        <h2>{t('余额', 'Balance')}</h2>
        <strong className="mp-huge">{money(ledger.balanceCents)}</strong>
        {ledger.heldCents > 0 && <p className="mp-small">{t(`另有 ${money(ledger.heldCents)} 冻结中`, `Another ${money(ledger.heldCents)} is held`)}</p>}
        <button type="button" className="mp-button mp-main" onClick={() => tools.go({ view: 'topups' })}>{t('充值', 'Top up')}</button>
      </section>
      <Card title={t('待办', 'To do')}>
        {!todo && <p className="mp-empty">{t('没有要处理的事。7 天内没有套餐到期，6 小时内也没有机器会用完小时数。', 'Nothing to do. No plan ends within 7 days, and no Mac will run out of hours within 6 hours.')}</p>}
        <ul className="mp-list mp-todo">
          {profile && <li><span><b>{t('填开票资料', 'Enter your billing details')}</b> {t('填好才能在线充值', 'Needed before you can top up online')}</span><button type="button" className="mp-link" onClick={() => tools.go({ view: 'billing' })}>{t('去填写', 'Enter')} →</button></li>}
          {empty && <li><span><b>{t('余额是零', 'Your balance is empty')}</b> {t('服务都从余额扣款，先充值再开通', 'Services are paid from your balance, so top up first')}</span><button type="button" className="mp-link" onClick={() => tools.go({ view: 'topups' })}>{t('去充值', 'Top up')} →</button></li>}
          {unpaid.map(request => <li key={request.id}><span><b>{t(`付款单 ${request.number}`, `Payment request ${request.number}`)}</b> {amountIn(request.amountCents, request.currency)}</span><button type="button" className="mp-link" onClick={() => tools.go({ view: 'billing' })}>{t('查看收款账户', 'View account to pay')} →</button></li>)}
          {broken.map(id => <li key={id + ' broken'}><span><b>{planName(id, lang)}</b> {plans[id]!.suspended ? t('套餐已暂停，配置都不能用', 'The plan is suspended and no configuration works') : t('上次没有开通成功，没有扣款', 'The last setup failed and you were not charged')}</span><button type="button" className="mp-link" onClick={() => tools.go({ view: 'vpn', plan: id })}>{plans[id]!.suspended ? t('去恢复', 'Resume') : t('再试一次', 'Try again')} →</button></li>)}
          {waiting.map(id => <li key={id + ' seat'}><span><b>{planName(id, lang)}</b> {t('有一个席位留给你，接受后就能获取配置', 'A seat is reserved for you. Accept it to get your configuration')}</span><button type="button" className="mp-link" onClick={() => tools.go({ view: 'vpn', plan: id })}>{t('去接受', 'Accept')} →</button></li>)}
          {asking.map(({ item, why }) => <li key={item.id}><span><b>{t('代付订阅', 'Subscription')} {item.planName}</b> {why === 'action' ? t('需要你处理，处理好我们才能接着付', 'We need something from you before we can pay') : why === 'paused' ? t('已暂停代付，没有续订', 'Paused and not renewed') : t(`续订需要 ${money(item.next.cents)}，余额不足`, `Renewal needs ${money(item.next.cents)}, balance too low`)}</span><button type="button" className="mp-link" onClick={() => tools.go({ view: why === 'short' ? 'topups' : 'proxy-pay' })}>{why === 'short' ? t('去充值', 'Top up') : t('去处理', 'Open')} →</button></li>)}
          {ending.map(id => {
            const plan = plans[id]!;
            const cost = plan.plan.unitCents * (id === 'team-vpn' ? plan.plan.seats : 1);
            const enough = ledger.balanceCents >= cost;
            return (
              <li key={id}>
                <span><b>{planName(id, lang)}</b> {t('到期日 ', 'Ends ')}{dateTime(plan.validUntil!, lang)}</span>
                <Badge good={plan.autoRenew && enough}>
                  {!plan.autoRenew ? t('到期后停用', 'Stops at the end date')
                    : enough ? t(`到期自动续费 ${money(cost)}`, `Renews for ${money(cost)}`)
                    : t(`续费需要 ${money(cost)}，余额不足`, `Renewal needs ${money(cost)}, balance too low`)}
                </Badge>
                <button type="button" className="mp-link" onClick={() => tools.go({ view: 'vpn', plan: id })}>{t('管理', 'Manage')} →</button>
              </li>
            );
          })}
          {short.map(run => (
            <li key={run.id}>
              <span><b>{regionName(run.region, lang)} · {run.name}</b> {t('小时数预计用到 ', 'Hours expected to last until ')}{dateTime(run.endsAt!, lang)}</span>
              <Badge>{pauses ? t('用完会自动暂停', 'Pauses when the hours run out') : t('用完会自动关机', 'Shuts down when the hours run out')}</Badge>
              <button type="button" className="mp-link" onClick={() => tools.go({ view: 'macs' })}>{t('加买小时数', 'Buy more hours')} →</button>
            </li>
          ))}
          {paused.map(run => (
            <li key={run.id}>
              <span><b>{regionName(run.region, lang)} · {run.name}</b> {run.keepMachine ? byDay(run.model) ? t('机器一直保留，每天扣一天', 'Machine kept, one day taken per day') : t('机器一直保留，每 24 小时最少扣 8 小时', 'Machine kept, at least 8 hours taken per 24 hours') : <>{t('机器保留到 ', 'Machine kept until ')}{heldUntil(run) ? dateTime(heldUntil(run)!, lang) : <None />}</>}</span>
              <Badge>{run.keepMachine ? t('已暂停', 'Paused') : t('已暂停，到期会关机', 'Paused, shuts down when the hold ends')}</Badge>
              <button type="button" className="mp-link" onClick={() => tools.go({ view: 'macs' })}>{t('去继续', 'Resume')} →</button>
            </li>
          ))}
        </ul>
      </Card>
      <Card title={t('服务', 'Services')}>
        <ul className="mp-list">{services.map(([name, state, good, to]) => <li key={name}><span><b>{name}</b></span><Badge good={good}>{state}</Badge><button type="button" className="mp-link" aria-label={t(`查看${name}`, `View ${name}`)} onClick={() => tools.go(to)}>{t('查看', 'View')} →</button></li>)}</ul>
      </Card>
      <section className="mp-card">
        <h2>{t(`${monthName(month, lang)}消费`, `Spending in ${monthName(month, lang)}`)}</h2>
        <ul className="mp-list">{months.map(([name, value, to]) => <li key={name}><span>{name}</span><b>{value}</b><button type="button" className="mp-link" aria-label={t(`${name} 消费明细`, `${name} spending details`)} onClick={() => tools.go(to)}>{t('明细', 'Details')} →</button></li>)}</ul>
      </section>
      {failed && <p className="mp-wide" role="alert">{t('本月流水没有读完整。', 'This month’s records were not fully loaded.')} <button type="button" className="mp-link" onClick={retry}>{t('重试', 'Try again')}</button></p>}
      <p className="mp-wide mp-small">{t('月份按你所在的时区计算。', 'Months are in your time zone.')}</p>
    </div>
  );
}
