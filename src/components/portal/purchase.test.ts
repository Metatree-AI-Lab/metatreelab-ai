import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aiSeatActions } from './actions.ts';
import type { Person, Request } from './api.ts';
import { buyFor, onlyUser } from './purchase.ts';

const person = (id: string, role: Person['role'], status: Person['status'] = 'active'): Person => ({ id, role, status, name: '', email: id + '@company.com' });

test('a single seat has one possible user only while the administrator is alone', () => {
  const admin = person('a', 'admin');
  assert.equal(onlyUser([admin]), admin);
  assert.equal(onlyUser([admin, person('b', 'member', 'inactive')]), admin);
  assert.equal(onlyUser([admin, person('b', 'member')]), undefined);
  assert.equal(onlyUser([person('b', 'member')]), undefined);
  assert.equal(onlyUser(null), undefined);
});

test('the seat that was bought goes to the buyer', async () => {
  const sent: [string, string?, object?][] = [];
  const request = (async (path: string, method?: string, body?: object) => {
    sent.push([path, method, body]);
    return method === 'POST' ? { status: 'done', seats: ['seat-1'] } : undefined;
  }) as Request;
  const actions = aiSeatActions({ request, requestIds: {}, consented: send => send() });
  assert.equal(await buyFor(() => actions.buy('plus', 'month', 1, 4900), bought => actions.assign(bought.seats[0], 'a')), true);
  assert.deepEqual(sent[1], ['/business/ai/seats/seat-1/user', 'PUT', { userId: 'a' }]);
});

test('a seat that could not be handed over is still bought, and nothing is handed over without a purchase', async () => {
  assert.equal(await buyFor(async () => 1, () => Promise.reject(new Error('offline'))), false);
  assert.equal(await buyFor(async () => 1), false);
  await assert.rejects(buyFor(() => Promise.reject(new Error('refused')), () => assert.fail('handed over')), /refused/);
});
