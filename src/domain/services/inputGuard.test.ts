import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isValidTurkeyProvince,
  TURKEY_PROVINCES,
} from '../constants/turkeyProvinces';
import {
  looksLikeGibberish,
  validateSingleCustomParam,
  validateTripParameters,
} from './inputGuard';

test('TURKEY_PROVINCES contains exactly 81 unique Turkish provinces and plates', () => {
  assert.equal(TURKEY_PROVINCES.length, 81);
  const uniqueNames = new Set(TURKEY_PROVINCES.map((p) => p.name));
  const uniquePlates = new Set(TURKEY_PROVINCES.map((p) => p.plate));
  assert.equal(uniqueNames.size, 81);
  assert.equal(uniquePlates.size, 81);
  assert.equal(isValidTurkeyProvince('Eskişehir'), true);
  assert.equal(isValidTurkeyProvince('İstanbul'), true);
  assert.equal(isValidTurkeyProvince('Düzce'), true);
  assert.equal(isValidTurkeyProvince('Atlantis'), false);
});

test('inputGuard accepts valid custom Turkish transport, pace, and theme entries', () => {
  const result = validateTripParameters({
    city: 'İzmir',
    transportMode: 'Bisiklet ve vapur',
    pace: 'Sabah geç başlangıçlı sakin tempo',
    themes: ['Kahve & Kafe', 'Sokak fotoğrafçılığı', 'Sahaf & Kitapçı'],
    mode: 'constraints',
  });
  assert.equal(result.valid, true);
});

test('inputGuard rejects gibberish, keyboard mash, and absurd travel inputs', () => {
  assert.equal(looksLikeGibberish('asdfghjkl'), true);
  assert.equal(looksLikeGibberish('12345678'), true);
  assert.equal(looksLikeGibberish('bcdfghjk'), true);

  const badTransport = validateSingleCustomParam(
    'transportMode',
    'Uzay gemisi ile ışınlanma',
  );
  assert.equal(badTransport.valid, false);
  assert.equal(badTransport.field, 'transportMode');

  const badPace = validateSingleCustomParam('pace', 'asdfghjkl');
  assert.equal(badPace.valid, false);
  assert.equal(badPace.field, 'pace');

  const badTheme = validateTripParameters({
    city: 'Eskişehir',
    transportMode: 'Araçsız / Yürüyüş',
    pace: 'Dengeli',
    themes: ['Kripto sinyali'],
    mode: 'constraints',
  });
  assert.equal(badTheme.valid, false);
  assert.equal(badTheme.field, 'themes');

  const badCity = validateTripParameters({
    city: 'Mars',
    transportMode: 'Araçsız / Yürüyüş',
    pace: 'Dengeli',
    themes: ['Kahve & Kafe'],
    mode: 'constraints',
  });
  assert.equal(badCity.valid, false);
  assert.equal(badCity.field, 'city');
});
