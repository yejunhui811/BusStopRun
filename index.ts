/**
 * 🚀 앱 시작 지점 (가장 먼저 실행되는 파일)
 *
 * 순서가 중요합니다!
 *   1. 백그라운드 작업 등록 (앱이 꺼져 있을 때 휴대폰이 이 파일부터 실행하므로 맨 위에 둡니다)
 *   2. 알림 표시 방식 설정
 *   3. 화면(App) 시작
 */

import './src/tasks';

import { registerRootComponent } from 'expo';

import App from './App';
import { configureNotificationDisplay } from './src/services/notifications';

configureNotificationDisplay();

registerRootComponent(App);
