import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeName, vpnCountryCount, vpnPlaceCount, vpnRegions } from './vpn-regions.ts';

test('the server list has 19 different places in 17 countries and regions', () => {
  assert.equal(vpnPlaceCount, 19);
  assert.equal(vpnCountryCount, 17);
  for (const lang of ['zh', 'en'] as const) {
    const places = vpnRegions.flatMap(region => region.places);
    assert.equal(new Set(places.map(place => placeName(place, lang))).size, vpnPlaceCount);
    assert.equal(new Set(places.map(place => place.country[lang])).size, vpnCountryCount);
  }
});
