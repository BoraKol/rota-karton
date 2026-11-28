import assert from 'node:assert/strict';
import test from 'node:test';
import type { CityWeatherForecast } from '../ports/weatherPort';
import {
  derivePackingWeatherFromForecast,
  describeWmoCode,
} from './weatherClassifier';

test('describeWmoCode maps WMO codes and day/night state to natural Turkish labels and kinds', () => {
  assert.deepEqual(describeWmoCode(0, true), {
    label: 'Açık ve güneşli',
    kind: 'clear-day',
  });
  assert.deepEqual(describeWmoCode(0, false), {
    label: 'Açık gece',
    kind: 'clear-night',
  });
  assert.equal(describeWmoCode(2, true).kind, 'partly-day');
  assert.equal(describeWmoCode(2, false).kind, 'partly-night');
  assert.equal(describeWmoCode(3, true).kind, 'cloudy');
  assert.equal(describeWmoCode(45, true).kind, 'fog');
  assert.equal(describeWmoCode(53, true).kind, 'drizzle');
  assert.deepEqual(describeWmoCode(63), {
    label: 'Yağmurlu',
    kind: 'rain',
  });
  assert.deepEqual(describeWmoCode(73), {
    label: 'Kar yağışlı',
    kind: 'snow',
  });
  assert.deepEqual(describeWmoCode(95), {
    label: 'Gök gürültülü sağanak',
    kind: 'storm',
  });
});

test('derivePackingWeatherFromForecast maps rain and cold forecasts accurately', () => {
  const coldRainy: CityWeatherForecast = {
    city: 'Eskişehir',
    resolvedName: 'Eskişehir',
    fetchedAt: Date.now(),
    current: {
      temperature: 4,
      apparentTemperature: 1,
      windSpeedKmh: 26,
      precipitationMm: 1.2,
      weatherCode: 61,
      isDay: true,
      label: 'Yağmurlu',
      kind: 'rain',
    },
    daily: [
      {
        date: '2026-11-27',
        weatherCode: 61,
        label: 'Yağmurlu',
        kind: 'rain',
        tempMin: 2,
        tempMax: 9,
        precipProbMax: 80,
        precipSumMm: 6.4,
      },
    ],
  };

  const conditions = derivePackingWeatherFromForecast(coldRainy);
  assert.ok(conditions.includes('Yağmurlu'));
  assert.ok(conditions.includes('Soğuk/Karlı'));
  assert.ok(conditions.includes('Serin/Rüzgarlı'));
});

test('derivePackingWeatherFromForecast maps warm sunny forecasts cleanly', () => {
  const warmSunny: CityWeatherForecast = {
    city: 'İzmir',
    resolvedName: 'İzmir',
    fetchedAt: Date.now(),
    current: {
      temperature: 27,
      apparentTemperature: 28,
      windSpeedKmh: 10,
      precipitationMm: 0,
      weatherCode: 0,
      isDay: true,
      label: 'Açık ve güneşli',
      kind: 'clear-day',
    },
    daily: [
      {
        date: '2026-07-10',
        weatherCode: 0,
        label: 'Açık ve güneşli',
        kind: 'clear-day',
        tempMin: 21,
        tempMax: 32,
        precipProbMax: 5,
        precipSumMm: 0,
      },
    ],
  };

  const conditions = derivePackingWeatherFromForecast(warmSunny);
  assert.deepEqual(conditions, ['Güneşli']);
});
