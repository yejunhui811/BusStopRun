/**
 * favorites.ts 테스트
 * 실행: npm test
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { BusRoute, RouteStop } from '../types';
import { createFavoriteStop } from './favorites';
import { TEST_STOP_LOCATION } from './testHelpers';

const route: BusRoute = { routeId: 'r1', routeName: '7016', description: '테스트' };

/** 순서 1~7 인 정류장 7개 (일부러 순서를 섞어 둠) */
const stops: RouteStop[] = [5, 1, 7, 3, 2, 6, 4].map((order) => ({
  stopId: `s${order}`,
  stopName: `정류장${order}`,
  order,
  location: TEST_STOP_LOCATION,
}));

describe('createFavoriteStop (자주 타는 정류장 만들기)', () => {
  it('고른 정류장 다음의 정류장 3개를 순서대로 붙인다', () => {
    const selected = stops.find((stop) => stop.order === 3)!;
    const favorite = createFavoriteStop(route, stops, selected);

    assert.equal(favorite.id, 'r1:s3');
    assert.deepEqual(
      favorite.nextStops.map((stop) => stop.order),
      [4, 5, 6],
    );
  });

  it('종점 근처라 다음 정류장이 부족하면 있는 만큼만', () => {
    const selected = stops.find((stop) => stop.order === 6)!;
    const favorite = createFavoriteStop(route, stops, selected);

    assert.deepEqual(
      favorite.nextStops.map((stop) => stop.order),
      [7],
    );
  });
});
