import type { Macs, MemberPlan, PlanId } from './api';
import Access from './VpnAccess';
import { MacDesk } from './MacsView';
import { allPlans, planName, stateName } from './text';
import StatusView from './StatusView';
import type { Tools } from './types';
import { Badge, Card, useLang } from './ui';

export default function MemberView({ plans, macs, tools }: { plans: Partial<Record<PlanId, MemberPlan>>; macs: Macs | null; tools: Tools }) {
  const { lang, t } = useLang();
  const own = allPlans.filter(id => (plans[id]?.seat ?? 'none') !== 'none');
  return (
    <>
      <div className="mp-grid">
        {!own.length && <Card wide title={t('还没有 VPN 席位', 'No VPN seat yet')}>
          <p>{t('请让企业管理员给你分配席位。分配后点“刷新”就能看到邀请。', 'Ask your company administrator for a seat, then choose Refresh to see the invitation.')}</p>
        </Card>}
        {own.map(id => {
          const { seat } = plans[id]!;
          return (
            <Card key={id} wide title={planName(id, lang)} action={<Badge good={seat === 'assigned'}>{stateName(seat, t)}</Badge>}>
              {seat === 'invited' ? <>
                <p>{t('管理员邀请你使用这个 VPN，接受后席位生效。', 'Your administrator invited you to this VPN. Accept to activate your seat.')}</p>
                <p className="mp-small">{t('公司能看到你有没有席位、有没有领配置，看不到你访问了哪些网址，也没有你一个人的流量。', 'Your company can see whether you have a seat and collected your configuration. It cannot see the addresses you visit, and there is no traffic figure for you alone.')}</p>
                <button type="button" className="mp-button mp-main" disabled={tools.busy} onClick={() => tools.act(
                  () => tools.request(`/business/${id}/accept`, 'POST'), t('席位已生效。', 'Your seat is active.'),
                )}>{t('接受邀请', 'Accept invitation')}</button>
              </> : <Access plan={id} tools={tools} />}
            </Card>
          );
        })}
      </div>
      {macs && <section className="mp-section"><h2>{t('云端 Mac', 'Cloud Mac')}</h2><MacDesk macs={macs} balance={null} tools={tools} /></section>}
      <section className="mp-section"><h2>{t('服务状态', 'Service status')}</h2><StatusView tools={tools} /></section>
    </>
  );
}
