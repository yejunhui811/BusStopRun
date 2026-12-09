/**
 * 🛰️ 백그라운드 작업 ②: 알림 후 위치가 바뀔 때마다
 *
 * 도전이 진행 중일 때만 켜져 있습니다. (services/location.ts 의 startBoardingTracking)
 * 새 위치가 들어오면 flow/handleLocationUpdate.ts 에 넘겨서 탑승 여부를 판정합니다.
 *
 * ⚠️ defineTask 는 앱이 시작될 때 "맨 바깥(전역)"에서 실행되어야 합니다. (tasks/index.ts 참고)
 */

import type * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import { handleLocationUpdate } from '../flow/handleLocationUpdate';
import { toLocationSample } from '../services/location';
import { TASK_NAMES } from './taskNames';

/** 위치 추적 작업에 함께 오는 데이터 */
type BoardingTrackingTaskData = {
  locations: Location.LocationObject[];
};

TaskManager.defineTask<BoardingTrackingTaskData>(
  TASK_NAMES.boardingTracking,
  async ({ data, error }) => {
    if (error) {
      console.warn('[boardingTrackingTask] 오류', error);
      return;
    }

    const samples = data.locations.map(toLocationSample);
    const events = await handleLocationUpdate(samples);

    if (events.includes('boarded')) {
      console.log('[boardingTrackingTask] 🎉 탑승 확인!');
    }
  },
);
