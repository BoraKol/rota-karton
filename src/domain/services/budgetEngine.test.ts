import assert from 'node:assert/strict';
import test from 'node:test';
import type { StopCategory, TripDay, TripStop } from '../entities/trip';
import {
  computeTripBudgetSummary,
  estimateStopCostTry,
  formatTry,
} from './budgetEngine';

function makeStop(
  id: string,
  category: StopCategory,
  estimatedDurationMin: number,
): TripStop {
  return {
    id,
    timeBlock: 'OGLE',
    placeName: `Durak ${id}`,
    neighborhood: 'Merkez',
    category,
    estimatedDurationMin,
    shortTip: '',
    osmSearchQuery: 'Eskişehir',
    verificationStatus: 'verified',
  };
}

const sampleDays: TripDay[] = [
  {
    dayNumber: 1,
    title: 'Tarih',
    stops: [
      makeStop('1', 'GEZI', 90),
      makeStop('2', 'MUZE', 60),
      makeStop('3', 'ALISVERIS', 60),
    ],
  },
  {
    dayNumber: 2,
    title: 'Kahve & Yemek',
    stops: [makeStop('4', 'KAHVE', 90), makeStop('5', 'YEMEK', 120)],
  },
];

test('estimateStopCostTry scales proportionally with estimatedDurationMin', () => {
  const shortCafe = makeStop('c1', 'KAHVE', 30);
  const longCafe = makeStop('c2', 'KAHVE', 120);
  assert.equal(estimateStopCostTry(shortCafe), 130);
  assert.equal(estimateStopCostTry(longCafe), 520);
  assert.ok(estimateStopCostTry(longCafe) > estimateStopCostTry(shortCafe));
});

test('computeTripBudgetSummary calculates actual vs target spending for all days and single day', () => {
  const allUnder = computeTripBudgetSummary(sampleDays, 1500, 'all');
  assert.equal(allUnder.targetTotalTry, 3000);
  assert.equal(allUnder.estimatedTotalTry, 2000);
  assert.equal(allUnder.remainingTry, 1000);
  assert.equal(allUnder.utilizationPercent, 67);
  assert.equal(allUnder.status, 'under');

  const allOver = computeTripBudgetSummary(sampleDays, 900, 'all');
  assert.equal(allOver.targetTotalTry, 1800);
  assert.equal(allOver.remainingTry, -200);
  assert.equal(allOver.status, 'over');

  const day2Near = computeTripBudgetSummary(sampleDays, 1200, 2);
  assert.equal(day2Near.scopeLabel, '2. Gün');
  assert.equal(day2Near.targetTotalTry, 1200);
  assert.equal(day2Near.estimatedTotalTry, 1150);
  assert.equal(day2Near.status, 'near');
});

test('formatTry renders Turkish lira currency cleanly', () => {
  assert.equal(formatTry(1500), '1.500 ₺');
});
