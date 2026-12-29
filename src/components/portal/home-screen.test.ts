import assert from 'node:assert/strict';
import { test } from 'node:test';
import { homeScreenWay } from './home-screen.ts';

const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1';
const android = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36';
const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15';
const way = (agent: string, more = {}) => homeScreenWay({ agent, touches: 5, standalone: false, offered: false, ...more });

test('each browser gets the way that works there', () => {
  assert.equal(way(iphone), 'ios');
  assert.equal(way(iphone.replace('Version/18.0', 'CriOS/140.0')), 'ios-other');
  assert.equal(way(mac), 'ios');
  assert.equal(way(android), 'android');
  assert.equal(way(android, { offered: true }), 'ask');
  assert.equal(way(iphone + ' MicroMessenger/8.0'), 'in-app');
  assert.equal(way(android + ' MicroMessenger/8.0', { offered: true }), 'in-app');
});
test('nothing is offered on a computer or when it is already installed', () => {
  assert.equal(way(mac, { touches: 0 }), null);
  assert.equal(way(iphone, { standalone: true }), null);
  assert.equal(way(android, { standalone: true, offered: true }), null);
});
