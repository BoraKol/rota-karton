import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeIsoEndDate, inferSeasonFromIsoDate } from './dateUtils.ts';

describe('dateUtils', () => {
  it('computes inclusive end dates across month and year boundaries without UTC drift', () => {
    assert.equal(computeIsoEndDate('2026-01-30', 3), '2026-02-01');
    assert.equal(computeIsoEndDate('2026-12-31', 2), '2027-01-01');
    assert.equal(computeIsoEndDate('2026-06-15', 1), '2026-06-15');
  });

  it('safely handles malformed start dates without throwing', () => {
    const result = computeIsoEndDate('not-a-date', 3);
    assert.match(result, /^\d{4}-\d{2}-\d{2}$/);
  });

  it('infers Turkish travel season accurately from ISO date month', () => {
    assert.equal(inferSeasonFromIsoDate('2026-12-15'), 'Kış');
    assert.equal(inferSeasonFromIsoDate('2026-01-10'), 'Kış');
    assert.equal(inferSeasonFromIsoDate('2026-02-28'), 'Kış');
    assert.equal(inferSeasonFromIsoDate('2026-03-01'), 'İlkbahar');
    assert.equal(inferSeasonFromIsoDate('2026-05-20'), 'İlkbahar');
    assert.equal(inferSeasonFromIsoDate('2026-06-05'), 'Yaz');
    assert.equal(inferSeasonFromIsoDate('2026-08-30'), 'Yaz');
    assert.equal(inferSeasonFromIsoDate('2026-09-12'), 'Sonbahar');
    assert.equal(inferSeasonFromIsoDate('2026-11-28'), 'Sonbahar');
  });
});
