import test from 'node:test';
import assert from 'node:assert/strict';

function clampDelta(value, min, max) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : 0;
}

test('patience delta is bounded to the game rules', () => {
  assert.equal(clampDelta(-100, -20, 10), -20);
  assert.equal(clampDelta(100, -20, 10), 10);
  assert.equal(clampDelta('bad', -20, 10), 0);
});

test('suspicion delta is bounded to the game rules', () => {
  assert.equal(clampDelta(-100, -10, 25), -10);
  assert.equal(clampDelta(100, -10, 25), 25);
});

test('player stats remain within 0 and 100', () => {
  const next = (current, delta) => Math.min(100, Math.max(0, current + delta));
  assert.equal(next(10, -20), 0);
  assert.equal(next(90, 25), 100);
  assert.equal(next(50, 10), 60);
});