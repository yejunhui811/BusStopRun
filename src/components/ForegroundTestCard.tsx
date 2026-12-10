/**
 * 🧪 "앱 켜둔 상태로 테스트" 카드
 *
 * Expo Go 에서는 앱을 꺼두면 위치를 받을 수 없어서 정류장 300m 알림이 오지 않습니다.
 * 이 카드의 [테스트 시작]을 누르고 **화면을 켜둔 채로** 정류장에 걸어가면
 * 실제 위치와 실제 버스 정보로 "알림 → 달리기 → 탑승 → 포인트" 전체를 확인할 수 있습니다.
 *
 * 실제 처리는 flow/handleForegroundLocation.ts 가 합니다. 이 파일은 켜고 끄기와 화면 표시만 담당합니다.
 */

import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { findNearestStop } from '../core/stopArea';
import {
  handleForegroundLocation,
  resetForegroundTracking,
} from '../flow/handleForegroundLocation';
import { requestForegroundLocationPermission, watchForegroundLocation } from '../services/location';
import { colors, spacing } from '../theme';
import type { FavoriteStop } from '../types';
import { Button } from './Button';
import { Card } from './Card';

/** 화면에 남겨 둘 기록 줄 수 */
const MAX_LOG_LINES = 5;

type ForegroundTestCardProps = {
  /** 등록한 정류장 목록 (가장 가까운 정류장까지 거리를 보여주는 데 사용) */
  favorites: FavoriteStop[];
};

export function ForegroundTestCard({ favorites }: ForegroundTestCardProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [nearestText, setNearestText] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);

  /** 위치 받기를 멈추는 함수 (테스트 중일 때만 들어 있음) */
  const stopWatchingRef = useRef<(() => void) | null>(null);
  /** 이전 위치를 처리하는 중이면 다음 위치는 건너뜀 (처리가 겹치지 않도록) */
  const isProcessingRef = useRef(false);
  /** 위치 콜백 안에서 항상 최신 정류장 목록을 보기 위해 ref 에도 넣어 둠 */
  const favoritesRef = useRef(favorites);
  favoritesRef.current = favorites;

  function addLog(line: string) {
    const time = new Date().toLocaleTimeString();
    setLog((previous) => [`${time} ${line}`, ...previous].slice(0, MAX_LOG_LINES));
  }

  async function startTest() {
    const allowed = await requestForegroundLocationPermission();
    if (!allowed) {
      addLog('⚠️ 위치 권한이 없어서 시작할 수 없어요.');
      return;
    }

    resetForegroundTracking();
    stopWatchingRef.current = await watchForegroundLocation(async (sample) => {
      // 가장 가까운 정류장까지 거리 표시
      const nearest = findNearestStop(sample.coordinate, favoritesRef.current);
      setNearestText(
        nearest
          ? `${nearest.favorite.route.routeName}번 ${nearest.favorite.stop.stopName}까지 ${Math.round(nearest.distanceMeters)}m`
          : '등록한 정류장이 없어요',
      );

      // 알림 / 탑승 확인
      if (isProcessingRef.current) return;
      isProcessingRef.current = true;
      try {
        const result = await handleForegroundLocation(sample);
        if (result) addLog(result);
      } catch (error) {
        addLog(`오류: ${String(error)}`);
      } finally {
        isProcessingRef.current = false;
      }
    });

    setIsRunning(true);
    addLog('▶️ 테스트 시작. 화면을 켜둔 채로 정류장에 걸어가 보세요.');
  }

  function stopTest() {
    stopWatchingRef.current?.();
    stopWatchingRef.current = null;
    setIsRunning(false);
    setNearestText(null);
    addLog('⏹️ 테스트를 멈췄어요.');
  }

  // 화면을 떠나면 위치 받기를 꼭 멈춥니다. (배터리 보호)
  useEffect(() => {
    return () => stopWatchingRef.current?.();
  }, []);

  return (
    <Card title="🧪 앱 켜둔 상태로 테스트 (Expo Go용)">
      <Text style={styles.body}>
        Expo Go 에서는 앱을 꺼두면 정류장 알림이 오지 않아요. 테스트를 시작하고 화면을 켜둔 채로
        정류장에 걸어가면 실제 버스 정보로 전체 흐름을 확인할 수 있어요.
      </Text>

      {isRunning ? (
        <Button label="테스트 멈추기" variant="secondary" onPress={stopTest} />
      ) : (
        <Button label="테스트 시작" onPress={startTest} />
      )}

      {nearestText ? <Text style={styles.nearest}>📍 {nearestText}</Text> : null}

      {log.map((line, index) => (
        <Text key={index} style={styles.logLine}>
          {line}
        </Text>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  body: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  nearest: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.bus,
    marginTop: spacing.sm,
  },
  logLine: {
    fontSize: 13,
    color: colors.text,
    marginTop: spacing.xs,
  },
});
