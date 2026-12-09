/**
 * 핵심 흐름 표시줄:  ① 알림 → ② 달리기 → ③ 탑승 → ④ 포인트
 *
 * 지금 몇 번째 단계인지 색으로 보여줘서, 사용자가 "다음에 뭘 하면 되는지" 바로 알 수 있게 합니다.
 */

import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '../theme';

const STEPS = ['알림', '달리기', '탑승', '포인트'] as const;

type FlowStepsProps = {
  /** 현재 단계 (0 = 알림, 1 = 달리기, 2 = 탑승, 3 = 포인트) */
  currentStep: number;
};

export function FlowSteps({ currentStep }: FlowStepsProps) {
  return (
    <View style={styles.row}>
      {STEPS.map((label, index) => {
        const isDone = index < currentStep;
        const isCurrent = index === currentStep;

        return (
          <View key={label} style={styles.step}>
            <View
              style={[
                styles.circle,
                isDone && styles.circleDone,
                isCurrent && styles.circleCurrent,
              ]}
            >
              <Text style={[styles.number, (isDone || isCurrent) && styles.numberActive]}>
                {isDone ? '✓' : index + 1}
              </Text>
            </View>
            <Text style={[styles.label, isCurrent && styles.labelCurrent]}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const CIRCLE_SIZE = 32;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: spacing.sm,
  },
  step: {
    alignItems: 'center',
    flex: 1,
  },
  circle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleDone: {
    backgroundColor: colors.success,
  },
  circleCurrent: {
    backgroundColor: colors.primary,
  },
  number: {
    fontWeight: '700',
    color: colors.textSecondary,
  },
  numberActive: {
    color: colors.textOnPrimary,
  },
  label: {
    marginTop: spacing.xs,
    fontSize: 12,
    color: colors.textSecondary,
  },
  labelCurrent: {
    color: colors.primary,
    fontWeight: '700',
  },
});
