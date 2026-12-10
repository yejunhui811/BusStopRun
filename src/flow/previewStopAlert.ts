/**
 * 👀 알림 미리보기 (정류장에 가지 않고 "지금 300m 앞이라면?" 확인하기)
 *
 * 등록한 정류장의 **실제 버스 도착 정보**를 가져와서,
 * 지금 그 정류장 300m 앞에 있다면 어떤 알림이 오는지 보여줍니다.
 *
 * - 서울시 버스 API 키가 제대로 동작하는지 확인할 때 (이슈 #4)
 * - 알림 문구를 다듬을 때
 *
 * 도전은 시작하지 않고, 쿨타임도 기록하지 않습니다. (실제 흐름에 영향 없음)
 */

import { ALERT_RADIUS_METERS } from '../config';
import { buildAlertMessage, planCatch, type AlertMessage } from '../core/catchPlanner';
import { busApi } from '../services/busApi';
import { showNotification } from '../services/notifications';
import type { FavoriteStop } from '../types';

/**
 * @returns 알림 제목과 내용 (알림이 꺼져 있어도 화면에 보여줄 수 있도록 돌려줌)
 * @throws 버스 정보를 가져오지 못하면 오류 (키 오류, 인터넷 문제 등)
 */
export async function previewStopAlert(favorite: FavoriteStop): Promise<AlertMessage> {
  const arrivals = await busApi.getArrivals(favorite.route.routeId, favorite.stop);
  const plan = planCatch(ALERT_RADIUS_METERS, arrivals);
  const message = buildAlertMessage(plan, favorite.route.routeName, favorite.stop.stopName);

  await showNotification(message.title, message.body);
  return message;
}
