import assert from 'node:assert/strict';
import test from 'node:test';

export function calculateTotalFocusMinutes(rounds, minutesPerRound) {
  if (!Number.isSafeInteger(rounds) || rounds < 0) {
    throw new RangeError('轮数必须是非负安全整数');
  }
  if (!Number.isSafeInteger(minutesPerRound) || minutesPerRound <= 0) {
    throw new RangeError('每轮专注分钟数必须是正安全整数');
  }

  const totalMinutes = rounds * minutesPerRound;
  if (!Number.isSafeInteger(totalMinutes)) {
    throw new RangeError('总专注分钟数超出安全整数范围');
  }
  return totalMinutes;
}

test('按轮数和每轮时长计算总专注分钟数', () => {
  assert.equal(calculateTotalFocusMinutes(4, 25), 100);
  assert.equal(calculateTotalFocusMinutes(3, 40), 120);
});

test('零轮的总专注时间为零', () => {
  assert.equal(calculateTotalFocusMinutes(0, 25), 0);
});

test('拒绝无效参数和超出安全整数范围的总时长', () => {
  for (const rounds of [-1, 1.5, '4']) {
    assert.throws(() => calculateTotalFocusMinutes(rounds, 25), RangeError);
  }
  for (const minutes of [0, -5, 2.5, NaN, Infinity, '25']) {
    assert.throws(() => calculateTotalFocusMinutes(4, minutes), RangeError);
  }
  assert.throws(() => calculateTotalFocusMinutes(Number.MAX_SAFE_INTEGER, 2), RangeError);
});
