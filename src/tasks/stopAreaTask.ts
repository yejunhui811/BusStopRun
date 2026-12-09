/**
 * 🛰️ 백그라운드 작업 ①: 정류장 300m 울타리에 들어왔을 때
 *
 * 앱이 꺼져 있어도, 등록한 정류장 300m 안에 들어오면 휴대폰이 이 코드를 실행합니다.
 * 실제 처리는 flow/handleStopApproach.ts 에 맡깁니다.
 *
 * ⚠️ defineTask 는 앱이 시작될 때 "맨 바깥(전역)"에서 실행되어야 합니다.
 *    그래서 이 파일은 index.ts 에서 가장 먼저 import 합니다. (tasks/index.ts 참고)
 */

import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import { handleStopApproach } from '../flow/handleStopApproach';
import { findFavorite } from '../services/storage';
import { TASK_NAMES } from './taskNames';

/** 울타리 이벤트가 오면 함께 오는 데이터 */
type StopAreaTaskData = {
  eventType: Location.GeofencingEventType;
  region: Location.LocationRegion;
};

TaskManager.defineTask<StopAreaTaskData>(TASK_NAMES.stopArea, async ({ data, error }) => {
  if (error) {
    console.warn('[stopAreaTask] 오류', error);
    return;
  }

  // 울타리에 "들어올 때"만 처리합니다. (나갈 때는 무시)
  if (data.eventType !== Location.GeofencingEventType.Enter) {
    return;
  }

  // 울타리를 만들 때 정류장 ID 를 identifier 로 붙여 두었습니다. (services/location.ts)
  const favoriteId = data.region.identifier;
  if (!favoriteId) {
    return;
  }

  const favorite = await findFavorite(favoriteId);
  if (favorite === null) {
    return; // 그 사이 사용자가 정류장을 삭제한 경우
  }

  const result = await handleStopApproach(favorite, 'real');
  console.log(`[stopAreaTask] ${favorite.stop.stopName}: ${result.reason}`);
});
