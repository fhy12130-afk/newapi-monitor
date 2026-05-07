import test from 'node:test';
import assert from 'node:assert/strict';
import { formatQuota, percentage, formatTime } from '../src/format.js';

test('formatQuota converts quota units to dollars', () => {
  assert.equal(formatQuota(500000), '$1.00');
  assert.equal(formatQuota(1234567), '$2.47');
});

test('percentage handles normal and zero totals', () => {
  assert.equal(percentage(25, 100), 25);
  assert.equal(percentage(5, 0), 0);
});

test('formatTime renders unix seconds as local date text', () => {
  assert.match(formatTime(1777046093), /^2026-/);
  assert.equal(formatTime(0), '-');
  assert.equal(formatTime(null), '-');
});
