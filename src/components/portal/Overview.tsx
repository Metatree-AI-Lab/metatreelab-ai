import { heldUntil } from './hours';
import { monthOf, spending, spentCents } from './ledger';
import { allPlans, dateTime, money, monthName, planName, regionName } from './text';
import type { Admin } from './types';
import { Badge, Card, None, useLang } from './ui';
import { useMonth } from './useMonth';

const SOON = 7 * 86_400_000;

export default function Overview({ plans, macs, ai, ledger, tools }: Admin) {
  const { lang, t } = useLang();
  const month = monthOf(new Date());
  const { ready, failed, retry } = useMonth(ledger, month);
  const spent = (group: 'vpn' | 'mac' | 'ai') => ready ? money(spentCents(spending(ledger.entries, group, month)))
    : failed ? t('读取失败', 'Not loaded') : t('正在读取…', 'Loading…');
  const running = macs.runs.filter(run => run.state === 'running');
  const ending = allPlans.filter(id => plans[id]?.active && new Date(plans[id].validUntil!).getTime() - Date.now() < SOON);
  const short = running.filter(run => run.endsAt);
  const paused = macs.runs.filter(run => ['pausing', 'paused', 'resuming'].includes(run.state));
  const pauses = macs.rules.holdHours !== undefined;
  const tiles: [string, string, string, Record<string, string>][] = [
    [t('余额', 'Balance'), money(ledger.balanceCents), t('充值和记录', 'Top up and records'), { view: 'topups' }],
    [t('本月 VPN 消费', 'VPN spending this month'), spent('vpn'), t('查看明细', 'View details'), { view: 'spending', type: 'vpn' }],
    [t('本月 Mac 消费', 'Mac spending this month'), spent('mac'), t('查看明细', 'View details'), { view: 'spending', type: 'mac' }],
    ...(ai ? [[t('本月 AI 消费', 'AI spending this month'), spent('ai'), t('管理席位', 'Manage seats'), { view: 'ai-seats' }] as [string, string, string, Record<string, string>]] : []),
    [t('运行中的机器', 'Macs running'), String(running.length), t('查看机器', 'View Macs'), { view: 'macs' }],
  ];
  return (
    <div className="mp-grid">
      <div className="mp-tiles mp-wide">
        {tiles.map(([name, value, link, to]) => (
          <section key={name} className="mp-card">
            <h2>{name}</h2>
            <strong className="mp-big">{value}</strong>
            {to.view === 'topups' && ledger.heldCents > 0 && <p className="mp-small">{t(`另有 ${money(ledger.heldCents)} 冻结中`, `Another ${money(ledger.heldCents)} is held`)}</p>}
            <button type="button" className="mp-link" onClick={() => tools.go(to)}>{link} →</button>
          </section>
        ))}
      </div>
      {failed && <p className="mp-wide" role="alert">{t('本月流水没有读完整。', 'This month’s records were not fully loaded.')} <button type="button" className="mp-link" onClick={retry}>{t('重试', 'Try again')}</button></p>}
      <Card wide title={t('快到期的服务', 'Services ending soon')}>
        {!ending.length && !short.length && !paused.length && <p>{t('7 天内没有套餐到期，6 小时内也没有机器会用完小时数。', 'No plan ends within 7 days, and no Mac will run out of hours within 6 hours.')}</p>}
        <ul className="mp-list">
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
              <span><b>{regionName(run.region, lang)} · {run.name}</b> {run.keepMachine ? t('机器一直保留，每 24 小时最少扣 8 小时', 'Machine kept, at least 8 hours taken per 24 hours') : <>{t('机器保留到 ', 'Machine kept until ')}{heldUntil(run) ? dateTime(heldUntil(run)!, lang) : <None />}</>}</span>
              <Badge>{run.keepMachine ? t('已暂停', 'Paused') : t('已暂停，到期会关机', 'Paused, shuts down when the hold ends')}</Badge>
              <button type="button" className="mp-link" onClick={() => tools.go({ view: 'macs' })}>{t('去继续', 'Resume')} →</button>
            </li>
          ))}
        </ul>
      </Card>
      <p className="mp-wide mp-small">{t(`本月指 ${monthName(month, lang)}，按你所在的时区计算。`, `This month is ${monthName(month, lang)} in your time zone.`)}</p>
    </div>
  );
}
