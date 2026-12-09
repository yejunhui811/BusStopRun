/**
 * 🚌 앱에서 사용할 버스 API 고르기
 *
 * - .env 파일에 EXPO_PUBLIC_SEOUL_BUS_API_KEY 가 있으면 → 서울시 실제 API
 * - 없으면                                         → 가짜 데이터 (Mock)
 *
 * 다른 파일에서는 이렇게 쓰세요:
 *   import { busApi } from '../services/busApi';
 *   const arrivals = await busApi.getArrivals(routeId, stop);
 */

import { mockBusApi } from './mockBusApi';
import { createSeoulBusApi } from './seoulBusApi';
import type { BusApi } from './types';

// ⚠️ Expo 는 "process.env.EXPO_PUBLIC_이름" 을 정확히 이 모양으로 써야 값을 넣어줍니다.
//    (구조 분해 할당 등으로 바꾸면 값이 비어 있게 됩니다)
const seoulBusApiKey = process.env.EXPO_PUBLIC_SEOUL_BUS_API_KEY;

export const busApi: BusApi = seoulBusApiKey ? createSeoulBusApi(seoulBusApiKey) : mockBusApi;

export { mockBusApi };
export type { BusApi };
