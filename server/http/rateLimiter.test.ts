import assert from 'node:assert/strict';
import test from 'node:test';
import { SlidingWindowRateLimiter } from './rateLimiter';

test('SlidingWindowRateLimiter enforces per-IP quota and resets after window expires', () => {
  const limiter = new SlidingWindowRateLimiter({
    maxRequests: 3,
    windowMs: 10_000,
  });

  const t0 = 1_000_000;
  assert.equal(limiter.check('10.0.0.1', t0).allowed, true);
  assert.equal(limiter.check('10.0.0.1', t0 + 1000).allowed, true);
  assert.equal(limiter.check('10.0.0.1', t0 + 2000).allowed, true);

  const blocked = limiter.check('10.0.0.1', t0 + 3000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSeconds >= 7);

  // Separate client IP is unaffected
  assert.equal(limiter.check('10.0.0.2', t0 + 3000).allowed, true);

  // Window slides past first hit
  assert.equal(limiter.check('10.0.0.1', t0 + 10_001).allowed, true);
});
