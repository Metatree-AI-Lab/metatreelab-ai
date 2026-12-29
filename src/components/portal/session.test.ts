import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { accountOf, changedAccount, clearSession, readSession, saveSession, signOut } from './session.ts';

const KEY = 'metatree-portal';
class Store {
  items = new Map<string, string>();
  getItem(key: string) { return this.items.get(key) ?? null; }
  setItem(key: string, value: string) { this.items.set(key, value); }
  removeItem(key: string) { this.items.delete(key); }
}
let shared: Store, tab: Store;
const use = (name: string, store: unknown) => Object.defineProperty(globalThis, name, { value: store, configurable: true, writable: true });
const newTab = () => use('sessionStorage', tab = new Store());
beforeEach(() => { use('localStorage', shared = new Store()); newTab(); });
const good = (token = 'a') => ({ token, expiresAt: Date.now() + 60_000 });
const old = (token = 'a') => ({ token, expiresAt: Date.now() - 1 });
const jwt = (sub: string) => `h.${Buffer.from(JSON.stringify({ sub, name: '公司>>>???' })).toString('base64url')}.s`;

test('a new tab finds the session, with the same end', () => {
  const session = saveSession(good());
  newTab();
  assert.deepEqual(readSession(), session);
});
test('signing out ends the token on the server, and the browser forgets it even without a connection', async () => {
  const calls: [string, RequestInit][] = [];
  for (const online of [true, false]) {
    use('fetch', (url: string, init: RequestInit) => { calls.push([url, init]); return online ? Promise.resolve({}) : Promise.reject(new TypeError('offline')); });
    const done = signOut('https://api.example', saveSession(good('t')));
    assert.equal(readSession(), null);
    await done;
  }
  assert.equal(calls.length, 2);
  for (const [url, init] of calls) {
    assert.equal(url, 'https://api.example/business/auth/logout');
    assert.equal(init.method, 'POST');
    assert.equal(init.keepalive, true);
    assert.deepEqual(init.headers, { Authorization: 'Bearer t' });
  }
});
test('signing out leaves nothing behind', () => {
  saveSession(good());
  tab.setItem(KEY, JSON.stringify(good('b')));
  clearSession();
  assert.equal(readSession(), null);
  assert.equal(shared.items.size + tab.items.size, 0);
});
test('an expired session is reported once and removed', () => {
  saveSession(old());
  assert.equal(readSession(), 'expired');
  assert.equal(shared.items.size, 0);
  assert.equal(readSession(), null);
});
test('a session kept by the earlier version moves over', () => {
  const session = good();
  tab.setItem(KEY, JSON.stringify(session));
  assert.deepEqual(readSession(), session);
  assert.equal(tab.items.size, 0);
  newTab();
  assert.deepEqual(readSession(), session);
});
test('it does not replace a session the browser already has, unless that one has expired', () => {
  saveSession(good('new'));
  tab.setItem(KEY, JSON.stringify(good('old')));
  assert.equal((readSession() as { token: string }).token, 'new');
  assert.equal(tab.items.size, 0);
  shared.setItem(KEY, JSON.stringify(old('new')));
  tab.setItem(KEY, JSON.stringify(good('old')));
  assert.equal((readSession() as { token: string }).token, 'old');
});
test('unreadable content counts as signed out', () => {
  for (const text of ['{', '1', '{"token":1}', '{"token":"a"}']) {
    shared.setItem(KEY, text);
    assert.equal(readSession(), null);
  }
});
test('without shared storage the session stays in this tab', () => {
  Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('SecurityError'); }, configurable: true });
  const session = saveSession(good());
  assert.deepEqual(readSession(), session);
  clearSession();
  assert.equal(readSession(), null);
});
test('only another account counts as a change', () => {
  assert.equal(accountOf(jwt('one')), 'one');
  assert.equal(accountOf('x'), undefined);
  assert.equal(changedAccount(jwt('one')), false);
  assert.equal(changedAccount(jwt('one')), false);
  assert.equal(changedAccount('x'), false);
  assert.equal(changedAccount(jwt('two')), true);
  assert.equal(changedAccount(jwt('two')), false);
});
