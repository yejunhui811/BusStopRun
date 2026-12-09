/**
 * 🌏 위치 계산 도우미
 *
 * 두 지점 사이 거리, 속도 단위 변환처럼 "순수한 계산"만 모아둔 파일입니다.
 * 휴대폰 기능(GPS, 알림 등)은 전혀 사용하지 않으므로 테스트하기 쉽습니다.
 */

import type { Coordinate, LocationSample } from '../types';

/** 지구 반지름(m) */
const EARTH_RADIUS_METERS = 6_371_000;

/** 각도(°)를 라디안으로 바꿉니다. (삼각함수 계산에 필요) */
function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * 두 지점 사이의 직선거리(m)를 구합니다.
 *
 * 지구가 둥글다는 점을 고려한 "하버사인 공식"을 사용합니다.
 * 몇 km 이내의 짧은 거리에서는 오차가 거의 없습니다.
 *
 * @example
 * distanceInMeters(광화문, 시청) // 약 1,000
 */
export function distanceInMeters(from: Coordinate, to: Coordinate): number {
  const latitudeDiff = toRadians(to.latitude - from.latitude);
  const longitudeDiff = toRadians(to.longitude - from.longitude);

  const a =
    Math.sin(latitudeDiff / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(longitudeDiff / 2) ** 2;

  const centralAngle = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_METERS * centralAngle;
}

/** 초속(m/s) → 시속(km/h) */
export function metersPerSecondToKmh(metersPerSecond: number): number {
  return metersPerSecond * 3.6;
}

/** 시속(km/h) → 초속(m/s) */
export function kmhToMetersPerSecond(kmh: number): number {
  return kmh / 3.6;
}

/**
 * 위치 두 개로 그 사이의 이동 속도(km/h)를 구합니다.
 *
 * GPS 가 속도를 알려주지 않을 때 대신 사용합니다.
 * 두 위치의 시간 차이가 0 이하이면 계산할 수 없으므로 null 을 돌려줍니다.
 */
export function speedBetweenSamplesKmh(
  previous: LocationSample,
  current: LocationSample,
): number | null {
  const elapsedSeconds = (current.timestamp - previous.timestamp) / 1000;
  if (elapsedSeconds <= 0) {
    return null;
  }

  const meters = distanceInMeters(previous.coordinate, current.coordinate);
  return metersPerSecondToKmh(meters / elapsedSeconds);
}

/**
 * 두 지점 사이의 중간 지점을 구합니다.
 *
 * ratio 가 0 이면 from, 1 이면 to, 0.5 면 정확히 가운데입니다.
 * 짧은 거리에서는 단순 비례 계산으로 충분합니다. (데모 시뮬레이션에서 사용)
 */
export function pointBetween(from: Coordinate, to: Coordinate, ratio: number): Coordinate {
  return {
    latitude: from.latitude + (to.latitude - from.latitude) * ratio,
    longitude: from.longitude + (to.longitude - from.longitude) * ratio,
  };
}

/**
 * 어떤 지점에서 북쪽으로 meters 만큼 떨어진 지점을 구합니다. (데모 시뮬레이션에서 사용)
 *
 * 위도 1도 ≈ 111,320m 라는 근사값을 사용합니다.
 */
export function moveNorth(from: Coordinate, meters: number): Coordinate {
  const METERS_PER_LATITUDE_DEGREE = 111_320;
  return {
    latitude: from.latitude + meters / METERS_PER_LATITUDE_DEGREE,
    longitude: from.longitude,
  };
}
