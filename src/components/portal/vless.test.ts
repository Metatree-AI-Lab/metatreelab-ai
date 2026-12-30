import assert from 'node:assert/strict';
import { test } from 'node:test';
import { linkCountry, named } from './vless.ts';

const link = 'vless://id@192.0.2.1:443?security=reality&sni=a.example#Metatree%20VPN%20Japan%20%232';

test('names a link after its country and leaves the rest alone', () => {
  assert.equal(named(link, 'japan', 'zh'), link.split('#')[0] + '#' + encodeURIComponent('日本'));
  assert.equal(named(link, 'japan', 'en'), link.split('#')[0] + '#Japan');
  assert.equal(named(link, undefined, 'en'), link.split('#')[0] + '#Metatree%20VPN');
  assert.equal(named('ss://x#y', 'japan', 'en'), 'ss://x#y');
});

test('knows the country from the region or from the name in the link', () => {
  assert.equal(linkCountry(link, 'japan2'), 'japan');
  assert.equal(linkCountry(link), 'japan');
  assert.equal(linkCountry('vless://id@192.0.2.1:443'), undefined);
});
