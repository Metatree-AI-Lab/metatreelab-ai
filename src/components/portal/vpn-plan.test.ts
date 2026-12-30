import assert from 'node:assert/strict';
import test from 'node:test';
import type { AdminPlan } from './api';
import { vpnSelection } from './vpn-plan.ts';

const price = (unitCents: number, updates: Partial<AdminPlan> = {}): AdminPlan => ({
  admin: true, company: '', plan: { unitCents, seats: 1 }, active: false, suspended: false, autoRenew: false, seats: [], ...updates,
});

test('a company sees Team first and can select Light without changing accounts', () => {
  const plans = { 'team-vpn': price(1900), 'light-vpn': price(900), 'dedicated-vpn': price(30600) };
  assert.deepEqual(vpnSelection(plans, false, null).shared, ['team-vpn', 'light-vpn']);
  assert.equal(vpnSelection(plans, false, null).id, 'team-vpn');
  assert.equal(vpnSelection(plans, false, 'light-vpn').id, 'light-vpn');
  assert.equal(vpnSelection(plans, false, 'dedicated-vpn').id, 'dedicated-vpn');
});

test('existing company contracts and explicit links take priority over the recommendation', () => {
  const now = Date.parse('2026-12-30T00:00:00Z');
  const plans = { 'team-vpn': price(1900), 'light-vpn': price(900, { active: true, validUntil: '2027-01-15' }) };
  assert.equal(vpnSelection(plans, false, null, now).id, 'light-vpn');
  assert.equal(vpnSelection(plans, false, 'team-vpn', now).paidAlternative, 'light-vpn');
  assert.equal(vpnSelection(plans, false, null, now).recommendTeam, false);
  plans['light-vpn'] = price(900, { validUntil: '2026-12-10' });
  assert.equal(vpnSelection(plans, false, null, now).id, 'light-vpn');
  assert.equal(vpnSelection(plans, false, 'team-vpn', now).paidAlternative, undefined);
});

test('the personal purchase and the active dedicated server retain their entry points', () => {
  const plans = { 'light-vpn': price(900), 'basic-vpn': price(1900), 'dedicated-vpn': price(30600, { active: true }) };
  assert.equal(vpnSelection(plans, true, 'basic-vpn').id, 'basic-vpn');
  assert.equal(vpnSelection(plans, true, null).id, 'light-vpn');
  assert.equal(vpnSelection(plans, false, null).id, 'dedicated-vpn');
});

test('companies always see Dedicated alongside Team and Light, even before a server exists', () => {
  for (const active of [false, true]) {
    const plans = { 'team-vpn': price(1900, { active }), 'light-vpn': price(900) };
    for (const plan of [null, 'team-vpn', 'light-vpn', 'dedicated-vpn']) {
      const view = vpnSelection(plans, false, plan);
      assert.deepEqual(view.shared, ['team-vpn', 'light-vpn']);
      assert.equal(view.showServerChoice, true);
      assert.equal(view.id, plan ?? 'team-vpn');
    }
  }
});
