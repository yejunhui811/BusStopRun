/**
 * 진행 중인 도전 카드
 *
 * 도전이 없으면 "정류장 300m 앞에 가면 알려드릴게요" 안내를,
 * 도전 중이면 현재 단계와 목표 버스·속도를 보여줍니다.
 */

import { StyleSheet, Text } from 'react-native';

import { displaySpeedKmh, formatDuration } from '../core/catchPlanner';
import { colors, spacing } from '../theme';
import type { Challenge, ChallengeStatus } from '../types';
import { Card } from './Card';
import { FlowSteps } from './FlowSteps';

/** 도전 상태 → FlowSteps 의 단계 번호 (0 알림, 1 달리기, 2 탑승, 3 포인트) */
const STEP_BY_STATUS: Record<ChallengeStatus, number> = {
  approaching: 1, // 알림 받음 → 달리는 중
  waitingAtStop: 2, // 정류장 도착 → 탑승 대기
  boarded: 3,
  expired: 0,
};

/** 도전 상태 → 사용자에게 보여줄 한 줄 안내 */
const GUIDE_BY_STATUS: Record<ChallengeStatus, string> = {
  approaching: '🏃 정류장으로 가는 중이에요. 화이팅!',
  waitingAtStop: '⏳ 정류장 도착! 버스를 타면 자동으로 인증돼요.',
  boarded: '🎉 탑승 성공!',
  expired: '⏰ 도전 시간이 끝났어요.',
};

type ChallengeCardProps = {
  challenge: Challenge | null;
  /** 현재 시각(밀리초). 화면이 주기적으로 새로 그려질 때 남은 시간을 다시 계산하기 위해 받습니다. */
  now: number;
};

export function ChallengeCard({ challenge, now }: ChallengeCardProps) {
  // 도전이 없을 때
  if (challenge === null) {
    return (
      <Card title="지금 도전">
        <FlowSteps currentStep={0} />
        <Text style={styles.guide}>
          등록한 정류장 300m 앞에 가면 "지금 뛰면 탈 수 있는지" 알려드릴게요.
        </Text>
      </Card>
    );
  }

  const { plan, favorite } = challenge;

  // 버스 도착까지 남은 시간 = (알림 당시 남은 시간) - (알림 후 지난 시간)
  const elapsedSeconds = (now - challenge.startedAt) / 1000;
  const secondsLeft = plan.targetBus.secondsUntilArrival - elapsedSeconds;

  return (
    <Card title={challenge.isDemo ? '지금 도전 (데모)' : '지금 도전'}>
      <FlowSteps currentStep={STEP_BY_STATUS[challenge.status]} />

      <Text style={styles.target}>
        🚌 {favorite.route.routeName}번 · {favorite.stop.stopName}
      </Text>
      <Text style={styles.detail}>
        목표 속도 시속 {displaySpeedKmh(plan.requiredSpeedKmh)}km ·{' '}
        {secondsLeft > 0
          ? `버스 도착까지 약 ${formatDuration(secondsLeft)}`
          : '버스 도착 시간이 지났어요'}
      </Text>

      <Text style={styles.guide}>{GUIDE_BY_STATUS[challenge.status]}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  target: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
  },
  detail: {
    fontSize: 14,
    color: colors.bus,
    marginTop: spacing.xs,
  },
  guide: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    lineHeight: 20,
  },
});
