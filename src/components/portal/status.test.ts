import assert from 'node:assert/strict';
import test from 'node:test';
import { describe, ours, type Maintenance, type Outage, type ServiceStatus } from './status.ts';

const t = (zh: string) => zh;
const time = (iso: string) => iso;
const japan = { zh: '日本', en: 'Japan' };
const outage: Outage = { kind: 'outage', service: 'enterprise-vpn', regions: [japan], startedAt: 'A', endedAt: null, dedicated: false, planned: false, withdrawn: false };
const work: Maintenance = { kind: 'maintenance', service: 'enterprise-vpn', regions: [japan], startsAt: '2027-01-05T00:00:00Z', minutes: 30, configChanges: true, reason: null, finishedAt: null, cancelledAt: null };
const before = Date.parse('2027-01-04T00:00:00Z');

test('leaves out the service of another brand everywhere', () => {
  const other = { ...outage, service: 'member-vpn' };
  const status: ServiceStatus = {
    checkEveryMinutes: 5, historyDays: 90, recordedSince: null,
    regions: [{ service: 'member-vpn', region: 'japan', name: japan, state: 'ok', checkedAt: null }],
    current: [other, outage], maintenance: [{ ...work, service: 'member-vpn' }], history: [other],
  };
  const { regions, current, maintenance, history } = ours(status);
  assert.deepEqual([regions, current, maintenance, history], [[], [outage], [], []]);
});

test('says whether an outage is over and how it ended', () => {
  assert.match(describe(outage, 'zh', t, time).lines[0], /还没恢复/);
  assert.match(describe({ ...outage, endedAt: 'B' }, 'zh', t, time).lines[0], /B 恢复/);
  assert.match(describe({ ...outage, endedAt: 'B', withdrawn: true }, 'zh', t, time).lines[0], /B 停用/);
});

test('names the stage of maintenance and whether to import again', () => {
  const at = (over: object, now = before) => describe({ ...work, ...over }, 'zh', t, time, now);
  assert.match(at({}).title, /计划维护/);
  assert.match(at({}, Date.parse(work.startsAt)).title, /正在维护/);
  assert.match(at({ cancelledAt: 'C' }).title, /已取消/);
  assert.ok(at({}).lines.some(line => line.includes('重新扫一次码')));
  assert.ok(at({ configChanges: false }).lines.some(line => line.includes('不用重新扫码')));
  assert.ok(!at({ service: 'cloud-mac' }).lines.some(line => line.includes('扫码')));
});
