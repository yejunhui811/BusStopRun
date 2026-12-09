/**
 * 🎬 데모 시나리오 (밖에 나가지 않고 전체 흐름 확인하기)
 *
 * 홈 화면의 "데모 실행" 버튼을 누르면 실행됩니다.
 * 가짜 위치를 차례로 넣어서 실제와 "똑같은 코드"로 아래 과정을 재현합니다.
 *
 *   ① 정류장 300m 앞 → 알림 "시속 8km로 달리면 탈 수 있어요!"
 *   ② 시속 9km 로 정류장까지 달리기
 *   ③ 정류장에서 버스 기다리기 → 버스 타고 다음 정류장 통과 → 탑승 확인
 *   ④ 포인트 적립 (데모 포인트는 합계에 포함되지 않음)
 *
 * 시간은 빠르게 감기(약 10초)로 진행되지만, 각 위치의 시각(timestamp)은 실제 시간처럼 계산합니다.
 */

import { ALERT_RADIUS_METERS } from '../config';
import type { BoardingEvent } from '../core/boardingDetector';
import { createFavoriteStop } from '../core/favorites';
import { distanceInMeters, moveNorth, pointBetween } from '../core/geo';
import { handleLocationUpdate } from '../flow/handleLocationUpdate';
import { handleStopApproach } from '../flow/handleStopApproach';
import { mockBusApi } from '../services/busApi';
import type { Coordinate, FavoriteStop, LocationSample } from '../types';

// ─────────────────────────────────────────────
// 데모 설정
// ─────────────────────────────────────────────

/** 데모에서 사람이 달리는 속도 */
const DEMO_RUNNING_SPEED_KMH = 9;
/** 데모에서 버스 속도 */
const DEMO_BUS_SPEED_KMH = 25;
/** 화면에서 한 단계씩 보여주는 간격(ms). 숫자를 키우면 데모가 느려집니다. */
const STEP_DELAY_MS = 400;

/** 가짜 위치 하나 + 화면에 보여줄 설명 */
type DemoStep = {
  sample: LocationSample;
  description: string;
};

// ─────────────────────────────────────────────
// 데모용 정류장 / 위치 만들기
// ─────────────────────────────────────────────

/** 가짜 데이터의 첫 번째 정류장을 "자주 타는 정류장"으로 만듭니다. */
async function createDemoFavorite(): Promise<FavoriteStop> {
  const [route] = await mockBusApi.searchRoutes('7016');
  const stops = await mockBusApi.getRouteStops(route.routeId);
  return createFavoriteStop(route, stops, stops[0]);
}

/**
 * from → to 로 일정한 속도로 이동하는 위치들을 만듭니다.
 *
 * @returns 만든 위치들과, 마지막 위치의 시각
 */
function moveSteadily(params: {
  from: Coordinate;
  to: Coordinate;
  distanceMeters: number;
  speedKmh: number;
  startTime: number;
  everySeconds: number;
  describe: (remainingMeters: number) => string;
}): { steps: DemoStep[]; endTime: number } {
  const { from, to, distanceMeters, speedKmh, startTime, everySeconds, describe } = params;

  const metersPerSecond = speedKmh / 3.6;
  const totalSeconds = distanceMeters / metersPerSecond;
  const stepCount = Math.ceil(totalSeconds / everySeconds);

  const steps: DemoStep[] = [];
  for (let step = 1; step <= stepCount; step++) {
    const ratio = Math.min(1, step / stepCount);
    const seconds = totalSeconds * ratio;
    steps.push({
      sample: {
        coordinate: pointBetween(from, to, ratio),
        timestamp: startTime + seconds * 1000,
        speedKmh,
      },
      description: describe(Math.round(distanceMeters * (1 - ratio))),
    });
  }

  return { steps, endTime: startTime + totalSeconds * 1000 };
}

/** 데모 전체 경로(달리기 → 기다리기 → 버스 타기)의 가짜 위치들을 만듭니다. */
function buildDemoSteps(favorite: FavoriteStop, startTime: number): DemoStep[] {
  const stopLocation = favorite.stop.location;
  const startLocation = moveNorth(stopLocation, -ALERT_RADIUS_METERS); // 정류장 남쪽 300m
  const nextStop = favorite.nextStops[0];

  // ② 정류장까지 달리기
  const running = moveSteadily({
    from: startLocation,
    to: stopLocation,
    distanceMeters: ALERT_RADIUS_METERS,
    speedKmh: DEMO_RUNNING_SPEED_KMH,
    startTime,
    everySeconds: 10,
    describe: (remaining) =>
      remaining > 0
        ? `🏃 시속 ${DEMO_RUNNING_SPEED_KMH}km로 달리는 중… 정류장까지 ${remaining}m`
        : '🚏 정류장에 섰어요',
  });

  // ③-1 정류장에서 1분 기다리기 (20초마다 위치)
  const waiting: DemoStep[] = [20, 40, 60].map((seconds) => ({
    sample: {
      coordinate: stopLocation,
      timestamp: running.endTime + seconds * 1000,
      speedKmh: 0,
    },
    description: '⏳ 정류장에서 버스를 기다리는 중…',
  }));
  const busDepartureTime = running.endTime + 60 * 1000;

  // ③-2 버스 타고 다음 정류장까지
  const riding = moveSteadily({
    from: stopLocation,
    to: nextStop.location,
    distanceMeters: distanceInMeters(stopLocation, nextStop.location),
    speedKmh: DEMO_BUS_SPEED_KMH,
    startTime: busDepartureTime,
    everySeconds: 5,
    describe: () => `🚌 버스 타고 ${nextStop.stopName} 쪽으로 이동 중…`,
  });

  return [...running.steps, ...waiting, ...riding.steps];
}

// ─────────────────────────────────────────────
// 데모 실행
// ─────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** 판정 결과를 화면용 글자로 */
function describeEvent(event: BoardingEvent): string | null {
  switch (event) {
    case 'arrivedAtStop':
      return '📍 정류장 도착!';
    case 'boarded':
      return '🎉 탑승 성공! 포인트가 적립되었어요 (데모)';
    case 'expired':
      return '⏰ 시간 초과로 도전이 끝났어요';
    case 'none':
      return null;
  }
}

/**
 * 데모를 실행합니다.
 *
 * @param onProgress 단계가 진행될 때마다 화면에 보여줄 글자를 받는 함수
 */
export async function runDemoScenario(onProgress: (text: string) => void): Promise<void> {
  const favorite = await createDemoFavorite();
  const startTime = Date.now();

  // ① 알림
  onProgress(`① ${favorite.stop.stopName} 300m 앞에 왔다고 가정합니다…`);
  const result = await handleStopApproach(favorite, 'demo', startTime);
  if (!result.challengeStarted) {
    onProgress(`데모를 시작하지 못했어요: ${result.reason}`);
    return;
  }
  onProgress(`🔔 알림: ${result.reason}`);

  // ②③④ 가짜 위치를 하나씩 넣기
  for (const step of buildDemoSteps(favorite, startTime)) {
    await sleep(STEP_DELAY_MS);
    onProgress(step.description);

    const events = await handleLocationUpdate([step.sample]);

    for (const event of events) {
      const text = describeEvent(event);
      if (text) onProgress(text);
    }

    if (events.includes('boarded') || events.includes('expired')) {
      return;
    }
  }
}
