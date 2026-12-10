/**
 * 🧪 "앱 켜둔 상태로 테스트" 모드의 흐름
 *
 * 왜 필요한가요?
 *   Expo Go 앱에서는 백그라운드 위치(지오펜스, 백그라운드 추적)를 쓸 수 없습니다.
 *   그래서 Expo Go 로 실제 정류장에 가서 테스트할 때는 앱 화면을 켜둔 채로,
 *   위치가 올 때마다 이 함수가 지오펜스와 백그라운드 추적이 하던 일을 대신 합니다.
 *
 *   - 진행 중인 도전이 없으면: 정류장 300m 안에 새로 들어왔는지 확인 → 들어왔으면 ① 알림
 *   - 진행 중인 도전이 있으면: ③ 탑승 확인 → ④ 포인트 (원래 흐름과 같은 함수를 씀)
 *
 * 개발 빌드(npx expo run:android)에서는 백그라운드 기능이 동작하므로 이 모드가 없어도 됩니다.
 */

import { findNewlyEnteredStops } from '../core/stopArea';
import { loadActiveChallenge, loadFavorites } from '../services/storage';
import type { LocationSample } from '../types';
import { handleLocationUpdate } from './handleLocationUpdate';
import { handleStopApproach } from './handleStopApproach';

/**
 * 직전 확인 때 300m 안에 있던 정류장 ID 들.
 * 앱을 켜둔 동안만 쓰는 값이라 저장소에 저장하지 않고 메모리에만 둡니다.
 */
let insideStopIds: string[] = [];

/** 테스트 모드를 새로 켤 때 호출합니다. (이전 기록을 지움) */
export function resetForegroundTracking(): void {
  insideStopIds = [];
}

/**
 * 위치 하나를 처리합니다.
 *
 * @returns 화면에 보여줄 한 줄 결과 (특별한 일이 없으면 null)
 */
export async function handleForegroundLocation(sample: LocationSample): Promise<string | null> {
  const activeChallenge = await loadActiveChallenge();

  // ── 데모가 진행 중이면 실제 위치를 섞지 않습니다. ──
  if (activeChallenge?.isDemo) {
    return null;
  }

  // ── 도전 중이면: 탑승 확인 (③④) ──
  if (activeChallenge !== null) {
    const events = await handleLocationUpdate([sample]);
    if (events.includes('arrivedAtStop')) return '📍 정류장 도착! 버스를 타면 자동으로 인증돼요.';
    if (events.includes('boarded')) return '🎉 탑승 성공! 포인트가 적립되었어요.';
    if (events.includes('expired')) return '⏰ 20분이 지나 도전이 끝났어요.';
    return null;
  }

  // ── 도전이 없으면: 정류장 300m 안에 새로 들어왔는지 확인 (①) ──
  const favorites = await loadFavorites();
  const check = findNewlyEnteredStops(insideStopIds, sample.coordinate, favorites);
  insideStopIds = check.insideIds;

  // 한 번에 정류장 하나만 처리합니다. (도전은 한 번에 하나)
  const enteredStop = check.enteredStops[0];
  if (enteredStop === undefined) {
    return null;
  }

  const result = await handleStopApproach(enteredStop, 'real', sample.timestamp);
  return `🔔 ${enteredStop.stop.stopName}: ${result.reason}`;
}
