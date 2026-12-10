/**
 * boardingDetector.ts 테스트 (탑승 판정)
 * 실행: npm test
 *
 * 테스트 지도 (testHelpers.ts 의 makeFavorite 기준)
 *
 *   북쪽 ▲
 *        │  1200m  다음3 정류장
 *        │   800m  다음2 정류장
 *        │   400m  다음1 정류장
 *        │     0m  ★ 내 정류장
 *        │  -300m  알림 받은 위치
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { Challenge } from '../types';
import { createChallenge, updateChallenge } from './boardingDetector';
import { planCatch } from './catchPlanner';
import { makeArrival, makeFavorite, makeSample } from './testHelpers';

/** 300m 앞에서 알림을 받은 직후의 도전 */
function startTestChallenge(): Challenge {
  const plan = planCatch(300, [makeArrival(182)]);
  assert.ok(plan !== null);
  return createChallenge({
    favorite: makeFavorite(),
    plan,
    startDistanceMeters: 300,
    now: 0,
    isDemo: false,
  });
}

describe('updateChallenge (탑승 판정)', () => {
  it('✅ 성공 흐름: 달려서 정류장 도착 → 기다림 → 버스 타고 다음 정류장 통과', () => {
    let challenge = startTestChallenge();

    // 1) 60초 뒤, 정류장까지 150m 남음 → 아직 가는 중
    let result = updateChallenge(challenge, makeSample(-150, 60, 9));
    assert.equal(result.event, 'none');
    assert.equal(result.challenge.status, 'approaching');
    challenge = result.challenge;

    // 2) 120초 뒤, 정류장 10m 앞 → 정류장 도착!
    result = updateChallenge(challenge, makeSample(-10, 120, 9));
    assert.equal(result.event, 'arrivedAtStop');
    assert.equal(result.challenge.status, 'waitingAtStop');
    // 290m 를 120초에 이동 = 약 8.7km/h
    const approachSpeed = result.challenge.approachSpeedKmh;
    assert.ok(
      approachSpeed !== null && Math.abs(approachSpeed - 8.7) < 0.1,
      `속도: ${approachSpeed}`,
    );
    challenge = result.challenge;

    // 3) 150초 뒤, 정류장에서 기다리는 중 → 변화 없음
    result = updateChallenge(challenge, makeSample(0, 150, 0));
    assert.equal(result.event, 'none');
    challenge = result.challenge;

    // 4) 220초 뒤, 시속 25km 로 다음1 정류장(400m) 근처 통과 → 탑승!
    result = updateChallenge(challenge, makeSample(390, 220, 25));
    assert.equal(result.event, 'boarded');
    assert.equal(result.challenge.status, 'boarded');
  });

  it('❌ 다음 정류장 근처라도 걷는 속도면 탑승이 아님', () => {
    const challenge = { ...startTestChallenge(), status: 'waitingAtStop' as const };

    const result = updateChallenge(challenge, makeSample(400, 300, 5));
    assert.equal(result.event, 'none');
  });

  it('❌ 빠르게 움직여도 노선의 정류장 근처가 아니면 탑승이 아님 (다른 길로 가는 차)', () => {
    const challenge = { ...startTestChallenge(), status: 'waitingAtStop' as const };

    // 200m 지점: 내 정류장과 다음1 정류장 사이, 둘 다 100m 보다 멀다
    const result = updateChallenge(challenge, makeSample(200, 300, 30));
    assert.equal(result.event, 'none');
  });

  it('✅ GPS 속도가 없으면 직전 위치로 속도를 계산해서 판정', () => {
    let challenge: Challenge = { ...startTestChallenge(), status: 'waitingAtStop' };

    // 정류장에서 대기 (속도 정보 없음)
    challenge = updateChallenge(challenge, makeSample(0, 150, null)).challenge;

    // 50초 뒤 400m 이동 = 초속 8m = 시속 28.8km → 탑승
    const result = updateChallenge(challenge, makeSample(400, 200, null));
    assert.equal(result.event, 'boarded');
  });

  it('✅ 정류장 도착을 GPS 가 놓쳤어도 탑승은 인정 (단, 달리기 속도는 모름)', () => {
    const challenge = startTestChallenge(); // 아직 approaching

    const result = updateChallenge(challenge, makeSample(400, 200, 25));
    assert.equal(result.event, 'boarded');
    assert.equal(result.challenge.approachSpeedKmh, null);
  });

  it('⏰ 20분이 지나도 탑승하지 않으면 도전 종료', () => {
    const challenge = startTestChallenge();

    const result = updateChallenge(challenge, makeSample(0, 21 * 60, 0));
    assert.equal(result.event, 'expired');
    assert.equal(result.challenge.status, 'expired');
  });

  it('이미 끝난 도전은 더 이상 바뀌지 않음', () => {
    const finished: Challenge = { ...startTestChallenge(), status: 'boarded' };

    const result = updateChallenge(finished, makeSample(800, 400, 30));
    assert.equal(result.event, 'none');
    assert.equal(result.challenge, finished);
  });
});
