/**
 * 🔔 휴대폰 알림 보내기
 *
 * "🏃 7016번, 지금 뛰면 탑니다!" 같은 알림을 휴대폰에 띄웁니다.
 * 서버 없이 휴대폰 안에서 바로 보내는 "로컬 알림"만 사용합니다.
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * 안드로이드 알림 채널 ID.
 * 안드로이드는 알림을 "채널"별로 관리하고, 사용자가 채널마다 소리/진동을 켜고 끌 수 있습니다.
 */
const BUS_ALERT_CHANNEL_ID = 'bus-alert';

/**
 * 앱이 켜져 있을 때(화면을 보고 있을 때)도 알림을 보여주도록 설정합니다.
 * 앱 시작 시 한 번 호출합니다. (index.ts)
 */
export function configureNotificationDisplay(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true, // 화면 위에 배너로 표시
      shouldShowList: true, // 알림 센터 목록에 표시
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** 안드로이드 알림 채널을 만듭니다. (iOS 는 아무 일도 하지 않음) */
export async function setupNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync(BUS_ALERT_CHANNEL_ID, {
    name: '버스 알림',
    description: '정류장 근처에서 "지금 뛰면 탈 수 있어요" 를 알려줍니다.',
    importance: Notifications.AndroidImportance.HIGH, // 화면 위에 바로 뜨도록
    vibrationPattern: [0, 250, 250, 250],
  });
}

/** 알림 권한을 요청합니다. 허용되면 true */
export async function requestNotificationPermission(): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/** 알림 권한이 이미 허용되어 있는지 확인합니다. */
export async function hasNotificationPermission(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

/**
 * 지금 바로 알림을 띄웁니다.
 *
 * 알림이 실패해도(권한 거절, 지원하지 않는 환경 등) 오류를 던지지 않고 false 를 돌려줍니다.
 * → 알림 하나 때문에 "도전 시작"이나 "포인트 지급" 같은 중요한 흐름이 멈추지 않게 하기 위해서입니다.
 *
 * @returns 알림을 보냈으면 true, 실패했으면 false
 *
 * @example
 * await showNotification('🏃 7016번, 지금 뛰면 탑니다!', '3분 후 도착 · 시속 8km로 달리면 탈 수 있어요!');
 */
export async function showNotification(title: string, body: string): Promise<boolean> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      // 안드로이드는 위에서 만든 채널로 보내고, iOS 는 즉시(null) 보냅니다.
      trigger: Platform.OS === 'android' ? { channelId: BUS_ALERT_CHANNEL_ID } : null,
    });
    return true;
  } catch (error) {
    console.warn('[notifications] 알림을 보내지 못했어요', title, error);
    return false;
  }
}
