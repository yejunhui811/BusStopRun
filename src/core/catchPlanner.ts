/**
 * 🧮 "지금 뛰면 탈 수 있을까?" 계산기
 *
 * 정류장까지의 거리와 버스 도착 시간을 받아서
 *   1) 몇 km/h 로 가야 하는지 계산하고
 *   2) 걷기 / 가볍게 뛰기 / 달리기 / 불가능 중 하나로 분류하고
 *   3) 알림에 보여줄 문구를 만듭니다.
 *
 * 휴대폰 기능은 쓰지 않는 순수 계산이므로 catchPlanner.test.ts 로 쉽게 테스트할 수 있습니다.
 */

import {
  JOG_MAX_SPEED_KMH,
  RUN_MAX_SPEED_KMH,
  SAFETY_MARGIN_SECONDS,
  WALKING_DETOUR_FACTOR,
  WALK_MAX_SPEED_KMH,
} from '../config';
import type { BusArrival, CatchPlan, MoveKind } from '../types';
import { metersPerSecondToKmh } from './geo';

/**
 * 필요한 속도(km/h)를 보고 어떤 움직임이 필요한지 분류합니다.
 *
 * @example
 * classifySpeed(4)  // 'walk'
 * classifySpeed(7)  // 'jog'
 * classifySpeed(11) // 'run'
 * classifySpeed(20) // 'impossible'
 */
export function classifySpeed(requiredSpeedKmh: number): MoveKind {
  if (requiredSpeedKmh <= WALK_MAX_SPEED_KMH) return 'walk';
  if (requiredSpeedKmh <= JOG_MAX_SPEED_KMH) return 'jog';
  if (requiredSpeedKmh <= RUN_MAX_SPEED_KMH) return 'run';
  return 'impossible';
}

/**
 * 버스 한 대를 잡기 위한 계획을 세웁니다.
 *
 * 계산 순서:
 *   1. 쓸 수 있는 시간 = 버스 도착까지 남은 시간 - 여유 시간(20초)
 *   2. 필요한 속도 = 실제 걸을 거리 ÷ 쓸 수 있는 시간
 *
 * 쓸 수 있는 시간이 0 이하면 (이미 버스가 거의 다 왔으면) 무조건 'impossible' 입니다.
 * 이때 requiredSpeedKmh 는 Infinity 가 되며, 'impossible' 계획으로는 도전을 시작하지 않습니다.
 */
export function planForBus(
  walkingDistanceMeters: number,
  bus: BusArrival,
  isNextBus: boolean,
): CatchPlan {
  const availableSeconds = bus.secondsUntilArrival - SAFETY_MARGIN_SECONDS;

  const requiredSpeedKmh =
    availableSeconds > 0
      ? metersPerSecondToKmh(walkingDistanceMeters / availableSeconds)
      : Infinity;

  return {
    kind: classifySpeed(requiredSpeedKmh),
    requiredSpeedKmh,
    targetBus: bus,
    isNextBus,
    walkingDistanceMeters,
  };
}

/**
 * 🎯 메인 함수: 어떤 버스를 목표로 할지 정합니다.
 *
 * - 이번 버스를 탈 수 있으면 → 이번 버스
 * - 이번 버스는 힘들고 다음 버스는 탈 수 있으면 → 다음 버스
 * - 둘 다 힘들면 → 이번 버스 ('impossible' 계획, 알림만 보내고 도전은 시작하지 않음)
 * - 도착 정보가 아예 없으면 → null
 *
 * @param straightDistanceMeters 정류장까지의 직선거리(m)
 * @param arrivals 곧 도착하는 버스 목록 (도착이 빠른 순서)
 */
export function planCatch(
  straightDistanceMeters: number,
  arrivals: BusArrival[],
): CatchPlan | null {
  if (arrivals.length === 0) {
    return null;
  }

  // 길은 직선이 아니므로 실제 걸을 거리로 보정합니다.
  const walkingDistanceMeters = straightDistanceMeters * WALKING_DETOUR_FACTOR;

  // 1) 이번 버스
  const thisBusPlan = planForBus(walkingDistanceMeters, arrivals[0], false);
  if (thisBusPlan.kind !== 'impossible') {
    return thisBusPlan;
  }

  // 2) 다음 버스
  const nextBus = arrivals[1];
  if (nextBus) {
    const nextBusPlan = planForBus(walkingDistanceMeters, nextBus, true);
    if (nextBusPlan.kind !== 'impossible') {
      return nextBusPlan;
    }
  }

  // 3) 둘 다 힘듦
  return thisBusPlan;
}

// ─────────────────────────────────────────────
// 알림 문구 만들기
// ─────────────────────────────────────────────

/**
 * 알림에 보여줄 속도(정수 km/h). 모자라지 않도록 올림합니다.
 *
 * 컴퓨터 계산 오차(예: 8.0000001)로 9가 되지 않도록 소수 첫째 자리에서 한 번 정리한 뒤 올림합니다.
 *
 * @example
 * displaySpeedKmh(7.2) // 8
 * displaySpeedKmh(8.0) // 8
 */
export function displaySpeedKmh(speedKmh: number): number {
  const roundedToOneDecimal = Math.round(speedKmh * 10) / 10;
  return Math.max(1, Math.ceil(roundedToOneDecimal));
}

/**
 * 초를 "3분 2초" 같은 읽기 쉬운 글자로 바꿉니다.
 *
 * @example
 * formatDuration(45)  // "45초"
 * formatDuration(180) // "3분"
 * formatDuration(182) // "3분 2초"
 */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  const restSeconds = seconds % 60;

  if (minutes === 0) return `${restSeconds}초`;
  if (restSeconds === 0) return `${minutes}분`;
  return `${minutes}분 ${restSeconds}초`;
}

/** 휴대폰 알림에 들어갈 제목과 내용 */
export type AlertMessage = {
  title: string;
  body: string;
};

/**
 * 📣 계획을 보고 알림 문구를 만듭니다.
 *
 * 예시 결과:
 *   제목: 🏃 7016번, 지금 뛰면 탑니다!
 *   내용: 3분 2초 후 도착 · 시속 8km로 달리면 탈 수 있어요! (광화문까지 약 360m)
 */
export function buildAlertMessage(
  plan: CatchPlan | null,
  routeName: string,
  stopName: string,
): AlertMessage {
  // 도착 정보가 없을 때
  if (plan === null) {
    return {
      title: `🚌 ${routeName}번 도착 정보가 없어요`,
      body: '운행이 끝났거나 아직 출발 전이에요.',
    };
  }

  const arrivalText = `${formatDuration(plan.targetBus.secondsUntilArrival)} 후 도착`;
  const distanceText = `(${stopName}까지 약 ${Math.round(plan.walkingDistanceMeters)}m)`;
  const speed = displaySpeedKmh(plan.requiredSpeedKmh);

  // 다음 버스를 노리는 경우에는 앞에 안내를 한 줄 붙입니다.
  const nextBusPrefix = plan.isNextBus ? '이번 버스는 보내고 다음 버스! ' : '';

  switch (plan.kind) {
    case 'walk':
      return {
        title: `🚶 ${routeName}번, 걸어가도 충분해요`,
        body: `${nextBusPrefix}${arrivalText} · 천천히 걸어가도 탈 수 있어요 ${distanceText}`,
      };

    case 'jog':
    case 'run':
      return {
        title: plan.isNextBus
          ? `🏃 다음 ${routeName}번을 노려보세요!`
          : `🏃 ${routeName}번, 지금 뛰면 탑니다!`,
        body: `${nextBusPrefix}${arrivalText} · 시속 ${speed}km로 달리면 탈 수 있어요! ${distanceText}`,
      };

    case 'impossible':
      return {
        title: `😢 이번 ${routeName}번은 힘들어요`,
        body: `${arrivalText}라 너무 촉박해요. 무리해서 뛰지 마세요!`,
      };
  }
}
