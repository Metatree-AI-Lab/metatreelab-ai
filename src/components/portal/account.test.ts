import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Entry } from './api.ts';
import { invitationRefused, origin, endedBy, endedText, refusedText, passwordProblem, passwordRefused, registrationBody, registrationProblem, registrationRefused, type Registration } from './account.ts';
import { isSpending, spending, spentCents } from './ledger.ts';
import { describe, spendingCsv } from './statement.ts';
import { stopText, translate } from './text.ts';

const zh = translate('zh'), en = translate('en');
const entry = (kind: string, item: string, amountCents: number, more = {}) =>
  ({ id: item + kind, kind, item, amountCents, balanceAfterCents: 0, at: new Date().toISOString(), ...more }) as Entry;

test('a balance adjustment has a name and is not spending', () => {
  const adjusted = [entry('adjustment', 'adjustment', 5000), entry('adjustment', 'adjustment', -2000)];
  const all = [...adjusted, entry('charge', 'team-vpn', -3800, { quantity: 2 })];
  assert.equal(describe(adjusted[0], 'zh').type, '余额调整');
  assert.equal(describe(adjusted[1], 'en').product, 'Balance adjustment');
  assert.equal(spentCents(spending(all, 'vpn')), 3800);
  assert.equal(spentCents(spending(all, 'all')), 3800);
  // Everything left out of spending is on the Top-ups page.
  assert.deepEqual(all.filter(one => !isSpending(one)), adjusted);
});

test('entries of a kind or item not known yet still show', () => {
  for (const lang of ['zh', 'en'] as const) for (const one of [entry('charge', 'new-thing', -100, { quantity: 3 }), entry('new-kind', 'constructor', 5), entry('new-kind', 'team-vpn', 5)]) {
    const about = describe(one, lang);
    for (const value of Object.values(about)) assert.equal(typeof value, 'string');
    assert.ok(about.type && about.product);
    assert.ok(spendingCsv([one], lang).includes(about.product));
  }
  const unknown = entry('charge', 'new-thing', -100);
  assert.equal(spentCents(spending([unknown], 'all')), 100);
  assert.deepEqual([...spending([unknown], 'vpn'), ...spending([unknown], 'mac')], []);
});

test('every reason for a shutdown is explained, known or not', () => {
  assert.equal(stopText('user', zh), '');
  assert.equal(stopText(undefined, zh), '');
  assert.equal(stopText('fault', zh), '机器故障，已退回当前 24 小时内扣的小时数');
  const texts = ['hours', 'held', 'fault', 'staff', 'suspended', 'something-new'].map(reason => stopText(reason, en));
  assert.equal(new Set(texts).size, 6);
  assert.ok(texts.every(Boolean));
});

test('a suspended company is explained by role', () => {
  const me = (role: string, status = 'active', company = 'suspended') => ({ role, status, business: { name: 'North', status: company } });
  assert.equal(endedBy(me('admin')), 'suspended-admin');
  assert.equal(endedBy(me('member')), 'suspended-member');
  assert.equal(endedBy(me('member', 'inactive')), 'denied');
  assert.equal(endedBy(me('admin', 'active', 'active')), 'denied');
  assert.equal(endedBy(null), 'denied');
  assert.deepEqual(endedText('suspended-admin', zh), { text: '企业账号已暂停，请联系我们。', contact: true });
  assert.match(endedText('suspended-member', zh)!.text, /联系企业管理员/);
  assert.equal(endedText('suspended-member', en)!.contact, undefined);
  assert.match(refusedText(zh).text, /员工请联系企业管理员，管理员请联系我们/);
});

const form: Registration = { personal: false, company: ' Acme ', size: '1-10', name: 'Lee', title: '', phone: '', email: ' lee@acme.test ', code: '123456', password: '12345678' };
test('the registration form names the first thing to correct', () => {
  assert.equal(registrationProblem(form, zh), undefined);
  const wrong: [Partial<Registration>, string][] = [
    [{ company: ' ' }, 'company'], [{ name: '' }, 'name'], [{ email: '' }, 'email'], [{ email: 'lee@acme' }, 'email'],
    [{ code: '12345' }, 'code'], [{ password: '1234567' }, 'password'], [{ name: '', password: '' }, 'name'],
  ];
  for (const [change, field] of wrong) assert.equal(registrationProblem({ ...form, ...change }, en)?.field, field);
});

test('registration sends every field the server requires, trimmed', () => {
  assert.deepEqual(registrationBody(form, en), {
    businessName: 'Acme', industry: '', size: '1-10', contactName: 'Lee', contactTitle: 'Administrator', contactPhone: '',
    contactEmail: 'lee@acme.test', verificationCode: '123456', password: '12345678',
  });
});

test('a personal account needs no company details and sends none', () => {
  const own = { ...form, personal: true, company: '' };
  assert.equal(registrationProblem(own, zh), undefined);
  assert.equal(registrationProblem({ ...own, name: '' }, zh)?.field, 'name');
  assert.deepEqual(registrationBody(own, en), {
    accountType: 'personal', contactName: 'Lee', contactEmail: 'lee@acme.test', verificationCode: '123456', password: '12345678',
  });
});

test('refusals of the server are explained in both languages', () => {
  for (const [code, field] of [['该邮箱已注册', 'email'], ['该企业已注册', 'email'], ['验证码错误', 'code'], ['验证码已过期，请重新获取', 'code'], ['验证码错误次数过多，请重新获取', 'code']]) {
    assert.equal(registrationRefused(code, zh)?.field, field);
    assert.doesNotMatch(registrationRefused(code, en)!.text, /[\u4e00-\u9fff]/);
  }
  assert.equal(registrationRefused('something else', en), undefined);
});

test('a suspended company is explained by role at sign-in once the server sends it', () => {
  assert.deepEqual(refusedText(zh, 'admin'), endedText('suspended-admin', zh));
  assert.deepEqual(refusedText(en, 'member'), endedText('suspended-member', en));
  for (const role of [undefined, '', 'owner']) assert.deepEqual(refusedText(zh, role), refusedText(zh));
});

test('a new password is checked before it is sent', () => {
  assert.equal(passwordProblem({ password: '12345678' }, en), undefined);
  assert.equal(passwordProblem({ current: 'old-password', password: '12345678' }, en), undefined);
  assert.equal(passwordProblem({ current: '', password: '12345678' }, en)?.field, 'current');
  assert.equal(passwordProblem({ current: 'old-password', password: '1234567' }, en)?.field, 'password');
  assert.equal(passwordProblem({ current: '12345678', password: '12345678' }, en)?.field, 'password');
});

test('refused passwords and links are explained in both languages', () => {
  assert.equal(passwordRefused('当前密码错误', zh)?.field, 'current');
  assert.match(passwordRefused('重置链接无效或已过期', zh)!.text, /重新发送/);
  for (const code of ['当前密码错误', '重置链接无效或已过期']) assert.doesNotMatch(passwordRefused(code, en)!.text, /[\u4e00-\u9fff]/);
  assert.equal(passwordRefused('PASSWORD_TOO_SHORT', en)?.field, 'password');
  assert.equal(registrationRefused('PASSWORD_TOO_SHORT', zh)?.field, 'password');
  assert.equal(passwordRefused('other', en), undefined);
});

test('an invitation that cannot be used says what to do next', () => {
  for (const code of ['该邀请已被使用', '该邮箱已注册']) assert.equal(invitationRefused(code, zh)?.signIn, true);
  for (const code of ['邀请链接已过期', '邀请链接无效']) assert.equal(invitationRefused(code, zh)?.contact, true);
  for (const code of ['该邀请已被使用', '该邮箱已注册', '邀请链接已过期', '邀请链接无效']) assert.doesNotMatch(invitationRefused(code, en)!.text, /[\u4e00-\u9fff]/);
  assert.equal(invitationRefused(undefined, en), undefined);
});

test('account requests say where they come from and in which language', () => {
  assert.deepEqual(origin('zh'), { source: 'metatree', locale: 'zh' });
});

test('the code is left out where the server does not ask for it', () => {
  const form: Registration = { personal: true, name: 'Lee', title: '', phone: '', company: '', size: '1-10', email: 'lee@acme.test', code: '', password: '12345678' };
  assert.equal(registrationProblem(form, zh)?.field, 'code');
  assert.equal(registrationProblem(form, zh, false), undefined);
  assert.equal('verificationCode' in registrationBody(form, zh), false);
});
