/**
 * 📍 위치 기능 (GPS)
 *
 * 이 앱은 위치를 두 가지 방식으로 사용합니다.
 *
 * 1) 정류장 감시 (지오펜스, Geofence)
 *    - 등록한 정류장 주변에 300m 짜리 "보이지 않는 울타리"를 칩니다.
 *    - 울타리 안으로 들어오면 휴대폰이 앱을 깨워 줍니다. → tasks/stopAreaTask.ts
 *    - 계속 GPS 를 켜두지 않아서 배터리를 아낄 수 있습니다.
 *
 * 2) 탑승 확인용 위치 추적
 *    - 알림을 보낸 뒤부터 탑승이 확인될 때까지만 위치를 계속 받습니다. → tasks/boardingTrackingTask.ts
 *    - 도전이 끝나면 바로 멈춥니다.
 */

import * as Location from 'expo-location';

import { ALERT_RADIUS_METERS } from '../config';
import { metersPerSecondToKmh } from '../core/geo';
import { TASK_NAMES } from '../tasks/taskNames';
import type { FavoriteStop, LocationSample } from '../types';

// ─────────────────────────────────────────────
// 권한
// ─────────────────────────────────────────────

export type LocationPermissionState = {
  /** 앱을 쓰는 동안 위치 사용 허용 */
  foreground: boolean;
  /** 앱을 안 쓸 때도(백그라운드) 위치 사용 허용 → 이게 있어야 정류장 알림이 옵니다 */
  background: boolean;
};

/**
 * 위치 권한을 요청합니다.
 * 순서가 중요합니다: "앱 사용 중" 권한을 먼저 받아야 "항상 허용" 권한을 요청할 수 있습니다.
 */
export async function requestLocationPermissions(): Promise<LocationPermissionState> {
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (foreground.status !== 'granted') {
    return { foreground: false, background: false };
  }

  const background = await Location.requestBackgroundPermissionsAsync();
  return { foreground: true, background: background.status === 'granted' };
}

/** 현재 위치 권한 상태를 확인합니다. (요청 창은 띄우지 않음) */
export async function getLocationPermissionState(): Promise<LocationPermissionState> {
  const foreground = await Location.getForegroundPermissionsAsync();
  const background = await Location.getBackgroundPermissionsAsync();
  return {
    foreground: foreground.status === 'granted',
    background: background.status === 'granted',
  };
}

// ─────────────────────────────────────────────
// 1) 정류장 감시 (지오펜스)
// ─────────────────────────────────────────────

/**
 * 등록한 정류장들 주변에 300m 울타리를 칩니다.
 * 정류장 목록이 바뀔 때마다 다시 호출해 주세요. (이전 울타리는 자동으로 교체됩니다)
 *
 * 참고: iOS 는 한 앱당 울타리를 최대 20개까지만 칠 수 있습니다.
 */
export async function startWatchingStops(favorites: FavoriteStop[]): Promise<void> {
  if (favorites.length === 0) {
    await stopWatchingStops();
    return;
  }

  const regions: Location.LocationRegion[] = favorites.map((favorite) => ({
    identifier: favorite.id, // 울타리에 들어왔을 때 어떤 정류장인지 알기 위해 ID 를 붙입니다.
    latitude: favorite.stop.location.latitude,
    longitude: favorite.stop.location.longitude,
    radius: ALERT_RADIUS_METERS,
    notifyOnEnter: true, // 들어올 때만 알림
    notifyOnExit: false,
  }));

  await Location.startGeofencingAsync(TASK_NAMES.stopArea, regions);
}

/** 정류장 감시를 멈춥니다. */
export async function stopWatchingStops(): Promise<void> {
  const isRunning = await Location.hasStartedGeofencingAsync(TASK_NAMES.stopArea);
  if (isRunning) {
    await Location.stopGeofencingAsync(TASK_NAMES.stopArea);
  }
}

// ─────────────────────────────────────────────
// 2) 탑승 확인용 위치 추적
// ─────────────────────────────────────────────

/** 탑승 확인을 위해 위치 추적을 시작합니다. (알림을 보낸 직후 호출) */
export async function startBoardingTracking(): Promise<void> {
  const isRunning = await Location.hasStartedLocationUpdatesAsync(TASK_NAMES.boardingTracking);
  if (isRunning) {
    return;
  }

  await Location.startLocationUpdatesAsync(TASK_NAMES.boardingTracking, {
    accuracy: Location.Accuracy.High,
    timeInterval: 5_000, // 5초마다 (안드로이드)
    distanceInterval: 10, // 또는 10m 움직일 때마다
    showsBackgroundLocationIndicator: true, // iOS: 위치 사용 중 표시
    // 안드로이드는 백그라운드에서 위치를 받으려면 "고정 알림"이 꼭 필요합니다.
    foregroundService: {
      notificationTitle: 'BusStopRun',
      notificationBody: '버스 탑승을 확인하고 있어요 🚌',
    },
  });
}

/** 탑승 확인용 위치 추적을 멈춥니다. (도전이 끝나면 호출) */
export async function stopBoardingTracking(): Promise<void> {
  const isRunning = await Location.hasStartedLocationUpdatesAsync(TASK_NAMES.boardingTracking);
  if (isRunning) {
    await Location.stopLocationUpdatesAsync(TASK_NAMES.boardingTracking);
  }
}

// ─────────────────────────────────────────────
// 변환 도우미
// ─────────────────────────────────────────────

/**
 * expo-location 의 위치 데이터를 우리 앱의 LocationSample 모양으로 바꿉니다.
 *
 * GPS 속도는 초속(m/s)으로 오고, 모를 때는 null 이나 음수(-1)로 옵니다.
 */
export function toLocationSample(location: Location.LocationObject): LocationSample {
  const speedMetersPerSecond = location.coords.speed;
  const hasSpeed = speedMetersPerSecond !== null && speedMetersPerSecond >= 0;

  return {
    coordinate: {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
    },
    timestamp: location.timestamp,
    speedKmh: hasSpeed ? metersPerSecondToKmh(speedMetersPerSecond) : null,
  };
}
