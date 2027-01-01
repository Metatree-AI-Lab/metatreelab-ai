import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { dedicatedIncluded, LIGHT_VPN_TRAFFIC_GB, sharedVpnCountries } from './enterprise.ts';
import { hiddifyGuideCopy } from './hiddify-guide.ts';
import { placeTraffic, placeTrafficShort, vpnRegions } from './vpn-regions.ts';

test('public VPN data modules use new traffic rules with zero stale 1 TB or forbidden brands', () => {
  assert.equal(LIGHT_VPN_TRAFFIC_GB, 50);

  const zhBundle = JSON.stringify({
    dedicatedIncluded: dedicatedIncluded.zh,
    sharedVpnCountries: sharedVpnCountries.zh,
    hiddify: hiddifyGuideCopy.zh.planSummary,
    regions: vpnRegions.map(r => ({
      name: r.name.zh,
      places: r.places.map(p => ({ country: p.country.zh, city: p.city?.zh, traffic: placeTraffic(p, 'zh'), short: placeTrafficShort(p, 'zh') })),
    })),
  });

  const enBundle = JSON.stringify({
    dedicatedIncluded: dedicatedIncluded.en,
    sharedVpnCountries: sharedVpnCountries.en,
    hiddify: hiddifyGuideCopy.en.planSummary,
    regions: vpnRegions.map(r => ({
      name: r.name.en,
      places: r.places.map(p => ({ country: p.country.en, city: p.city?.en, traffic: placeTraffic(p, 'en'), short: placeTrafficShort(p, 'en') })),
    })),
  });

  assert.doesNotMatch(zhBundle, /\b1\s*TB\b/i);
  assert.doesNotMatch(enBundle, /\b1\s*TB\b/i);
  assert.doesNotMatch(zhBundle, /AWS|Lightsail|匠人|jiangren|JR Academy/i);
  assert.doesNotMatch(enBundle, /AWS|Lightsail|匠人|jiangren|JR Academy/i);
  assert.equal(/[\u4e00-\u9fff]/.test(enBundle), false, 'English VPN copy must not contain Chinese characters');

  assert.match(zhBundle, /50 GB/);
  assert.match(zhBundle, /不设单人流量上限/);
  assert.match(zhBundle, /新加坡、日本、韩国、澳洲/);
  assert.match(zhBundle, /4 TB/);
  assert.match(zhBundle, /2 TB/);
  assert.match(zhBundle, /保护阈值/);

  assert.match(enBundle, /50 GB/);
  assert.match(enBundle, /no per-person traffic cap/i);
  assert.match(enBundle, /Singapore, Japan, South Korea and Australia/);
  assert.match(enBundle, /4 TB/);
  assert.match(enBundle, /2 TB/);
  assert.match(enBundle, /protection threshold|threshold/i);
});

test('VPN pages, portal components and PRD contain no stale 1 TB or Lightsail/AWS references', () => {
  const files = [
    'src/data/offers.ts',
    'src/data/offer-pages.ts',
    'src/components/enterprise/PersonalPlans.astro',
    'src/components/enterprise/VpnRegions.astro',
    'src/components/portal/VpnView.tsx',
    'src/components/portal/VpnAccess.tsx',
    'src/components/demo/VpnDemo.tsx',
    'docs/prd/vpn.md',
  ];

  for (const file of files) {
    const text = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(text, /\b1\s*TB\b/i, `${file} must not contain stale 1 TB copy`);
    assert.doesNotMatch(text, /\bAWS\b|Lightsail/i, `${file} must not mention AWS or Lightsail`);
  }

  const offerPages = readFileSync(new URL('../../src/data/offer-pages.ts', import.meta.url), 'utf8');
  assert.match(offerPages, /不设单人流量上限/);
  assert.match(offerPages, /No per-person traffic cap/);
  assert.match(offerPages, /保护阈值/);
  assert.match(offerPages, /protection threshold/);
  assert.match(offerPages, /dedicatedIncluded\.zh/);
  assert.match(offerPages, /dedicatedIncluded\.en/);

  const vpnView = readFileSync(new URL('../../src/components/portal/VpnView.tsx', import.meta.url), 'utf8');
  assert.match(vpnView, /LIGHT_VPN_TRAFFIC_GB/);
  assert.match(vpnView, /不设单人流量上限/);
  assert.match(vpnView, /no per-person traffic cap/i);
  assert.match(vpnView, /保护阈值/);
  assert.match(vpnView, /protection threshold/i);
  assert.match(vpnView, /dedicatedIncluded/);
});
