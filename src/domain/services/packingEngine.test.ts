import assert from 'node:assert/strict';
import test from 'node:test';
import type { PackingConfig } from '../entities/trip';
import {
  generateDeterministicPackingList,
  getPackingProgress,
} from './packingEngine';

test('deterministic packing math scales underwear, socks, and tops by days', () => {
  const config: PackingConfig = {
    days: 5,
    season: 'İlkbahar',
    weatherConditions: ['Güneşli'],
    transportMode: 'Toplu Taşıma',
    activities: ['Şehir & Kahve'],
  };

  const items = generateDeterministicPackingList(config);
  const underwear = items.find((i) => i.ruleKey === 'giyim_ic_camasiri');
  const socks = items.find((i) => i.ruleKey === 'giyim_corap');
  const tops = items.find((i) => i.ruleKey === 'giyim_ust');

  assert.equal(underwear?.quantity, 6);
  assert.equal(socks?.quantity, 6);
  assert.equal(tops?.quantity, 6);
});

test('rain, walking, and flight conditions trigger exact deterministic gear', () => {
  const walkingRainConfig: PackingConfig = {
    days: 3,
    season: 'İlkbahar',
    weatherConditions: ['Yağmurlu'],
    transportMode: 'Araçsız / Yürüyüş',
    activities: ['Uzun Yürüyüş'],
  };

  const walkItems = generateDeterministicPackingList(walkingRainConfig);
  const keys = new Set(walkItems.map((i) => i.ruleKey));

  assert.ok(keys.has('ekipman_semsiye'));
  assert.ok(keys.has('ekipman_yagmurluk'));
  assert.ok(keys.has('ekipman_yuruyus_ayakkabi'));
  assert.ok(keys.has('tek_powerbank'));
  assert.ok(keys.has('bakim_yara_bandi'));
  assert.equal(keys.has('hazirlik_kabin_sivi'), false);

  const flightConfig: PackingConfig = {
    days: 4,
    season: 'Yaz',
    weatherConditions: ['Güneşli'],
    transportMode: 'Uçak',
    activities: ['Deniz / Plaj'],
  };

  const flightItems = generateDeterministicPackingList(flightConfig);
  const flightKeys = new Set(flightItems.map((i) => i.ruleKey));

  assert.ok(flightKeys.has('hazirlik_kabin_sivi'));
  assert.ok(flightKeys.has('giyim_mayo'));
  assert.ok(flightKeys.has('bakim_gunes_kremi'));
});

test('recalculating packing preserves checked states and custom items', () => {
  const initialConfig: PackingConfig = {
    days: 2,
    season: 'İlkbahar',
    weatherConditions: ['Yağmurlu'],
    transportMode: 'Araçsız / Yürüyüş',
    activities: ['Şehir & Kahve'],
  };

  const initial = generateDeterministicPackingList(initialConfig).map((item) =>
    item.ruleKey === 'giyim_ic_camasiri' ? { ...item, checked: true } : item,
  );
  initial.push({
    id: 'custom-camera',
    name: 'Analog fotoğraf makinesi',
    category: 'Teknoloji & Şarj',
    quantity: 1,
    checked: true,
    isCustom: true,
  });

  const updated = generateDeterministicPackingList(
    {
      ...initialConfig,
      days: 6,
      weatherConditions: ['Yağmurlu', 'Soğuk/Karlı'],
    },
    initial,
  );

  const underwear = updated.find((i) => i.ruleKey === 'giyim_ic_camasiri');
  const custom = updated.find((i) => i.id === 'custom-camera');
  const winterCoat = updated.find((i) => i.ruleKey === 'ekipman_mont');

  assert.equal(underwear?.checked, true);
  assert.equal(underwear?.quantity, 7);
  assert.ok(custom);
  assert.equal(custom?.checked, true);
  assert.ok(winterCoat);

  const progress = getPackingProgress(updated);
  assert.equal(progress.checkedCount, 2);
  assert.equal(progress.totalCount, updated.length);
});
