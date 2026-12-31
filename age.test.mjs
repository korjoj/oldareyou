import assert from 'node:assert/strict';
import test from 'node:test';
import { formatBirthInput, getAges, validateBirth } from './age.ts';

const day = (y, m, d) => new Date(y, m - 1, d, 12);

test('생일 전날, 당일', () => {
  assert.deepEqual(getAges('1990-05-21', day(2026, 5, 20)), { korean: 37, international: 35 });
  assert.deepEqual(getAges('1990-05-21', day(2026, 5, 21)), { korean: 37, international: 36 });
});
test('12월 31일생은 다음 날 한국나이 2살', () => {
  assert.deepEqual(getAges('2025-12-31', day(2025, 12, 31)), { korean: 1, international: 0 });
  assert.deepEqual(getAges('2025-12-31', day(2026, 1, 1)), { korean: 2, international: 0 });
});
test('2월 29일생은 평년에 3월 1일부터 한 살 증가', () => {
  assert.equal(getAges('2000-02-29', day(2025, 2, 28)).international, 24);
  assert.equal(getAges('2000-02-29', day(2025, 3, 1)).international, 25);
});
test('입력 형식', () => {
  assert.equal(formatBirthInput('19900521'), '1990-05-21');
  assert.equal(formatBirthInput('1990-0'), '1990-0');
  assert.equal(formatBirthInput('1990-'), '1990');
});
test('날짜 검증', () => {
  const now = day(2026, 5, 21);
  assert.equal(validateBirth('2026-05-21', now), null);
  assert.equal(validateBirth('2000-02-29', now), null);
  for (const bad of ['', '1990-05', '2001-02-29', '1990-13-01', '0000-01-01', '2026-05-22']) {
    assert.ok(validateBirth(bad, now), bad);
  }
});
