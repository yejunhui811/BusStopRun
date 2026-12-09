/**
 * 🏠 홈 화면
 *
 * 위에서부터:
 *   1. 권한 안내 (위치·알림 권한이 없을 때만)
 *   2. 내 포인트
 *   3. 지금 도전 (① 알림 → ② 달리기 → ③ 탑승 → ④ 포인트)
 *   4. 내 정류장 목록 + 추가 버튼
 *   5. 데모 실행 (밖에 나가지 않고 전체 흐름 체험)
 */

import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ChallengeCard } from '../components/ChallengeCard';
import { PointsCard } from '../components/PointsCard';
import { runDemoScenario } from '../dev/demoScenario';
import { busApi } from '../services/busApi';
import {
  getLocationPermissionState,
  requestLocationPermissions,
  startWatchingStops,
  type LocationPermissionState,
} from '../services/location';
import { hasNotificationPermission, requestNotificationPermission } from '../services/notifications';
import {
  loadActiveChallenge,
  loadFavorites,
  loadPointRecords,
  removeFavorite,
} from '../services/storage';
import { colors, spacing } from '../theme';
import type { Challenge, FavoriteStop, PointRecord } from '../types';

/** 화면을 몇 초마다 새로 고칠지 (백그라운드 작업이 바꾼 데이터를 보여주기 위해) */
const REFRESH_INTERVAL_MS = 2_000;

type HomeScreenProps = {
  /** "정류장 추가" 버튼을 누르면 호출 */
  onPressAddStop: () => void;
};

export function HomeScreen({ onPressAddStop }: HomeScreenProps) {
  // ── 화면에 보여줄 데이터 ──
  const [favorites, setFavorites] = useState<FavoriteStop[]>([]);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [pointRecords, setPointRecords] = useState<PointRecord[]>([]);
  const [now, setNow] = useState(Date.now());

  // ── 권한 상태 ──
  const [locationPermission, setLocationPermission] = useState<LocationPermissionState | null>(null);
  const [notificationAllowed, setNotificationAllowed] = useState<boolean | null>(null);

  // ── 데모 상태 ──
  const [isDemoRunning, setIsDemoRunning] = useState(false);
  const [demoLog, setDemoLog] = useState<string[]>([]);

  /** 저장소에서 최신 데이터를 다시 읽어옵니다. */
  const reload = useCallback(async () => {
    setFavorites(await loadFavorites());
    setChallenge(await loadActiveChallenge());
    setPointRecords(await loadPointRecords());
    setNow(Date.now());
  }, []);

  /** 권한 상태를 다시 확인합니다. */
  const checkPermissions = useCallback(async () => {
    setLocationPermission(await getLocationPermissionState());
    setNotificationAllowed(await hasNotificationPermission());
  }, []);

  // 화면이 처음 뜰 때 + 이후 2초마다 새로 고침
  useEffect(() => {
    reload();
    checkPermissions();
    const timer = setInterval(reload, REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [reload, checkPermissions]);

  // 정류장 목록이 바뀌거나 권한이 생기면 → 정류장 감시(300m 울타리)를 다시 설정
  useEffect(() => {
    if (locationPermission?.background) {
      startWatchingStops(favorites).catch((error) =>
        console.warn('[HomeScreen] 정류장 감시 설정 실패', error),
      );
    }
  }, [favorites, locationPermission]);

  // ─────────────────────────────────────────────
  // 버튼 동작
  // ─────────────────────────────────────────────

  async function handlePressAllowPermissions() {
    await requestNotificationPermission();
    await requestLocationPermissions();
    await checkPermissions();
  }

  function handlePressRemove(favorite: FavoriteStop) {
    Alert.alert('정류장 삭제', `${favorite.route.routeName}번 · ${favorite.stop.stopName}을 삭제할까요?`, [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          setFavorites(await removeFavorite(favorite.id));
        },
      },
    ]);
  }

  async function handlePressDemo() {
    setIsDemoRunning(true);
    setDemoLog([]);
    try {
      await runDemoScenario((text) => {
        // 로그를 한 줄씩 추가하고, 화면도 바로 새로 고칩니다.
        setDemoLog((previous) => [...previous, text]);
        reload();
      });
    } catch (error) {
      setDemoLog((previous) => [...previous, `오류가 발생했어요: ${String(error)}`]);
    } finally {
      setIsDemoRunning(false);
      reload();
    }
  }

  // ─────────────────────────────────────────────
  // 화면
  // ─────────────────────────────────────────────

  const needsPermission =
    locationPermission !== null &&
    (!locationPermission.background || notificationAllowed === false);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.appTitle}>BusStopRun 🏃🚌</Text>
      <Text style={styles.appSubtitle}>달려서 버스 잡고, 포인트 받기</Text>

      {/* 1. 권한 안내 */}
      {needsPermission ? (
        <Card title="🔔 권한이 필요해요">
          <Text style={styles.body}>
            정류장 300m 앞에서 알림을 받으려면 "위치: 항상 허용"과 "알림" 권한이 필요해요.
          </Text>
          <Button label="권한 허용하기" onPress={handlePressAllowPermissions} />
        </Card>
      ) : null}

      {/* 2. 포인트 */}
      <PointsCard records={pointRecords} />

      {/* 3. 지금 도전 */}
      <ChallengeCard challenge={challenge} now={now} />

      {/* 4. 내 정류장 */}
      <Card title="내 정류장">
        {favorites.length === 0 ? (
          <Text style={styles.body}>자주 타는 정류장과 버스를 등록해 주세요.</Text>
        ) : (
          favorites.map((favorite) => (
            <View key={favorite.id} style={styles.favoriteRow}>
              <View style={styles.favoriteInfo}>
                <Text style={styles.favoriteRoute}>{favorite.route.routeName}번</Text>
                <Text style={styles.favoriteStop}>{favorite.stop.stopName}</Text>
              </View>
              <Button label="삭제" variant="danger" onPress={() => handlePressRemove(favorite)} />
            </View>
          ))
        )}
        <Button label="+ 정류장 추가" variant="secondary" onPress={onPressAddStop} />
      </Card>

      {/* 5. 데모 */}
      <Card title="🎬 데모">
        <Text style={styles.body}>
          밖에 나가지 않고 "알림 → 달리기 → 탑승 → 포인트"를 10초 만에 체험해요. (데모 포인트는 합계에 안 들어가요)
        </Text>
        <Button label="데모 실행" onPress={handlePressDemo} loading={isDemoRunning} />
        {demoLog.map((line, index) => (
          <Text key={index} style={styles.logLine}>
            {line}
          </Text>
        ))}
      </Card>

      <Text style={styles.footer}>버스 데이터: {busApi.name}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingTop: spacing.lg * 2,
  },
  appTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
  },
  appSubtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  body: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  favoriteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: spacing.xs,
  },
  favoriteInfo: {
    flex: 1,
  },
  favoriteRoute: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.bus,
  },
  favoriteStop: {
    fontSize: 14,
    color: colors.text,
  },
  logLine: {
    fontSize: 13,
    color: colors.text,
    marginTop: spacing.xs,
  },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.textSecondary,
    marginVertical: spacing.lg,
  },
});
