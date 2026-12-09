/**
 * 📱 앱의 가장 바깥 화면
 *
 * 화면이 2개뿐이라 별도 내비게이션 라이브러리 없이 "지금 어떤 화면인지" 상태 하나로 전환합니다.
 * 화면이 많아지면 expo-router 도입을 검토해 주세요. (docs/ROADMAP.md)
 */

import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { AddStopScreen } from './src/screens/AddStopScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { setupNotificationChannel } from './src/services/notifications';

/** 앱에 있는 화면 이름 */
type ScreenName = 'home' | 'addStop';

export default function App() {
  const [screen, setScreen] = useState<ScreenName>('home');

  // 앱이 처음 켜질 때 한 번: 안드로이드 알림 채널 만들기
  useEffect(() => {
    setupNotificationChannel();
  }, []);

  return (
    <>
      <StatusBar style="dark" />
      {screen === 'home' ? (
        <HomeScreen onPressAddStop={() => setScreen('addStop')} />
      ) : (
        <AddStopScreen onClose={() => setScreen('home')} />
      )}
    </>
  );
}
