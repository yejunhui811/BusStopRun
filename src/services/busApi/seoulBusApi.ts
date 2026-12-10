/**
 * 🏙️ 서울시 버스 API (실제 데이터)
 *
 * 공공데이터포털(data.go.kr)에서 아래 2개 서비스를 "활용신청" 해야 합니다.
 *   1. 서울특별시_노선정보조회 서비스  → 노선 검색, 노선별 정류장 목록
 *   2. 서울특별시_버스도착정보조회 서비스 → 도착 예정 시간
 * 키 발급 방법은 docs/BUS_API.md 를 참고하세요.
 *
 * ⚠️ 응답 필드 이름(exps1, arrmsg1 등)은 공공데이터포털의 "활용가이드" 문서를 기준으로 작성했습니다.
 *    서울시가 API 를 바꾸면 이 파일의 "응답 → 앱 데이터 변환" 부분만 고치면 됩니다.
 */

import type { BusArrival, BusRoute, Congestion, RouteStop } from '../../types';
import type { BusApi } from './types';

/** 서울시 API 기본 주소 */
const DEFAULT_BASE_URL = 'http://ws.bus.go.kr/api/rest';

/**
 * 서울시 API 응답의 항목 하나.
 * 모든 값이 글자(string)로 오기 때문에 숫자는 Number() 로 바꿔서 써야 합니다.
 */
type SeoulApiItem = Record<string, string | undefined>;

/**
 * 서울시 API 를 호출하고, 결과 목록(itemList)만 꺼내서 돌려줍니다.
 *
 * 서울시 API 응답 모양 (resultType=json 기준):
 * {
 *   msgHeader: { headerCd: "0", headerMsg: "정상적으로 처리되었습니다." },
 *   msgBody:   { itemList: [ {...}, {...} ] }
 * }
 *
 * 인증키가 없거나 틀리면 위 모양이 아니라 HTTP 401 과 함께 이런 모양으로 옵니다. (2026-12-11 확인)
 * { "error": "Unauthorized", "message": "serviceKey 파라미터가 필요합니다.", "status": 401 }
 */
async function requestItems(
  baseUrl: string,
  serviceKey: string,
  path: string,
  params: Record<string, string>,
): Promise<SeoulApiItem[]> {
  const query = new URLSearchParams({ ...params, resultType: 'json' }).toString();
  // 인증키는 특수문자(+, / 등)가 있어서 따로 인코딩합니다. ("Decoding" 키를 넣어 주세요)
  const url = `${baseUrl}/${path}?serviceKey=${encodeURIComponent(serviceKey)}&${query}`;

  const response = await fetch(url);
  if (!response.ok) {
    // 서버가 알려준 이유(예: "serviceKey 파라미터가 필요합니다.")를 같이 보여줘야 원인을 찾기 쉽습니다.
    const reason = await readErrorReason(response);
    throw new Error(`서울시 버스 API 요청 실패 (HTTP ${response.status}): ${reason}`);
  }

  const json = await response.json();
  const headerCode: string | undefined = json?.msgHeader?.headerCd;

  // headerCd "0" = 정상, "4" = 결과 없음. 그 외는 오류(키 오류, 호출 한도 초과 등)
  if (headerCode === '4') {
    return [];
  }
  if (headerCode !== '0') {
    const errorMessage = json?.msgHeader?.headerMsg ?? '알 수 없는 오류';
    throw new Error(`서울시 버스 API 오류 (${headerCode}): ${errorMessage}`);
  }

  const itemList = json?.msgBody?.itemList;
  if (!itemList) {
    return [];
  }
  // 결과가 1개일 때 배열이 아닌 객체로 오는 경우를 대비합니다.
  return Array.isArray(itemList) ? itemList : [itemList];
}

/**
 * 실패한 응답에서 "왜 실패했는지" 글자를 꺼냅니다.
 * 응답이 JSON 이 아니거나 이유가 없으면 '이유를 알 수 없음' 을 돌려줍니다.
 */
async function readErrorReason(response: Response): Promise<string> {
  try {
    const json = await response.json();
    return json?.message ?? json?.msgHeader?.headerMsg ?? '이유를 알 수 없음';
  } catch {
    return '이유를 알 수 없음';
  }
}

/**
 * 혼잡도 변환
 * 재차구분(rerdie_Div) 이 "4" 일 때 재차인원(reride_Num) 은 혼잡도 단계입니다.
 *   3 = 여유, 4 = 보통, 5 = 혼잡
 */
function toCongestion(divisionCode?: string, value?: string): Congestion {
  if (divisionCode !== '4') return 'unknown';
  if (value === '3') return 'relaxed';
  if (value === '4') return 'normal';
  if (value === '5') return 'crowded';
  return 'unknown';
}

/**
 * 서울시 버스 API 를 만듭니다.
 *
 * @param serviceKey 공공데이터포털 인증키 (일반 인증키 - Decoding)
 * @param baseUrl 테스트 서버 등을 쓰고 싶을 때만 바꿉니다.
 */
export function createSeoulBusApi(serviceKey: string, baseUrl = DEFAULT_BASE_URL): BusApi {
  return {
    name: '서울시 버스 API',

    /** 노선 번호로 검색 (busRouteInfo/getBusRouteList) */
    async searchRoutes(routeNumber) {
      const items = await requestItems(baseUrl, serviceKey, 'busRouteInfo/getBusRouteList', {
        strSrch: routeNumber.trim(),
      });

      return items.map((item): BusRoute => ({
        routeId: item.busRouteId ?? '',
        routeName: item.busRouteNm ?? '',
        description: `${item.stStationNm ?? '?'} → ${item.edStationNm ?? '?'}`,
      }));
    },

    /**
     * 노선별 정류장 목록 (busRouteInfo/getStaionByRoute)
     * 참고: "Staion" 은 오타처럼 보이지만 서울시 API 의 실제 주소입니다.
     */
    async getRouteStops(routeId) {
      const items = await requestItems(baseUrl, serviceKey, 'busRouteInfo/getStaionByRoute', {
        busRouteId: routeId,
      });

      return items.map((item): RouteStop => ({
        stopId: item.station ?? '',
        stopName: item.stationNm ?? '',
        order: Number(item.seq),
        // gpsY = 위도, gpsX = 경도
        location: { latitude: Number(item.gpsY), longitude: Number(item.gpsX) },
        // arsId = 정류장 표지판의 5자리 번호, direction = 진행 방향(다음에 향하는 곳)
        arsId: item.arsId,
        directionName: item.direction ? `${item.direction} 방향` : undefined,
      }));
    },

    /**
     * 정류장 도착 예정 정보 (arrive/getArrInfoByRoute)
     * exps1/exps2 = 첫 번째/두 번째 버스 도착 예정 시간(초)
     */
    async getArrivals(routeId, stop) {
      const items = await requestItems(baseUrl, serviceKey, 'arrive/getArrInfoByRoute', {
        stId: stop.stopId,
        busRouteId: routeId,
        ord: String(stop.order),
      });

      const item = items[0];
      if (!item) {
        return [];
      }

      const candidates: BusArrival[] = [
        {
          routeName: item.rtNm ?? '',
          secondsUntilArrival: Number(item.exps1),
          message: item.arrmsg1 ?? '',
          congestion: toCongestion(item.rerdie_Div1, item.reride_Num1),
        },
        {
          routeName: item.rtNm ?? '',
          secondsUntilArrival: Number(item.exps2),
          message: item.arrmsg2 ?? '',
          congestion: toCongestion(item.rerdie_Div2, item.reride_Num2),
        },
      ];

      // "운행종료", "출발대기" 처럼 도착 시간이 없는(0 또는 숫자가 아닌) 버스는 뺍니다.
      return candidates.filter(
        (bus) => Number.isFinite(bus.secondsUntilArrival) && bus.secondsUntilArrival > 0,
      );
    },
  };
}
