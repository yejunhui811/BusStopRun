/**
 * ⭐ "자주 타는 정류장" 만들기
 *
 * 노선의 정류장 목록에서 사용자가 하나를 고르면,
 * 탑승 판정에 필요한 "다음 정류장들"까지 붙여서 FavoriteStop 을 만듭니다.
 */

import { NEXT_STOPS_TO_CHECK } from '../config';
import type { BusRoute, FavoriteStop, RouteStop } from '../types';

/** 노선 + 정류장으로 고유 ID 를 만듭니다. (같은 정류장이라도 노선이 다르면 다른 항목) */
export function makeFavoriteId(routeId: string, stopId: string): string {
  return `${routeId}:${stopId}`;
}

/**
 * 자주 타는 정류장 정보를 만듭니다.
 *
 * @param route 선택한 노선
 * @param routeStops 그 노선의 전체 정류장 목록
 * @param selectedStop 사용자가 고른 정류장
 *
 * @example
 * // 정류장 순서: 1 → 2 → [3 선택] → 4 → 5 → 6 → 7
 * createFavoriteStop(route, stops, stop3).nextStops // [4, 5, 6]
 */
export function createFavoriteStop(
  route: BusRoute,
  routeStops: RouteStop[],
  selectedStop: RouteStop,
): FavoriteStop {
  const nextStops = routeStops
    .filter((stop) => stop.order > selectedStop.order) // 고른 정류장보다 뒤에 있는 정류장만
    .sort((a, b) => a.order - b.order) // 순서대로 정렬
    .slice(0, NEXT_STOPS_TO_CHECK); // 앞에서부터 몇 개만

  return {
    id: makeFavoriteId(route.routeId, selectedStop.stopId),
    route,
    stop: selectedStop,
    nextStops,
  };
}
