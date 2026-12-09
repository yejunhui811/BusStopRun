/**
 * 🚌 버스 정보 API 의 "약속(인터페이스)"
 *
 * 앱의 다른 코드는 이 약속만 보고 버스 정보를 가져옵니다.
 * 그래서 아래 구현을 바꿔 끼워도 나머지 코드는 고칠 필요가 없습니다.
 *
 *   - seoulBusApi.ts : 서울시 실제 버스 API
 *   - mockBusApi.ts  : 가짜 데이터 (API 키 없이 개발·데모할 때)
 *
 * 나중에 경기도 버스, 지하철 등을 추가할 때도 이 약속대로 파일을 하나 더 만들면 됩니다.
 */

import type { BusArrival, BusRoute, RouteStop } from '../../types';

export interface BusApi {
  /** 이 API 의 이름 (화면에 "현재 데이터: 가짜 데이터" 처럼 보여줄 때 사용) */
  readonly name: string;

  /**
   * 노선 번호로 노선 검색
   * @example searchRoutes('7016') // [{ routeId: '100100118', routeName: '7016', ... }]
   */
  searchRoutes(routeNumber: string): Promise<BusRoute[]>;

  /** 노선이 지나는 정류장 전체 목록 (순서대로) */
  getRouteStops(routeId: string): Promise<RouteStop[]>;

  /**
   * 특정 정류장에 이 노선 버스가 언제 오는지
   * @returns 도착이 빠른 순서대로 최대 2대 (이번 버스, 다음 버스)
   */
  getArrivals(routeId: string, stop: RouteStop): Promise<BusArrival[]>;
}
