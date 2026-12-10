/**
 * 📍 "정류장 300m 안에 막 들어왔나?" 계산
 *
 * 원래는 휴대폰의 지오펜스(services/location.ts)가 이 일을 대신 해 줍니다.
 * 하지만 Expo Go 에서는 지오펜스를 쓸 수 없어서, 앱을 켜둔 상태로 테스트할 때는
 * 위치를 받을 때마다 이 함수로 직접 확인합니다. (flow/handleForegroundLocation.ts)
 *
 * 휴대폰 기능을 쓰지 않는 순수 계산이라 stopArea.test.ts 로 테스트합니다.
 */

import { ALERT_RADIUS_METERS } from '../config';
import type { Coordinate, FavoriteStop } from '../types';
import { distanceInMeters } from './geo';

export type StopAreaCheck = {
  /** 이번 위치에서 "새로" 300m 안에 들어온 정류장들 → 알림 대상 */
  enteredStops: FavoriteStop[];
  /** 지금 300m 안에 있는 정류장 ID 전체 → 다음 확인 때 previouslyInsideIds 로 다시 넣어 주세요 */
  insideIds: string[];
};

/**
 * 새로 300m 안에 들어온 정류장을 찾습니다.
 *
 * "이미 안에 있던 정류장"은 다시 알리지 않습니다. (안에서 걸어 다닐 때마다 알림이 울리지 않도록)
 * 밖으로 나갔다가 다시 들어오면 다시 "들어온 것"으로 봅니다. (같은 정류장 30분 쿨타임은 flow 에서 따로 확인)
 *
 * @param previouslyInsideIds 직전 확인 때 300m 안에 있던 정류장 ID 들
 * @param current 지금 위치
 * @param favorites 등록한 정류장 목록
 */
export function findNewlyEnteredStops(
  previouslyInsideIds: string[],
  current: Coordinate,
  favorites: FavoriteStop[],
): StopAreaCheck {
  const insideStops = favorites.filter(
    (favorite) => distanceInMeters(current, favorite.stop.location) <= ALERT_RADIUS_METERS,
  );

  const enteredStops = insideStops.filter((favorite) => !previouslyInsideIds.includes(favorite.id));

  return {
    enteredStops,
    insideIds: insideStops.map((favorite) => favorite.id),
  };
}

/** 가장 가까운 정류장과 그 거리(m). 등록한 정류장이 없으면 null */
export function findNearestStop(
  current: Coordinate,
  favorites: FavoriteStop[],
): { favorite: FavoriteStop; distanceMeters: number } | null {
  let nearest: { favorite: FavoriteStop; distanceMeters: number } | null = null;

  for (const favorite of favorites) {
    const distanceMeters = distanceInMeters(current, favorite.stop.location);
    if (nearest === null || distanceMeters < nearest.distanceMeters) {
      nearest = { favorite, distanceMeters };
    }
  }

  return nearest;
}
