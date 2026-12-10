/**
 * stopArea.ts 테스트 ("정류장 300m 안에 막 들어왔나?")
 * 실행: npm test
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { moveNorth } from './geo';
import { findNearestStop, findNewlyEnteredStops } from './stopArea';
import { TEST_STOP_LOCATION, makeFavorite } from './testHelpers';

const favorite = makeFavorite(); // 정류장은 TEST_STOP_LOCATION

describe('findNewlyEnteredStops (300m 안에 새로 들어온 정류장)', () => {
  it('500m 밖이면 아무 일도 없음', () => {
    const result = findNewlyEnteredStops([], moveNorth(TEST_STOP_LOCATION, -500), [favorite]);
    assert.deepEqual(result.enteredStops, []);
    assert.deepEqual(result.insideIds, []);
  });

  it('밖에 있다가 290m 안으로 들어오면 "새로 들어옴"', () => {
    const result = findNewlyEnteredStops([], moveNorth(TEST_STOP_LOCATION, -290), [favorite]);
    assert.deepEqual(
      result.enteredStops.map((stop) => stop.id),
      [favorite.id],
    );
    assert.deepEqual(result.insideIds, [favorite.id]);
  });

  it('이미 안에 있던 정류장은 다시 알리지 않음', () => {
    const result = findNewlyEnteredStops([favorite.id], moveNorth(TEST_STOP_LOCATION, -100), [
      favorite,
    ]);
    assert.deepEqual(result.enteredStops, []);
    assert.deepEqual(result.insideIds, [favorite.id]);
  });

  it('밖으로 나가면 insideIds 에서 빠짐 → 다시 들어오면 다시 알림', () => {
    const outside = findNewlyEnteredStops([favorite.id], moveNorth(TEST_STOP_LOCATION, -400), [
      favorite,
    ]);
    assert.deepEqual(outside.insideIds, []);

    const again = findNewlyEnteredStops(outside.insideIds, moveNorth(TEST_STOP_LOCATION, -250), [
      favorite,
    ]);
    assert.equal(again.enteredStops.length, 1);
  });
});

describe('findNearestStop (가장 가까운 정류장)', () => {
  it('정류장이 없으면 null', () => {
    assert.equal(findNearestStop(TEST_STOP_LOCATION, []), null);
  });

  it('거리와 함께 돌려줌', () => {
    const result = findNearestStop(moveNorth(TEST_STOP_LOCATION, -420), [favorite]);
    assert.ok(result !== null);
    assert.equal(result.favorite.id, favorite.id);
    assert.ok(Math.abs(result.distanceMeters - 420) < 1, `거리: ${result.distanceMeters}`);
  });
});
