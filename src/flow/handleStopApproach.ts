/**
 * ①② 정류장 300m 앞 도착 → 알림 → (사용자가 달리기 시작)
 *
 * 핵심 흐름: [① 알림] → [② 달리기] → [③ 탑승 확인] → [④ 포인트]
 *                ▲ 이 파일
 *
 * 정류장 300m 울타리(지오펜스)에 들어오면 tasks/stopAreaTask.ts 가 이 함수를 부릅니다.
 * 데모 버튼을 누를 때도 같은 함수를 씁니다. (mode: 'demo')
 *
 * 하는 일:
 *   1. 알림을 보내도 되는지 확인 (쿨타임, 진행 중인 도전)
 *   2. 버스 도착 정보 가져오기
 *   3. "몇 km/h 로 가면 탈 수 있는지" 계산
 *   4. 알림 보내기
 *   5. 탈 수 있는 버스가 있으면 도전 시작 + 탑승 확인용 위치 추적 시작
 */

import { ALERT_COOLDOWN_MINUTES, ALERT_RADIUS_METERS } from '../config';
import {
  createChallenge,
  isChallengeFinished,
  isChallengeTimedOut,
} from '../core/boardingDetector';
import { buildAlertMessage, planCatch } from '../core/catchPlanner';
import { busApi, mockBusApi } from '../services/busApi';
import { startBoardingTracking } from '../services/location';
import { showNotification } from '../services/notifications';
import {
  clearActiveChallenge,
  loadActiveChallenge,
  loadLastAlertTime,
  saveActiveChallenge,
  saveLastAlertTime,
} from '../services/storage';
import type { BusArrival, CatchPlan, FavoriteStop } from '../types';

/**
 * 실행 모드
 * - real : 실제 상황 (실제 버스 API, 실제 GPS 추적)
 * - demo : 데모 버튼 (가짜 버스 데이터, GPS 추적 없음, 쿨타임 무시)
 */
export type FlowMode = 'real' | 'demo';

export type StopApproachResult = {
  /** 도전이 시작되었는지 */
  challengeStarted: boolean;
  /** 결과 설명 (로그·화면 표시용) */
  reason: string;
  plan: CatchPlan | null;
};

export async function handleStopApproach(
  favorite: FavoriteStop,
  mode: FlowMode,
  now: number = Date.now(),
): Promise<StopApproachResult> {
  const isDemo = mode === 'demo';

  // ── 1. 알림을 보내도 되는지 확인 ──

  // 1-1) 진행 중인 도전이 있으면 새로 시작하지 않습니다. (단, 20분 지난 도전은 정리)
  const activeChallenge = await loadActiveChallenge();
  if (activeChallenge && !isChallengeFinished(activeChallenge)) {
    if (isChallengeTimedOut(activeChallenge, now)) {
      await clearActiveChallenge();
    } else if (isDemo && activeChallenge.isDemo) {
      // 데모를 여러 번 눌렀을 때는 이전 데모 도전을 지우고 새로 시작합니다.
      await clearActiveChallenge();
    } else {
      return { challengeStarted: false, reason: '이미 진행 중인 도전이 있어요.', plan: null };
    }
  }

  // 1-2) 같은 정류장 알림은 30분에 한 번만 (데모는 무시)
  if (!isDemo) {
    const lastAlertTime = await loadLastAlertTime(favorite.id);
    const cooldownMs = ALERT_COOLDOWN_MINUTES * 60_000;
    if (lastAlertTime !== null && now - lastAlertTime < cooldownMs) {
      return { challengeStarted: false, reason: '최근에 이미 알림을 보냈어요.', plan: null };
    }
  }

  // ── 2. 버스 도착 정보 가져오기 ──
  const api = isDemo ? mockBusApi : busApi;
  let arrivals: BusArrival[];
  try {
    arrivals = await api.getArrivals(favorite.route.routeId, favorite.stop);
  } catch (error) {
    console.warn('[handleStopApproach] 버스 도착 정보 가져오기 실패', error);
    return { challengeStarted: false, reason: '버스 도착 정보를 가져오지 못했어요.', plan: null };
  }

  // ── 3. 계산 ──
  // 울타리(300m)에 막 들어온 순간이므로 정류장까지 거리는 약 300m 로 봅니다.
  const startDistanceMeters = ALERT_RADIUS_METERS;
  const plan = planCatch(startDistanceMeters, arrivals);

  // ── 4. 알림 보내기 ──
  const message = buildAlertMessage(plan, favorite.route.routeName, favorite.stop.stopName);
  await showNotification(message.title, message.body);
  if (!isDemo) {
    await saveLastAlertTime(favorite.id, now);
  }

  // ── 5. 도전 시작 ──
  if (plan === null || plan.kind === 'impossible') {
    return { challengeStarted: false, reason: '탈 수 있는 버스가 없어요.', plan };
  }

  const challenge = createChallenge({ favorite, plan, startDistanceMeters, now, isDemo });
  await saveActiveChallenge(challenge);

  // 실제 상황에서만 GPS 추적을 켭니다. (데모는 dev/demoScenario.ts 가 가짜 위치를 넣어줌)
  if (!isDemo) {
    try {
      await startBoardingTracking();
    } catch (error) {
      // Expo Go 처럼 백그라운드 위치를 쓸 수 없는 환경에서는 여기서 실패합니다.
      // 도전은 그대로 두고, "앱 켜둔 상태로 테스트" 모드(flow/handleForegroundLocation.ts)가 위치를 넣어 줍니다.
      console.warn('[handleStopApproach] 백그라운드 위치 추적을 시작하지 못했어요', error);
    }
  }

  return { challengeStarted: true, reason: message.title, plan };
}
