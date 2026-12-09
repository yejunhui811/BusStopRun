/**
 * 🪙 포인트 계산
 *
 * 지금 규칙:
 *   - 버스 탑승 확인     → +10 (BOARDING_POINTS)
 *   - 정류장까지 달려옴   → +20 (RUNNING_BONUS_POINTS, 평균 6km/h 이상)
 *
 * 나중에 "운동화 브랜드 제휴 리워드", "연속 달성 보너스" 등을 추가할 때는
 * calculatePointItems() 안에 항목을 하나씩 추가하면 됩니다.
 */

import {
  BOARDING_POINTS,
  RUNNING_BONUS_MIN_SPEED_KMH,
  RUNNING_BONUS_POINTS,
} from '../config';
import type { Challenge, PointItem, PointRecord } from '../types';

/**
 * 도전 결과를 보고 받을 포인트 항목들을 계산합니다.
 *
 * 탑승하지 못한 도전은 포인트가 없습니다. (빈 배열)
 *
 * @example
 * calculatePointItems(탑승 + 7km/h로 달려온 도전)
 * // [{ label: '버스 탑승', points: 10 }, { label: '달리기 보너스', points: 20 }]
 */
export function calculatePointItems(challenge: Challenge): PointItem[] {
  if (challenge.status !== 'boarded') {
    return [];
  }

  const items: PointItem[] = [{ label: '버스 탑승', points: BOARDING_POINTS }];

  const ranToStop =
    challenge.approachSpeedKmh !== null &&
    challenge.approachSpeedKmh >= RUNNING_BONUS_MIN_SPEED_KMH;

  if (ranToStop) {
    items.push({ label: '달리기 보너스', points: RUNNING_BONUS_POINTS });
  }

  return items;
}

/** 포인트 항목들의 합계 */
export function sumPoints(items: PointItem[]): number {
  return items.reduce((total, item) => total + item.points, 0);
}

/**
 * 포인트 기록(내역 한 줄)을 만듭니다. 탑승하지 못했으면 null.
 *
 * @param now 지급 시각(밀리초)
 */
export function createPointRecord(challenge: Challenge, now: number): PointRecord | null {
  const items = calculatePointItems(challenge);
  if (items.length === 0) {
    return null;
  }

  const favorite = challenge.favorite;
  return {
    id: `${favorite.id}-${now}`,
    earnedAt: now,
    routeName: favorite.route.routeName,
    stopName: favorite.stop.stopName,
    items,
    total: sumPoints(items),
    isDemo: challenge.isDemo,
  };
}
