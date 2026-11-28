import assert from 'node:assert/strict';
import test from 'node:test';
import type { TripDay } from '../entities/trip';
import {
  CATEGORY_CHART_COLORS,
  computeCategoryDistribution,
} from './categoryDistribution';

const sampleDays: TripDay[] = [
  {
    dayNumber: 1,
    title: 'Tarihi Merkez',
    stops: [
      {
        id: 's1',
        timeBlock: 'SABAH',
        placeName: 'Odunpazarı Evleri',
        neighborhood: 'Odunpazarı',
        category: 'GEZI',
        estimatedDurationMin: 90,
        shortTip: '',
        osmSearchQuery: 'Odunpazarı Eskişehir',
        verificationStatus: 'verified',
      },
      {
        id: 's2',
        timeBlock: 'OGLE',
        placeName: 'OMM',
        neighborhood: 'Odunpazarı',
        category: 'MUZE',
        estimatedDurationMin: 75,
        shortTip: '',
        osmSearchQuery: 'OMM Eskişehir',
        verificationStatus: 'verified',
      },
      {
        id: 's3',
        timeBlock: 'AKSAM',
        placeName: 'Çibörek Evi',
        neighborhood: 'Odunpazarı',
        category: 'YEMEK',
        estimatedDurationMin: 60,
        shortTip: '',
        osmSearchQuery: 'Odunpazarı Eskişehir',
        verificationStatus: 'unverified',
      },
    ],
  },
  {
    dayNumber: 2,
    title: 'Kahve & Porsuk',
    stops: [
      {
        id: 's4',
        timeBlock: 'SABAH',
        placeName: 'Adalar Kahve',
        neighborhood: 'Tepebaşı',
        category: 'KAHVE',
        estimatedDurationMin: 90,
        shortTip: '',
        osmSearchQuery: 'Adalar Eskişehir',
        verificationStatus: 'verified',
      },
      {
        id: 's5',
        timeBlock: 'OGLE',
        placeName: 'Haller',
        neighborhood: 'Tepebaşı',
        category: 'KAHVE',
        estimatedDurationMin: 75,
        shortTip: '',
        osmSearchQuery: 'Haller Eskişehir',
        verificationStatus: 'verified',
      },
      {
        id: 's6',
        timeBlock: 'AKSAM',
        placeName: 'Bağlar Akşam Yemeği',
        neighborhood: 'Bağlar',
        category: 'YEMEK',
        estimatedDurationMin: 105,
        shortTip: '',
        osmSearchQuery: 'Bağlar Eskişehir',
        verificationStatus: 'verified',
      },
    ],
  },
  {
    dayNumber: 3,
    title: 'Boş Gün',
    stops: [],
  },
];

test('computeCategoryDistribution aggregates all days when filter is all', () => {
  const result = computeCategoryDistribution(sampleDays, 'all');
  assert.equal(result.scopeLabel, 'Tüm Günler');
  assert.equal(result.totalStops, 6);
  assert.equal(result.items.length, 4);
  assert.equal(result.items[0].count, 2);
  assert.equal(result.items[0].percentage, 33);
  assert.equal(result.items[1].count, 2);
  assert.equal(
    result.items[0].color,
    CATEGORY_CHART_COLORS[result.items[0].category],
  );
});

test('computeCategoryDistribution filters strictly to the selected day', () => {
  const result = computeCategoryDistribution(sampleDays, 2);
  assert.equal(result.scopeLabel, '2. Gün');
  assert.equal(result.totalStops, 3);
  assert.deepEqual(
    result.items.map((item) => ({
      category: item.category,
      count: item.count,
      percentage: item.percentage,
    })),
    [
      { category: 'KAHVE', count: 2, percentage: 67 },
      { category: 'YEMEK', count: 1, percentage: 33 },
    ],
  );
});

test('computeCategoryDistribution handles empty days cleanly', () => {
  const result = computeCategoryDistribution(sampleDays, 3);
  assert.equal(result.scopeLabel, '3. Gün');
  assert.equal(result.totalStops, 0);
  assert.deepEqual(result.items, []);
});
