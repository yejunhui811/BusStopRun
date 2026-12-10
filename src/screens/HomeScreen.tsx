/**
 * 🏠 홈 화면
 *
 * 위에서부터:
 *   1. 권한 안내 (위치·알림 권한이 없을 때만)
 *   2. 내 포인트
 *   3. 지금 도전 (① 알림 → ② 달리기 → ③ 탑승 → ④ 포인트)
 *   4. 내 정류장 목록 + 추가 버튼 + 정류장 감시 상태
 *   5. 앱 켜둔 상태로 테스트 (Expo Go 에서 실제 정류장 테스트용)
 *   6. 데모 실행 (밖에 나가지 않고 전체 흐름 체험)
 */

import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ChallengeCard } from '../components/ChallengeCard';
import { ForegroundTestCard } from '../components/ForegroundTestCard';
import { PointsCard } from '../components/PointsCard';
import { runDemoScenario } from '../dev/demoScenario';
import { previewStopAlert } from '../flow/previewStopAlert';
import { busApi } from '../services/busApi';
import {
  getLocationPermissionState,
  requestLocationPermissions,
  startWatchingStops,
  type LocationPermissionState,
} from '../services/location';
import {
  hasNotificationPermission,
  requestNotificationPermission,
} from '../services/notifications';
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
  const [locationPermission, setLocationPermission] = useState<LocationPermissionState | null>(
    null,
  );
  const [notificationAllowed, setNotificationAllowed] = useState<boolean | null>(null);

  /** 정류장 감시(300m 울타리) 상태를 사람이 읽을 수 있는 글자로 (예: "켜짐", "꺼짐: 이유") */
  const [watchStatus, setWatchStatus] = useState('확인 중…');

  // ── 데모 상태 ──
  const [isDemoRunning, setIsDemoRunning] = useState(false);
  const [demoLog, setDemoLog] = useState<string[]>([]);

  /** 알림 미리보기를 불러오는 중인 정류장 ID (버튼에 빙글빙글 표시용) */
  const [previewingId, setPreviewingId] = useState<string | null>(null);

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
    if (locationPermission === null) {
      return; // 아직 권한 확인 전
    }
    if (!locationPermission.background) {
      setWatchStatus('꺼짐: "위치 항상 허용" 권한이 없어요');
      return;
    }
    if (favorites.length === 0) {
      setWatchStatus('꺼짐: 등록한 정류장이 없어요');
      return;
    }

    startWatchingStops(favorites)
      .then(() => setWatchStatus(`켜짐: 정류장 ${favorites.length}곳 300m 감시 중`))
      .catch((error) => {
        // Expo Go(안드로이드)처럼 지오펜스를 쓸 수 없는 환경에서 여기로 옵니다.
        console.warn('[HomeScreen] 정류장 감시 설정 실패', error);
        setWatchStatus(
          '꺼짐: 이 환경에서는 백그라운드 감시를 쓸 수 없어요 (아래 "앱 켜둔 상태로 테스트" 사용)',
        );
      });
  }, [favorites, locationPermission]);

  // ─────────────────────────────────────────────
  // 버튼 동작
  // ─────────────────────────────────────────────

  async function handlePressAllowPermissions() {
    try {
      await requestNotificationPermission();
      await requestLocationPermissions();
    } catch (error) {
      // Expo Go(안드로이드)에서는 "항상 허용" 위치 권한 요청 자체가 실패할 수 있습니다.
      Alert.alert(
        '권한을 다 받지 못했어요',
        `Expo Go 에서는 "위치 항상 허용"을 쓸 수 없어요. 아래 "앱 켜둔 상태로 테스트"를 이용해 주세요.\n\n(${String(error)})`,
      );
    } finally {
      await checkPermissions();
    }
  }

  /** 실제 버스 정보로 "지금 300m 앞이라면 어떤 알림이 오는지" 확인 */
  async function handlePressPreview(favorite: FavoriteStop) {
    setPreviewingId(favorite.id);
    try {
      const message = await previewStopAlert(favorite);
      Alert.alert(message.title, message.body);
    } catch (error) {
      Alert.alert('버스 정보를 가져오지 못했어요', String(error));
    } finally {
      setPreviewingId(null);
    }
  }

  function handlePressRemove(favorite: FavoriteStop) {
    Alert.alert(
      '정류장 삭제',
      `${favorite.route.routeName}번 · ${favorite.stop.stopName}을 삭제할까요?`,
      [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: async () => {
            setFavorites(await removeFavorite(favorite.id));
          },
        },
      ],
    );
  }

  async function handlePressDemo() {
    setIsDemoRunning(true);
    setDemoLog([]);
    try {
      // 알림 권한이 없으면 데모 알림이 안 보이므로 먼저 물어봅니다. (거절해도 데모는 진행)
      if (!(await hasNotificationPermission())) {
        await requestNotificationPermission();
      }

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
                <Text style={styles.favoriteStop}>
                  {favorite.stop.stopName}
                  {favorite.stop.directionName ? ` · ${favorite.stop.directionName}` : ''}
                </Text>
              </View>
              <Button
                label="알림 미리보기"
                variant="secondary"
                loading={previewingId === favorite.id}
                onPress={() => handlePressPreview(favorite)}
              />
              <Button label="삭제" variant="danger" onPress={() => handlePressRemove(favorite)} />
            </View>
          ))
        )}
        <Button label="+ 정류장 추가" variant="secondary" onPress={onPressAddStop} />
        <Text style={styles.watchStatus}>📡 정류장 감시: {watchStatus}</Text>
      </Card>

      {/* 5. 앱 켜둔 상태로 테스트 */}
      <ForegroundTestCard favorites={favorites} />

      {/* 6. 데모 */}
      <Card title="🎬 데모">
        <Text style={styles.body}>
          밖에 나가지 않고 "알림 → 달리기 → 탑승 → 포인트"를 10초 만에 체험해요. (데모 포인트는
          합계에 안 들어가요)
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
    gap: spacing.xs,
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
  watchStatus: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.textSecondary,
    marginVertical: spacing.lg,
  },
});
