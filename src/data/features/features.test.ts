import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { checkLink } from '../../components/features/link.ts';
import { hostOf, wayOf } from '../../components/features/route.ts';
import { proxyPay, proxyPayTiers, officialPlans } from '../enterprise.ts';
import { actionLink, existingPages, featureLink, features, featuresOf } from './index.ts';

const root = new URL('../../../', import.meta.url);

test('every feature has its own address, words and picture in both languages', () => {
  for (const at of [0, 1] as const) for (const key of ['name', 'title', 'description', 'h1', 'lead'] as const) {
    const texts = features.map(feature => feature[key][at]);
    assert.equal(new Set(texts).size, texts.length, `${key} ${at} is used twice`);
  }
  assert.equal(new Set(features.map(({ slug }) => slug)).size, features.length);
  for (const { slug } of features) for (const locale of ['zh', 'en'])
    assert.ok(existsSync(new URL(`public/features/${slug}-${locale}.webp`, root)), `${slug} ${locale}`);
});

test('links lead to pages that exist, and no feature is left without one', () => {
  const linked = new Set([...features.flatMap(({ related }) => related), ...Object.values(featuresOf).flat()]);
  for (const slug of linked) for (const locale of ['zh', 'en'] as const) assert.ok(featureLink(slug, locale).href);
  for (const { slug, action } of features) { assert.ok(linked.has(slug), slug); assert.ok(actionLink(action, 'zh').href.startsWith('/zh/services/enterprise/')); }
  for (const { path } of Object.values(existingPages))
    assert.ok(existsSync(new URL(`src/pages${path.slice(0, -1)}.astro`, root)), path);
});

test('what cannot be used yet says what to do today, and never offers a download', () => {
  for (const { slug, status, today } of features) assert.equal(Boolean(today), status !== 'live', slug);
  assert.ok(!/\.(dmg|msi|exe|pkg)\b/i.test(JSON.stringify(features)));
});

test('renewal promises neither an unbroken connection nor a time', () => {
  const text = JSON.stringify(features.find(({ slug }) => slug === 'auto-renewal'));
  assert.match(text, /短暂停用/);
  assert.match(text, /不再经过 VPN/);
  assert.match(text, /without the VPN/);
  assert.doesNotMatch(text, /无缝|零中断|不会中断|几秒|seamless|no interruption|within seconds/i);
});

test('addresses take the route the app gives them', () => {
  const way = (text: string, mode: 'smart' | 'travel') => wayOf(hostOf(text)!, mode).direct;
  assert.deepEqual(['https://claude.ai/new', 'api.github.com', 'www.baidu.com', 'gov.cn', '192.168.1.1', 'example.com'].map(one => way(one, 'smart')), [false, false, true, true, true, false]);
  assert.deepEqual(['claude.ai', 'baidu.com', '10.0.0.2', 'localhost'].map(one => way(one, 'travel')), [false, false, true, true]);
  for (const text of ['', 'two words', 'claude']) assert.equal(hostOf(text), null, text);
  assert.equal(way('notbaidu.com', 'smart'), false);
});

test('a pasted link is refused for the reason that applies', () => {
  const good = `vless://00000000-0000-4000-8000-000000000000@a.example.com:443?security=reality&sni=b.example.com&pbk=${'A'.repeat(43)}&type=tcp#Tokyo`;
  const problem = (text: string) => { const answer = checkLink(text); return answer.ok ? answer.name : answer.problem; };
  assert.deepEqual([good, '', 'https://a.example.com/sub', 'vmess://x', 'vless://a.example.com', good.replace('type=tcp', 'type=ws'), good.replace('reality', 'tls')].map(problem),
    ['Tokyo', 'empty', 'subscription', 'kind', 'incomplete', 'transport', 'reality']);
});

test('every official plan on the page has a budget that covers it', () => {
  for (const [name, price] of officialPlans) assert.ok(proxyPayTiers.some(tier => tier - proxyPay.feeUsd >= price), name);
});
