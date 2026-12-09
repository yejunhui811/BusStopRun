/**
 * points.ts 테스트 (포인트 계산)
 * 실행: npm test
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { Challenge } from '../types';
import { createChallenge } from './boardingDetector';
import { planCatch } from './catchPlanner';
import { calculatePointItems, createPointRecord, sumPoints } from './points';
import { makeArrival, makeFavorite } from './testHelpers';

/** 원하는 상태와 "정류장까지 온 속도"를 가진 도전 만들기 */
function makeChallenge(
  status: Challenge['status'],
  approachSpeedKmh: number | null,
): Challenge {
  const plan = planCatch(300, [makeArrival(182)]);
  assert.ok(plan !== null);
  const challenge = createChallenge({
    favorite: makeFavorite(),
    plan,
    startDistanceMeters: 300,
    now: 0,
    isDemo: false,
  });
  return { ...challenge, status, approachSpeedKmh };
}

describe('calculatePointItems (포인트 계산)', () => {
  it('달려서 탑승: 탑승 10 + 달리기 보너스 20 = 30', () => {
    const items = calculatePointItems(makeChallenge('boarded', 8.7));
    assert.deepEqual(items, [
      { label: '버스 탑승', points: 10 },
      { label: '달리기 보너스', points: 20 },
    ]);
    assert.equal(sumPoints(items), 30);
  });

  it('걸어서 탑승: 탑승 10 만', () => {
    const items = calculatePointItems(makeChallenge('boarded', 4));
    assert.equal(sumPoints(items), 10);
  });

  it('정류장까지 온 속도를 모르면: 탑승 10 만', () => {
    const items = calculatePointItems(makeChallenge('boarded', null));
    assert.equal(sumPoints(items), 10);
  });

  it('탑승하지 못하면 포인트 없음', () => {
    assert.deepEqual(calculatePointItems(makeChallenge('expired', 9)), []);
  });
});

describe('createPointRecord (포인트 기록)', () => {
  it('탑승 성공 시 기록이 만들어진다', () => {
    const record = createPointRecord(makeChallenge('boarded', 8.7), 1000);

    assert.ok(record !== null);
    assert.equal(record.total, 30);
    assert.equal(record.routeName, '7016');
    assert.equal(record.stopName, '테스트정류장');
    assert.equal(record.isDemo, false);
  });

  it('탑승 실패 시 기록 없음', () => {
    assert.equal(createPointRecord(makeChallenge('expired', 9), 1000), null);
  });
});
