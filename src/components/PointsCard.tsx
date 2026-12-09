/**
 * 포인트 카드: 모은 포인트 합계 + 최근 내역
 */

import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '../theme';
import type { PointRecord } from '../types';
import { Card } from './Card';

/** 최근 내역을 몇 개까지 보여줄지 */
const RECENT_COUNT = 3;

type PointsCardProps = {
  /** 포인트 내역 (최근 것이 앞) */
  records: PointRecord[];
};

/** 밀리초 시각 → "12/9 08:31" */
function formatDateTime(time: number): string {
  const date = new Date(time);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${date.getMonth() + 1}/${date.getDate()} ${hours}:${minutes}`;
}

export function PointsCard({ records }: PointsCardProps) {
  // 데모 포인트는 합계에서 뺍니다.
  const totalPoints = records
    .filter((record) => !record.isDemo)
    .reduce((total, record) => total + record.total, 0);

  const recentRecords = records.slice(0, RECENT_COUNT);

  return (
    <Card>
      <Text style={styles.caption}>내 포인트</Text>
      <Text style={styles.total}>{totalPoints.toLocaleString()} P</Text>

      {recentRecords.length === 0 ? (
        <Text style={styles.empty}>아직 적립 내역이 없어요. 첫 버스를 잡아보세요! 🏃</Text>
      ) : (
        recentRecords.map((record) => (
          <View key={record.id} style={styles.row}>
            <Text style={styles.rowText}>
              {formatDateTime(record.earnedAt)} · {record.routeName}번 {record.stopName}
              {record.isDemo ? ' (데모)' : ''}
            </Text>
            <Text style={styles.rowPoints}>+{record.total}</Text>
          </View>
        ))
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  caption: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  total: {
    fontSize: 36,
    fontWeight: '800',
    color: colors.success,
    marginBottom: spacing.sm,
  },
  empty: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  rowText: {
    fontSize: 14,
    color: colors.text,
    flex: 1,
  },
  rowPoints: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.success,
  },
});
