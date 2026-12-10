/**
 * catchPlanner.ts 테스트 ("지금 뛰면 탈 수 있을까?" 계산)
 * 실행: npm test
 *
 * 참고: 직선 300m 는 우회 보정(×1.2) 후 실제 360m 로 계산됩니다.
 *       버스보다 20초 먼저 도착해야 하므로, 쓸 수 있는 시간 = 도착시간 - 20초 입니다.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  buildAlertMessage,
  classifySpeed,
  displaySpeedKmh,
  formatDuration,
  planCatch,
} from './catchPlanner';
import { makeArrival } from './testHelpers';

describe('classifySpeed (속도로 움직임 분류)', () => {
  it('5km/h 이하는 걷기', () => assert.equal(classifySpeed(4.9), 'walk'));
  it('5~8km/h 는 가볍게 뛰기', () => assert.equal(classifySpeed(7), 'jog'));
  it('8~13km/h 는 달리기', () => assert.equal(classifySpeed(11), 'run'));
  it('13km/h 초과는 불가능', () => assert.equal(classifySpeed(15), 'impossible'));
});

describe('planCatch (어떤 버스를 목표로 할지)', () => {
  it('기획 예시: 300m 앞, 버스 3분 2초 후 → 시속 8km 로 뛰면 탈 수 있음', () => {
    // 360m ÷ (182초 - 20초) = 2.22m/s = 8.0km/h
    const plan = planCatch(300, [makeArrival(182)]);

    assert.ok(plan !== null);
    assert.equal(plan.kind, 'jog');
    assert.equal(displaySpeedKmh(plan.requiredSpeedKmh), 8);
    assert.equal(plan.isNextBus, false);
  });

  it('버스가 10분 뒤에 오면 걸어가도 충분', () => {
    const plan = planCatch(300, [makeArrival(600)]);
    assert.equal(plan?.kind, 'walk');
  });

  it('이번 버스가 너무 빠르면 다음 버스를 목표로', () => {
    // 이번 버스: 60초 후 → 360m ÷ 40초 = 32km/h (불가능)
    // 다음 버스: 5분 후 → 360m ÷ 280초 = 4.6km/h (걷기)
    const plan = planCatch(300, [makeArrival(60), makeArrival(300)]);

    assert.equal(plan?.kind, 'walk');
    assert.equal(plan?.isNextBus, true);
    assert.equal(plan?.targetBus.secondsUntilArrival, 300);
  });

  it('이번 버스, 다음 버스 모두 힘들면 이번 버스 기준 impossible', () => {
    const plan = planCatch(300, [makeArrival(30), makeArrival(50)]);

    assert.equal(plan?.kind, 'impossible');
    assert.equal(plan?.isNextBus, false);
  });

  it('버스가 여유 시간(20초)보다 빨리 오면 impossible', () => {
    const plan = planCatch(300, [makeArrival(10)]);
    assert.equal(plan?.kind, 'impossible');
  });

  it('도착 정보가 없으면 null', () => {
    assert.equal(planCatch(300, []), null);
  });
});

describe('displaySpeedKmh (알림용 속도)', () => {
  it('7.2 → 8 로 올림', () => assert.equal(displaySpeedKmh(7.2), 8));
  it('8.0000001 처럼 계산 오차가 있어도 8', () => assert.equal(displaySpeedKmh(8.0000001), 8));
  it('너무 작아도 최소 1', () => assert.equal(displaySpeedKmh(0.2), 1));
});

describe('formatDuration (시간 글자)', () => {
  it('45초', () => assert.equal(formatDuration(45), '45초'));
  it('3분', () => assert.equal(formatDuration(180), '3분'));
  it('3분 2초', () => assert.equal(formatDuration(182), '3분 2초'));
});

describe('buildAlertMessage (알림 문구)', () => {
  it('뛰면 탈 수 있을 때: 속도를 알려준다', () => {
    const plan = planCatch(300, [makeArrival(182)]);
    const message = buildAlertMessage(plan, '7016', '광화문');

    assert.equal(message.title, '🏃 7016번, 지금 뛰면 탑니다!');
    assert.equal(
      message.body,
      '3분 2초 후 도착 · 시속 8km로 달리면 탈 수 있어요! (광화문까지 약 360m)',
    );
  });

  it('다음 버스를 노릴 때: 안내 문구가 붙는다', () => {
    const plan = planCatch(300, [makeArrival(40), makeArrival(150)]);
    const message = buildAlertMessage(plan, '7016', '광화문');

    assert.equal(message.title, '🏃 다음 7016번을 노려보세요!');
    assert.ok(message.body.startsWith('이번 버스는 보내고 다음 버스!'));
  });

  it('도착 정보가 없을 때', () => {
    const message = buildAlertMessage(null, '7016', '광화문');
    assert.equal(message.title, '🚌 7016번 도착 정보가 없어요');
  });
});
