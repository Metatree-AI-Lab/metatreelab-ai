import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEGAL_VERSION } from '../../data/legal-version.mjs';
import { macActions, withConsent } from './actions.ts';
import { ApiError, type Request } from './api.ts';

/** Refuses with these in turn, then accepts. */
function server(...refusals: ApiError[]) {
  const sent: [string, any][] = [];
  const request = (async (path: string, _method?: string, body?: object) => {
    sent.push([path, body]);
    if (path !== '/business/consents' && refusals.length) throw refusals.shift();
  }) as Request;
  return { sent, request };
}
const missing = () => new ApiError(409, 'LEGAL_NOT_ACCEPTED');
const versions = { termsVersion: LEGAL_VERSION, privacyVersion: LEGAL_VERSION };

test('hours are bought under the same ID after the terms are accepted', async () => {
  const { sent, request } = server(missing());
  const ids = {};
  await macActions({ request, requestIds: ids, consented: send => withConsent(request, async () => true, send) }).buy('m4', 24);
  assert.deepEqual(sent.map(([path]) => path), ['/business/cloud-macs/hours', '/business/consents', '/business/cloud-macs/hours']);
  assert.deepEqual(sent[1][1], versions);
  assert.ok(sent[0][1].requestId);
  assert.deepEqual(sent[2][1], sent[0][1]);
  assert.deepEqual(ids, {});
});

test('an unclear result after the consent keeps the ID for the next try', async () => {
  const { sent, request } = server(missing(), new ApiError(502));
  const ids: Record<string, string> = {};
  const { buy } = macActions({ request, requestIds: ids, consented: send => withConsent(request, async () => true, send) });
  await assert.rejects(buy('m4', 24), { status: 502 });
  await buy('m4', 24);
  assert.equal(new Set(sent.filter(([path]) => path.endsWith('/hours')).map(([, body]) => body.requestId)).size, 1);
});

test('nothing is accepted or sent again after a no, and other refusals do not ask', async () => {
  const no = server(missing());
  await assert.rejects(withConsent(no.request, async () => false, () => no.request('/buy')), { code: 'LEGAL_NOT_ACCEPTED' });
  assert.equal(no.sent.length, 1);
  const other = server(new ApiError(409, 'SEATS_IN_USE'));
  await assert.rejects(withConsent(other.request, () => assert.fail('asked'), () => other.request('/buy')), { code: 'SEATS_IN_USE' });
});
