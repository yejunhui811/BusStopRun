/**
 * 🚌 탑승 판정기 ("이 사람이 정말 버스를 탔을까?")
 *
 * 도전(Challenge)은 아래 순서로 상태가 바뀝니다.
 *
 *   approaching ──(정류장 40m 안 도착)──▶ waitingAtStop ──(다음 정류장을 차량 속도로 통과)──▶ boarded 🎉
 *        │                                     │
 *        └──────────(20분 동안 탑승 확인 안 됨)──┴──────────────────────────────────────────▶ expired
 *
 * 탑승 판정 방법 (간단 버전):
 *   정류장을 떠난 뒤, 같은 노선의 "다음 정류장" 100m 안을
 *   시속 15km 이상(= 사람 걸음/달리기로는 어려운 속도)으로 지나가면 버스를 탄 것으로 봅니다.
 *
 * 이 파일은 GPS 를 직접 읽지 않습니다.
 * 위치를 하나 받을 때마다 updateChallenge() 를 호출하면 "새 상태"를 돌려주는 순수 함수입니다.
 * → 휴대폰 없이도 boardingDetector.test.ts 로 모든 경우를 테스트할 수 있습니다.
 */

import {
  AT_STOP_RADIUS_METERS,
  CHALLENGE_TIMEOUT_MINUTES,
  NEXT_STOPS_TO_CHECK,
  NEXT_STOP_RADIUS_METERS,
  VEHICLE_MIN_SPEED_KMH,
} from '../config';
import type { CatchPlan, Challenge, FavoriteStop, LocationSample, RouteStop } from '../types';
import { distanceInMeters, metersPerSecondToKmh, speedBetweenSamplesKmh } from './geo';

/**
 * 위치 하나를 처리한 뒤 일어난 일
 * - none          : 특별한 변화 없음
 * - arrivedAtStop : 방금 정류장에 도착함
 * - boarded       : 방금 버스 탑승이 확인됨 → 포인트 지급!
 * - expired       : 시간 초과로 도전 종료
 */
export type BoardingEvent = 'none' | 'arrivedAtStop' | 'boarded' | 'expired';

export type DetectorResult = {
  /** 업데이트된 도전 (저장해 두었다가 다음 위치가 오면 다시 넣어주세요) */
  challenge: Challenge;
  event: BoardingEvent;
};

/** createChallenge() 에 넣는 값들 */
export type NewChallengeInput = {
  favorite: FavoriteStop;
  plan: CatchPlan;
  /** 알림 순간 정류장까지의 직선거리(m) */
  startDistanceMeters: number;
  /** 현재 시각(밀리초). 테스트에서 원하는 시각을 넣을 수 있도록 매개변수로 받습니다. */
  now: number;
  /** 데모 모드인지 */
  isDemo: boolean;
};

/** 알림을 보낸 순간, 새 도전을 만듭니다. */
export function createChallenge(input: NewChallengeInput): Challenge {
  return {
    favorite: input.favorite,
    isDemo: input.isDemo,
    status: 'approaching',
    startedAt: input.now,
    startDistanceMeters: input.startDistanceMeters,
    plan: input.plan,
    arrivedAtStopAt: null,
    approachSpeedKmh: null,
    lastSample: null,
  };
}

/** 도전이 이미 끝났는지 (탑승 성공 또는 시간 초과) */
export function isChallengeFinished(challenge: Challenge): boolean {
  return challenge.status === 'boarded' || challenge.status === 'expired';
}

/**
 * 도전을 시작한 지 20분(CHALLENGE_TIMEOUT_MINUTES)이 지났는지
 *
 * @param now 현재 시각(밀리초)
 */
export function isChallengeTimedOut(challenge: Challenge, now: number): boolean {
  const elapsedMinutes = (now - challenge.startedAt) / 60_000;
  return elapsedMinutes > CHALLENGE_TIMEOUT_MINUTES;
}

/**
 * 지금 속도(km/h)를 구합니다.
 *
 * 1순위: GPS 가 알려준 속도
 * 2순위: 직전 위치와 비교해서 직접 계산한 속도
 * 둘 다 없으면 null
 */
function getCurrentSpeedKmh(
  previous: LocationSample | null,
  current: LocationSample,
): number | null {
  if (current.speedKmh !== null && current.speedKmh >= 0) {
    return current.speedKmh;
  }
  if (previous !== null) {
    return speedBetweenSamplesKmh(previous, current);
  }
  return null;
}

/**
 * "버스를 타고 노선을 따라 이동 중인가?"
 *
 * 다음 정류장들 중 하나의 근처(100m)에 있고, 차량 속도(15km/h 이상)로 움직이면 true.
 */
export function isRidingAlongRoute(
  sample: LocationSample,
  speedKmh: number | null,
  nextStops: RouteStop[],
): boolean {
  if (speedKmh === null || speedKmh < VEHICLE_MIN_SPEED_KMH) {
    return false;
  }

  const stopsToCheck = nextStops.slice(0, NEXT_STOPS_TO_CHECK);

  return stopsToCheck.some(
    (stop) => distanceInMeters(sample.coordinate, stop.location) <= NEXT_STOP_RADIUS_METERS,
  );
}

/**
 * 🎯 메인 함수: 새 위치를 받아 도전 상태를 업데이트합니다.
 *
 * 위치가 올 때마다 호출해 주세요.
 * 원래 challenge 객체는 바꾸지 않고, 바뀐 복사본을 돌려줍니다.
 */
export function updateChallenge(challenge: Challenge, sample: LocationSample): DetectorResult {
  // 이미 끝난 도전이면 아무것도 하지 않습니다.
  if (isChallengeFinished(challenge)) {
    return { challenge, event: 'none' };
  }

  const favorite = challenge.favorite;
  const speedKmh = getCurrentSpeedKmh(challenge.lastSample, sample);

  // 이번 위치를 "마지막 위치"로 기억해 둡니다. (다음 속도 계산용)
  const updated: Challenge = { ...challenge, lastSample: sample };

  // ── 1단계: 시간 초과 확인 ──
  if (isChallengeTimedOut(challenge, sample.timestamp)) {
    return { challenge: { ...updated, status: 'expired' }, event: 'expired' };
  }

  // ── 2단계: 정류장 도착 확인 (아직 가는 중일 때만) ──
  const distanceToStop = distanceInMeters(sample.coordinate, favorite.stop.location);

  if (challenge.status === 'approaching' && distanceToStop <= AT_STOP_RADIUS_METERS) {
    // 정류장까지 온 평균 속도 = 이동한 거리 ÷ 걸린 시간
    const movedMeters = Math.max(0, challenge.startDistanceMeters - distanceToStop);
    const elapsedSeconds = (sample.timestamp - challenge.startedAt) / 1000;
    const approachSpeedKmh =
      elapsedSeconds > 0 ? metersPerSecondToKmh(movedMeters / elapsedSeconds) : null;

    return {
      challenge: {
        ...updated,
        status: 'waitingAtStop',
        arrivedAtStopAt: sample.timestamp,
        approachSpeedKmh,
      },
      event: 'arrivedAtStop',
    };
  }

  // ── 3단계: 탑승 확인 ──
  // 참고: 'approaching' 상태에서도 확인합니다.
  //       GPS 가 띄엄띄엄 찍혀서 정류장 도착을 놓쳤더라도, 버스를 탄 게 확실하면 인정하기 위해서입니다.
  //       (이 경우 정류장까지 온 속도를 모르므로 달리기 보너스는 받지 못합니다.)
  if (isRidingAlongRoute(sample, speedKmh, favorite.nextStops)) {
    return {
      challenge: {
        ...updated,
        status: 'boarded',
        arrivedAtStopAt: updated.arrivedAtStopAt ?? sample.timestamp,
      },
      event: 'boarded',
    };
  }

  // ── 변화 없음 ──
  return { challenge: updated, event: 'none' };
}
