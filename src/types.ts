/**
 * 📦 앱 전체에서 함께 쓰는 데이터 모양(타입) 모음
 *
 * "정류장", "버스 도착 정보", "도전" 같은 핵심 데이터가 어떤 값을 가지는지
 * 이 파일 하나만 보면 알 수 있도록 정리했습니다.
 */

// ─────────────────────────────────────────────
// 위치
// ─────────────────────────────────────────────

/** 지도 위의 한 점 (위도, 경도) */
export type Coordinate = {
  latitude: number;
  longitude: number;
};

/** 휴대폰 GPS 로 받은 위치 한 개 */
export type LocationSample = {
  coordinate: Coordinate;
  /** 측정 시각 (밀리초, Date.now() 와 같은 단위) */
  timestamp: number;
  /** GPS 가 알려준 속도(km/h). 휴대폰이 속도를 모르면 null */
  speedKmh: number | null;
};

// ─────────────────────────────────────────────
// 정류장 / 노선
// ─────────────────────────────────────────────

/** 버스 노선 (예: 7016번) */
export type BusRoute = {
  /** 버스 API 에서 쓰는 노선 ID (예: "100100118") */
  routeId: string;
  /** 사람이 보는 노선 번호 (예: "7016") */
  routeName: string;
  /** 기점 → 종점 설명 (예: "상명대 → 은평차고지") */
  description: string;
};

/** 노선 위의 정류장 하나 */
export type RouteStop = {
  /** 버스 API 에서 쓰는 정류장 ID */
  stopId: string;
  /** 정류장 이름 (예: "광화문") */
  stopName: string;
  /** 이 노선에서 몇 번째 정류장인지 (1부터 시작) */
  order: number;
  location: Coordinate;
  /**
   * 정류장 번호 (정류장 표지판에 적힌 5자리 숫자, 예: "01234").
   * 같은 이름의 정류장이 길 양쪽에 있을 때 구분하는 데 씁니다. 모르면 비워 둡니다.
   */
  arsId?: string;
  /**
   * 이 정류장에서 버스가 향하는 방향 (예: "은평차고지 방향").
   * 왕복 노선은 같은 정류장 이름이 두 번 나오므로, 방향을 보고 골라야 합니다. 모르면 비워 둡니다.
   */
  directionName?: string;
};

/**
 * ⭐ 사용자가 등록한 "자주 타는 정류장 + 노선"
 *
 * 앱은 이 목록에 있는 정류장에 300m 안으로 다가가면 알림을 보냅니다.
 */
export type FavoriteStop = {
  /** 앱 안에서 쓰는 고유 ID (노선ID + 정류장ID 조합) */
  id: string;
  route: BusRoute;
  stop: RouteStop;
  /**
   * 이 정류장 "다음" 정류장들.
   * 탑승 판정에 사용합니다. (다음 정류장을 차량 속도로 지나가면 = 버스를 탄 것)
   */
  nextStops: RouteStop[];
};

// ─────────────────────────────────────────────
// 버스 도착 정보
// ─────────────────────────────────────────────

/** 버스 혼잡도 (향후 "덜 붐비는 버스 추천" 기능에 사용 예정) */
export type Congestion = 'relaxed' | 'normal' | 'crowded' | 'unknown';

/** 곧 도착하는 버스 한 대의 정보 */
export type BusArrival = {
  routeName: string;
  /** 정류장 도착까지 남은 시간(초) */
  secondsUntilArrival: number;
  /** 버스 API 가 주는 안내 문구 (예: "3분12초후[2번째 전]") */
  message: string;
  congestion: Congestion;
};

// ─────────────────────────────────────────────
// "탈 수 있을까?" 계산 결과
// ─────────────────────────────────────────────

/**
 * 버스를 잡기 위해 필요한 움직임의 종류
 * - walk       : 걸어가도 충분
 * - jog        : 가볍게 뛰면 됨
 * - run        : 달려야 함
 * - impossible : 안전하게 달려서는 못 탐
 */
export type MoveKind = 'walk' | 'jog' | 'run' | 'impossible';

/** "이 버스를 잡으려면 이렇게 움직이세요" 라는 계획 */
export type CatchPlan = {
  kind: MoveKind;
  /** 필요한 속도(km/h). 알림에는 올림한 정수로 보여줍니다. */
  requiredSpeedKmh: number;
  /** 목표로 하는 버스 */
  targetBus: BusArrival;
  /** true 면 "이번 버스"는 힘들어서 "다음 버스"를 목표로 잡은 것 */
  isNextBus: boolean;
  /** 정류장까지 실제로 가야 하는 거리(m, 우회 보정 포함) */
  walkingDistanceMeters: number;
};

// ─────────────────────────────────────────────
// 도전 (알림 → 달리기 → 탑승 → 포인트)
// ─────────────────────────────────────────────

/**
 * 도전의 진행 상태
 * - approaching   : 알림을 받고 정류장으로 가는 중
 * - waitingAtStop : 정류장에 도착해서 버스를 기다리는 중
 * - boarded       : 버스 탑승 확인! (포인트 지급)
 * - expired       : 시간 안에 탑승이 확인되지 않음
 */
export type ChallengeStatus = 'approaching' | 'waitingAtStop' | 'boarded' | 'expired';

/**
 * 🏁 도전 한 번
 *
 * 알림이 울린 순간 하나 만들어지고, 탑승하거나 시간이 지나면 끝납니다.
 * 한 번에 하나의 도전만 진행합니다.
 */
export type Challenge = {
  /**
   * 도전 대상 정류장.
   * ID 가 아니라 정보 전체를 복사해 둡니다. (도전 중에 사용자가 정류장을 지워도 문제없도록)
   */
  favorite: FavoriteStop;
  /** 데모 모드로 만든 가짜 도전인지 (데모 포인트는 합계에 포함하지 않습니다) */
  isDemo: boolean;
  status: ChallengeStatus;
  /** 알림이 울린 시각(밀리초) */
  startedAt: number;
  /** 알림 순간 정류장까지의 직선거리(m) */
  startDistanceMeters: number;
  plan: CatchPlan;
  /** 정류장에 도착한 시각(밀리초). 아직이면 null */
  arrivedAtStopAt: number | null;
  /** 정류장까지 온 평균 속도(km/h). 아직 도착 전이면 null */
  approachSpeedKmh: number | null;
  /** 마지막으로 받은 위치 (속도 계산용) */
  lastSample: LocationSample | null;
};

// ─────────────────────────────────────────────
// 포인트
// ─────────────────────────────────────────────

/** 포인트 내역 한 줄 (예: "탑승 +10", "달리기 보너스 +20") */
export type PointItem = {
  label: string;
  points: number;
};

/** 도전 한 번으로 받은 포인트 기록 */
export type PointRecord = {
  id: string;
  /** 지급 시각(밀리초) */
  earnedAt: number;
  routeName: string;
  stopName: string;
  items: PointItem[];
  total: number;
  /** 데모 모드에서 받은 포인트인지 (합계에 포함하지 않음) */
  isDemo: boolean;
};
