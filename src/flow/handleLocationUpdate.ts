/**
 * ③④ 위치가 바뀔 때마다 → 탑승 확인 → 포인트 지급
 *
 * 핵심 흐름: [① 알림] → [② 달리기] → [③ 탑승 확인] → [④ 포인트]
 *                                     ▲ 이 파일 ─────────▲
 *
 * 알림 후 GPS 위치가 들어올 때마다 tasks/boardingTrackingTask.ts 가 이 함수를 부릅니다.
 * 데모 모드에서는 dev/demoScenario.ts 가 가짜 위치를 넣어서 부릅니다.
 *
 * 실제 판정 로직은 core/boardingDetector.ts 에 있고,
 * 이 파일은 "저장소에서 꺼내기 → 판정 → 저장 / 알림 / 포인트 지급" 만 담당합니다.
 */

import { updateChallenge, type BoardingEvent } from '../core/boardingDetector';
import { createPointRecord } from '../core/points';
import { stopBoardingTracking } from '../services/location';
import { showNotification } from '../services/notifications';
import {
  addPointRecord,
  clearActiveChallenge,
  loadActiveChallenge,
  saveActiveChallenge,
} from '../services/storage';
import type { Challenge, LocationSample } from '../types';

/**
 * 새 위치들을 처리합니다. (휴대폰은 위치를 여러 개씩 묶어서 줄 때가 있습니다)
 *
 * @returns 처리 중에 일어난 일들 (화면·로그 표시용)
 */
export async function handleLocationUpdate(samples: LocationSample[]): Promise<BoardingEvent[]> {
  let challenge = await loadActiveChallenge();

  // 진행 중인 도전이 없는데 위치가 들어온다면, 추적을 끄는 걸 잊은 것이므로 정리합니다.
  if (challenge === null) {
    await stopBoardingTracking();
    return [];
  }

  const events: BoardingEvent[] = [];

  // 오래된 위치부터 순서대로 처리합니다.
  const sortedSamples = [...samples].sort((a, b) => a.timestamp - b.timestamp);

  for (const sample of sortedSamples) {
    const result = updateChallenge(challenge, sample);
    challenge = result.challenge;
    events.push(result.event);

    if (result.event === 'boarded') {
      await finishWithSuccess(challenge);
      return events;
    }

    if (result.event === 'expired') {
      await finishWithoutBoarding();
      return events;
    }
  }

  // 아직 진행 중이면 바뀐 상태를 저장해 둡니다.
  await saveActiveChallenge(challenge);
  return events;
}

/** 🎉 탑승 성공: 포인트 지급 + 축하 알림 + 위치 추적 종료 */
async function finishWithSuccess(challenge: Challenge): Promise<void> {
  const record = createPointRecord(challenge, Date.now());

  if (record !== null) {
    await addPointRecord(record);

    // 예) "버스 탑승 +10P · 달리기 보너스 +20P"
    const detail = record.items.map((item) => `${item.label} +${item.points}P`).join(' · ');
    const demoTag = record.isDemo ? ' (데모)' : '';
    await showNotification(`🎉 탑승 성공! +${record.total}P${demoTag}`, detail);
  }

  await clearActiveChallenge();
  await stopBoardingTracking();
}

/** ⏰ 시간 초과: 조용히 도전 종료 + 위치 추적 종료 */
async function finishWithoutBoarding(): Promise<void> {
  await clearActiveChallenge();
  await stopBoardingTracking();
}
