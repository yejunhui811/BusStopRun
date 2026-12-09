/**
 * geo.ts 테스트
 * 실행: npm test
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  distanceInMeters,
  kmhToMetersPerSecond,
  metersPerSecondToKmh,
  moveNorth,
  pointBetween,
  speedBetweenSamplesKmh,
} from './geo';
import { TEST_STOP_LOCATION } from './testHelpers';

describe('distanceInMeters (두 지점 사이 거리)', () => {
  it('같은 지점이면 0m', () => {
    assert.equal(distanceInMeters(TEST_STOP_LOCATION, TEST_STOP_LOCATION), 0);
  });

  it('북쪽으로 300m 옮긴 지점과의 거리는 약 300m', () => {
    const north300 = moveNorth(TEST_STOP_LOCATION, 300);
    const distance = distanceInMeters(TEST_STOP_LOCATION, north300);
    // 근사 계산이므로 1m 이내 오차는 허용합니다.
    assert.ok(Math.abs(distance - 300) < 1, `거리: ${distance}`);
  });
});

describe('속도 단위 변환', () => {
  it('초속 1m = 시속 3.6km', () => {
    assert.equal(metersPerSecondToKmh(1), 3.6);
  });

  it('시속 36km = 초속 10m', () => {
    assert.equal(kmhToMetersPerSecond(36), 10);
  });
});

describe('speedBetweenSamplesKmh (위치 두 개로 속도 계산)', () => {
  it('10초 동안 100m 이동 → 시속 약 36km', () => {
    const speed = speedBetweenSamplesKmh(
      { coordinate: TEST_STOP_LOCATION, timestamp: 0, speedKmh: null },
      { coordinate: moveNorth(TEST_STOP_LOCATION, 100), timestamp: 10_000, speedKmh: null },
    );
    assert.ok(speed !== null && Math.abs(speed - 36) < 0.5, `속도: ${speed}`);
  });

  it('시간 차이가 없으면 계산할 수 없으므로 null', () => {
    const sample = { coordinate: TEST_STOP_LOCATION, timestamp: 0, speedKmh: null };
    assert.equal(speedBetweenSamplesKmh(sample, sample), null);
  });
});

describe('pointBetween (중간 지점)', () => {
  it('ratio 0.5 는 정확히 가운데', () => {
    const north100 = moveNorth(TEST_STOP_LOCATION, 100);
    const middle = pointBetween(TEST_STOP_LOCATION, north100, 0.5);
    const distance = distanceInMeters(TEST_STOP_LOCATION, middle);
    assert.ok(Math.abs(distance - 50) < 1, `거리: ${distance}`);
  });
});
