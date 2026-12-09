/**
 * 💾 휴대폰 안에 데이터 저장하기
 *
 * 앱을 껐다 켜도 남아 있어야 하는 데이터를 저장합니다.
 *   - 자주 타는 정류장 목록
 *   - 진행 중인 도전
 *   - 포인트 내역
 *   - 정류장별 마지막 알림 시각 (알림이 너무 자주 울리지 않도록)
 *
 * 내부적으로 AsyncStorage(휴대폰 안의 간단한 저장소)에 JSON 글자로 저장합니다.
 * 나중에 서버(회원 계정)로 옮기게 되면 이 파일만 바꾸면 됩니다.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Challenge, FavoriteStop, PointRecord } from '../types';

/** 저장소 안에서 쓰는 이름(키) 모음. 키 이름을 바꾸면 기존 데이터를 못 읽으니 주의! */
const STORAGE_KEYS = {
  favorites: 'busstoprun/favorites',
  activeChallenge: 'busstoprun/activeChallenge',
  pointRecords: 'busstoprun/pointRecords',
  lastAlertTimes: 'busstoprun/lastAlertTimes',
} as const;

// ─────────────────────────────────────────────
// 공통 도우미
// ─────────────────────────────────────────────

/** 저장된 JSON 을 읽어옵니다. 없거나 깨져 있으면 fallback 을 돌려줍니다. */
async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const text = await AsyncStorage.getItem(key);
    return text === null ? fallback : (JSON.parse(text) as T);
  } catch (error) {
    console.warn(`[storage] ${key} 읽기 실패`, error);
    return fallback;
  }
}

/** 값을 JSON 글자로 바꿔서 저장합니다. */
async function writeJson(key: string, value: unknown): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

// ─────────────────────────────────────────────
// 자주 타는 정류장
// ─────────────────────────────────────────────

export function loadFavorites(): Promise<FavoriteStop[]> {
  return readJson<FavoriteStop[]>(STORAGE_KEYS.favorites, []);
}

export async function findFavorite(favoriteId: string): Promise<FavoriteStop | null> {
  const favorites = await loadFavorites();
  return favorites.find((favorite) => favorite.id === favoriteId) ?? null;
}

/** 정류장을 추가합니다. 같은 정류장+노선이 이미 있으면 새 정보로 바꿉니다. */
export async function addFavorite(newFavorite: FavoriteStop): Promise<FavoriteStop[]> {
  const favorites = await loadFavorites();
  const others = favorites.filter((favorite) => favorite.id !== newFavorite.id);
  const updated = [...others, newFavorite];
  await writeJson(STORAGE_KEYS.favorites, updated);
  return updated;
}

export async function removeFavorite(favoriteId: string): Promise<FavoriteStop[]> {
  const favorites = await loadFavorites();
  const updated = favorites.filter((favorite) => favorite.id !== favoriteId);
  await writeJson(STORAGE_KEYS.favorites, updated);
  return updated;
}

// ─────────────────────────────────────────────
// 진행 중인 도전 (한 번에 하나)
// ─────────────────────────────────────────────

export function loadActiveChallenge(): Promise<Challenge | null> {
  return readJson<Challenge | null>(STORAGE_KEYS.activeChallenge, null);
}

export function saveActiveChallenge(challenge: Challenge): Promise<void> {
  return writeJson(STORAGE_KEYS.activeChallenge, challenge);
}

export function clearActiveChallenge(): Promise<void> {
  return AsyncStorage.removeItem(STORAGE_KEYS.activeChallenge);
}

// ─────────────────────────────────────────────
// 포인트
// ─────────────────────────────────────────────

/** 포인트 내역 (최근 것이 앞에 옵니다) */
export function loadPointRecords(): Promise<PointRecord[]> {
  return readJson<PointRecord[]>(STORAGE_KEYS.pointRecords, []);
}

export async function addPointRecord(record: PointRecord): Promise<void> {
  const records = await loadPointRecords();
  await writeJson(STORAGE_KEYS.pointRecords, [record, ...records]);
}

/** 지금까지 모은 포인트 합계 (데모 포인트는 제외) */
export async function loadTotalPoints(): Promise<number> {
  const records = await loadPointRecords();
  return records
    .filter((record) => !record.isDemo)
    .reduce((total, record) => total + record.total, 0);
}

// ─────────────────────────────────────────────
// 마지막 알림 시각 (알림 쿨타임용)
// ─────────────────────────────────────────────

type LastAlertTimes = Record<string, number>;

/** 이 정류장에서 마지막으로 알림을 보낸 시각(밀리초). 보낸 적 없으면 null */
export async function loadLastAlertTime(favoriteId: string): Promise<number | null> {
  const times = await readJson<LastAlertTimes>(STORAGE_KEYS.lastAlertTimes, {});
  return times[favoriteId] ?? null;
}

export async function saveLastAlertTime(favoriteId: string, time: number): Promise<void> {
  const times = await readJson<LastAlertTimes>(STORAGE_KEYS.lastAlertTimes, {});
  await writeJson(STORAGE_KEYS.lastAlertTimes, { ...times, [favoriteId]: time });
}

// ─────────────────────────────────────────────
// 개발용
// ─────────────────────────────────────────────

/** ⚠️ 이 앱이 저장한 모든 데이터를 지웁니다. (개발·테스트용) */
export async function clearAllData(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
}
