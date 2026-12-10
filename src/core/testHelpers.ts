/**
 * 🧪 테스트에서 함께 쓰는 가짜 데이터 만들기 도우미
 *
 * 테스트 파일(*.test.ts)에서만 사용합니다. 앱 코드에서는 사용하지 마세요.
 */

import type { BusArrival, Coordinate, FavoriteStop, LocationSample } from '../types';
import { moveNorth } from './geo';

/** 테스트용 정류장 위치 (서울 시내 아무 곳) */
export const TEST_STOP_LOCATION: Coordinate = { latitude: 37.57, longitude: 126.98 };

/**
 * 테스트용 "자주 타는 정류장"
 * - 정류장은 TEST_STOP_LOCATION
 * - 다음 정류장들은 북쪽으로 400m, 800m, 1200m 떨어져 있음
 */
export function makeFavorite(): FavoriteStop {
  return {
    id: 'route-1:stop-1',
    route: { routeId: 'route-1', routeName: '7016', description: '테스트 노선' },
    stop: { stopId: 'stop-1', stopName: '테스트정류장', order: 10, location: TEST_STOP_LOCATION },
    nextStops: [
      {
        stopId: 'stop-2',
        stopName: '다음1',
        order: 11,
        location: moveNorth(TEST_STOP_LOCATION, 400),
      },
      {
        stopId: 'stop-3',
        stopName: '다음2',
        order: 12,
        location: moveNorth(TEST_STOP_LOCATION, 800),
      },
      {
        stopId: 'stop-4',
        stopName: '다음3',
        order: 13,
        location: moveNorth(TEST_STOP_LOCATION, 1200),
      },
    ],
  };
}

/** 테스트용 버스 도착 정보 */
export function makeArrival(secondsUntilArrival: number): BusArrival {
  return {
    routeName: '7016',
    secondsUntilArrival,
    message: '테스트',
    congestion: 'unknown',
  };
}

/**
 * 테스트용 위치 하나 만들기
 *
 * @param metersNorthOfStop 정류장에서 북쪽으로 몇 m 인지 (음수면 남쪽)
 * @param secondsAfterStart 도전 시작 후 몇 초 뒤인지
 * @param speedKmh GPS 속도 (모르면 null)
 */
export function makeSample(
  metersNorthOfStop: number,
  secondsAfterStart: number,
  speedKmh: number | null,
  startedAt = 0,
): LocationSample {
  return {
    coordinate: moveNorth(TEST_STOP_LOCATION, metersNorthOfStop),
    timestamp: startedAt + secondsAfterStart * 1000,
    speedKmh,
  };
}
