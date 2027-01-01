import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeName, placeTraffic, vpnCountryCount, vpnPlaceCount, vpnRegions, vpnTrafficCounts } from './vpn-regions.ts';

test('the server list has 19 different places in 17 countries and regions with 4 TB / 2 TB thresholds', () => {
  assert.equal(vpnPlaceCount, 19);
  assert.equal(vpnCountryCount, 17);
  assert.deepEqual(vpnTrafficCounts, { tb4: 13, tb2: 6 });

  const allPlaces = vpnRegions.flatMap(region => region.places);
  const tb2Places = allPlaces.filter(place => place.trafficTb === 2).map(place => placeName(place, 'en'));
  assert.deepEqual(tb2Places, [
    'Australia · Sydney',
    'Hong Kong, China',
    'Malaysia',
    'Indonesia · Jakarta',
    'India · Mumbai',
    'Brazil · São Paulo',
  ]);

  for (const lang of ['zh', 'en'] as const) {
    assert.equal(new Set(allPlaces.map(place => placeName(place, lang))).size, vpnPlaceCount);
    assert.equal(new Set(allPlaces.map(place => place.country[lang])).size, vpnCountryCount);
    for (const place of allPlaces) {
      assert.match(placeTraffic(place, lang), /4 TB|2 TB/);
    }
  }
});
