/**
 * ➕ 정류장 추가 화면
 *
 * 순서:
 *   1단계) 버스 번호 검색  (예: 7016)
 *   2단계) 노선 선택       (같은 번호라도 지역별로 여러 개일 수 있음)
 *   3단계) 정류장 선택     → 저장하고 홈으로
 */

import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '../components/Button';
import { createFavoriteStop } from '../core/favorites';
import { busApi } from '../services/busApi';
import { addFavorite } from '../services/storage';
import { colors, radius, spacing } from '../theme';
import type { BusRoute, RouteStop } from '../types';

/**
 * 정류장 목록에 보여줄 보조 설명. 예: "정류장 번호 01234 · 은평차고지 방향"
 * 정보가 없으면 빈 칸 대신 안내 문구를 보여줍니다.
 */
function describeStop(stop: RouteStop): string {
  const parts: string[] = [];
  if (stop.arsId) parts.push(`정류장 번호 ${stop.arsId}`);
  if (stop.directionName) parts.push(stop.directionName);
  return parts.length > 0 ? parts.join(' · ') : '방향 정보 없음';
}

type AddStopScreenProps = {
  /** 저장을 마치거나 뒤로 가기를 누르면 호출 */
  onClose: () => void;
};

export function AddStopScreen({ onClose }: AddStopScreenProps) {
  const [routeNumber, setRouteNumber] = useState('');
  const [routes, setRoutes] = useState<BusRoute[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<BusRoute | null>(null);
  const [stops, setStops] = useState<RouteStop[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // ─────────────────────────────────────────────
  // 1단계: 버스 번호 검색
  // ─────────────────────────────────────────────
  async function handleSearch() {
    if (routeNumber.trim() === '') {
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setSelectedRoute(null);
    setStops([]);

    try {
      const foundRoutes = await busApi.searchRoutes(routeNumber);
      setRoutes(foundRoutes);
      if (foundRoutes.length === 0) {
        setErrorMessage('검색 결과가 없어요. 번호를 확인해 주세요.');
      }
    } catch (error) {
      setErrorMessage(`검색에 실패했어요: ${String(error)}`);
    } finally {
      setIsLoading(false);
    }
  }

  // ─────────────────────────────────────────────
  // 2단계: 노선 선택 → 정류장 목록 불러오기
  // ─────────────────────────────────────────────
  async function handleSelectRoute(route: BusRoute) {
    setSelectedRoute(route);
    setIsLoading(true);
    setErrorMessage(null);

    try {
      setStops(await busApi.getRouteStops(route.routeId));
    } catch (error) {
      setErrorMessage(`정류장 목록을 불러오지 못했어요: ${String(error)}`);
    } finally {
      setIsLoading(false);
    }
  }

  // ─────────────────────────────────────────────
  // 3단계: 정류장 선택 → 저장
  // ─────────────────────────────────────────────
  async function handleSelectStop(stop: RouteStop) {
    if (selectedRoute === null) {
      return;
    }
    const favorite = createFavoriteStop(selectedRoute, stops, stop);
    await addFavorite(favorite);
    onClose();
  }

  // ─────────────────────────────────────────────
  // 화면
  // ─────────────────────────────────────────────
  return (
    <View style={styles.screen}>
      <Button label="← 뒤로" variant="secondary" onPress={onClose} />

      <Text style={styles.title}>정류장 추가</Text>

      {/* 1단계: 검색창 */}
      <Text style={styles.stepLabel}>1. 버스 번호</Text>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          value={routeNumber}
          onChangeText={setRouteNumber}
          placeholder="예: 7016"
          keyboardType="default"
          returnKeyType="search"
          onSubmitEditing={handleSearch}
        />
        <View style={styles.searchButton}>
          <Button
            label="검색"
            onPress={handleSearch}
            loading={isLoading && selectedRoute === null}
          />
        </View>
      </View>

      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

      {/* 2단계: 노선 목록 (노선을 고르기 전까지만 보임) */}
      {selectedRoute === null && routes.length > 0 ? (
        <>
          <Text style={styles.stepLabel}>2. 노선 선택</Text>
          <FlatList
            data={routes}
            keyExtractor={(route) => route.routeId}
            renderItem={({ item: route }) => (
              <Pressable style={styles.listItem} onPress={() => handleSelectRoute(route)}>
                <Text style={styles.listTitle}>{route.routeName}번</Text>
                <Text style={styles.listSubtitle}>{route.description}</Text>
              </Pressable>
            )}
          />
        </>
      ) : null}

      {/* 3단계: 정류장 목록 */}
      {selectedRoute !== null ? (
        <>
          <Text style={styles.stepLabel}>
            3. {selectedRoute.routeName}번을 타는 정류장을 골라주세요
          </Text>
          <FlatList
            data={stops}
            keyExtractor={(stop) => `${stop.order}-${stop.stopId}`}
            renderItem={({ item: stop }) => (
              <Pressable style={styles.listItem} onPress={() => handleSelectStop(stop)}>
                <Text style={styles.listTitle}>
                  {stop.order}. {stop.stopName}
                </Text>
                {/* 왕복 노선은 같은 이름의 정류장이 두 번 나오므로, 번호와 방향을 같이 보여줍니다. */}
                <Text style={styles.listSubtitle}>{describeStop(stop)}</Text>
              </Pressable>
            )}
          />
        </>
      ) : null}

      <Text style={styles.footer}>버스 데이터: {busApi.name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.md,
    paddingTop: spacing.lg * 2,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    marginVertical: spacing.md,
  },
  stepLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.button,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md - 4,
    fontSize: 16,
    marginTop: spacing.sm,
  },
  searchButton: {
    width: 80,
  },
  error: {
    color: colors.danger,
    marginTop: spacing.sm,
  },
  listItem: {
    backgroundColor: colors.card,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  listTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  listSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
});
