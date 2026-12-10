/**
 * 🎭 가짜(Mock) 버스 API
 *
 * API 키가 없어도 앱을 실행하고 테스트할 수 있도록 항상 같은 가짜 데이터를 돌려줍니다.
 * - 새로 참여한 사람이 키 발급 없이 바로 앱을 돌려볼 수 있고
 * - "데모 모드"에서 항상 같은 결과("시속 8km로 달리면 탈 수 있어요!")가 나오게 합니다.
 *
 * ⚠️ 여기 나오는 노선/정류장은 실제와 관계없는 가상의 데이터입니다.
 */

import { moveNorth } from '../../core/geo';
import type { BusArrival, BusRoute, Coordinate, RouteStop } from '../../types';
import type { BusApi } from './types';

/** 가상 노선의 첫 정류장 위치 (서울 광화문 근처) */
const FIRST_STOP_LOCATION: Coordinate = { latitude: 37.571, longitude: 126.9769 };

/** 정류장 사이 간격(m) */
const STOP_SPACING_METERS = 400;

const MOCK_ROUTE: BusRoute = {
  routeId: 'mock-7016',
  routeName: '7016',
  description: '(가상) 광화문 → 북쪽 종점',
};

const MOCK_STOP_NAMES = [
  '광화문(가상)',
  '경복궁(가상)',
  '효자동(가상)',
  '청운동(가상)',
  '자하문(가상)',
  '부암동(가상)',
  '세검정(가상)',
  '신영동(가상)',
];

/** 가상 정류장 목록: 첫 정류장에서 북쪽으로 400m 간격 */
const MOCK_STOPS: RouteStop[] = MOCK_STOP_NAMES.map((stopName, index) => ({
  stopId: `mock-stop-${index + 1}`,
  stopName,
  order: index + 1,
  location: moveNorth(FIRST_STOP_LOCATION, index * STOP_SPACING_METERS),
  arsId: `9900${index + 1}`, // 가상의 정류장 번호
  directionName: '북쪽 종점(가상) 방향',
}));

/**
 * 가짜 도착 시간.
 * 300m 앞에서 알림을 받으면 "시속 8km 로 달리면 탈 수 있어요!" 가 나오도록 맞춘 값입니다.
 * (직선 300m × 1.2 = 360m, 360m ÷ (182초 - 20초) ≈ 8km/h)
 */
const FIRST_BUS_SECONDS = 182;
const SECOND_BUS_SECONDS = 182 + 8 * 60; // 8분 뒤 다음 버스

/** 진짜 인터넷 요청처럼 약간 기다립니다. (화면의 "불러오는 중" 표시를 확인하기 위해) */
function fakeNetworkDelay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 300));
}

export const mockBusApi: BusApi = {
  name: '가짜 데이터 (Mock)',

  async searchRoutes(routeNumber) {
    await fakeNetworkDelay();
    // 어떤 번호를 검색해도 이해하기 쉽게, 번호가 포함되면 가상 노선을 돌려줍니다.
    const matches = MOCK_ROUTE.routeName.includes(routeNumber.trim());
    return matches ? [MOCK_ROUTE] : [];
  },

  async getRouteStops(routeId) {
    await fakeNetworkDelay();
    return routeId === MOCK_ROUTE.routeId ? MOCK_STOPS : [];
  },

  async getArrivals() {
    await fakeNetworkDelay();
    const arrivals: BusArrival[] = [
      {
        routeName: MOCK_ROUTE.routeName,
        secondsUntilArrival: FIRST_BUS_SECONDS,
        message: '3분2초후[2번째 전]',
        congestion: 'normal',
      },
      {
        routeName: MOCK_ROUTE.routeName,
        secondsUntilArrival: SECOND_BUS_SECONDS,
        message: '11분2초후[6번째 전]',
        congestion: 'relaxed',
      },
    ];
    return arrivals;
  },
};
