import type { AdminPlan, PlanId } from './api';
import { personalIds } from './text.ts';

type Plans = Partial<Record<PlanId, AdminPlan>>;
const companyShared: PlanId[] = ['team-vpn', 'light-vpn'];
const current = (plan?: AdminPlan) => Boolean(plan?.active || plan?.suspended || plan?.renewalPending);

export function vpnSelection(plans: Plans, personal: boolean, wanted: string | null, now = Date.now()) {
  const shared = (personal ? personalIds : companyShared).filter(id => plans[id]);
  const own = plans['dedicated-vpn'];
  const hasServer = Boolean(own && (current(own) || own.validUntil || (own.gateway && own.gateway.state !== 'none')));
  const active = shared.find(id => plans[id]?.active) ?? shared.find(id => plans[id]?.suspended) ?? shared.find(id => plans[id]?.renewalPending);
  const explicit = shared.find(id => id === wanted);
  const previous = shared.filter(id => plans[id]?.validUntil)
    .sort((a, b) => Date.parse(plans[b]!.validUntil!) - Date.parse(plans[a]!.validUntil!))[0];
  const chosen = personal ? active ?? explicit ?? shared[0]
    : explicit ?? active ?? (hasServer ? 'dedicated-vpn' : previous ?? shared[0]);
  const id = wanted === 'dedicated-vpn' ? wanted : chosen ?? 'dedicated-vpn';
  const running = id === 'dedicated-vpn' ? hasServer : current(plans[id]);
  const paidAlternative = personal || id === 'dedicated-vpn' ? undefined
    : shared.find(one => one !== id && (plans[one]?.renewalPending || Date.parse(plans[one]?.validUntil ?? '') > now));
  return {
    id, shared, active, hasServer, running, paidAlternative,
    showServerChoice: !personal || id === 'dedicated-vpn' || hasServer,
    recommendTeam: !personal && !active && !hasServer && !previous,
  };
}
