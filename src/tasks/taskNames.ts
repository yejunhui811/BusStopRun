/**
 * 📛 백그라운드 작업 이름
 *
 * 앱이 꺼져 있거나 화면이 꺼져 있어도 휴대폰이 대신 실행해 주는 작업(백그라운드 작업)의 이름입니다.
 * 작업을 "등록하는 곳(tasks/*.ts)"과 "시작하는 곳(services/location.ts)"이
 * 같은 이름을 써야 하므로 여기 한 곳에 모아둡니다.
 */
export const TASK_NAMES = {
  /** 정류장 300m 안에 들어왔는지 감시 (지오펜스) */
  stopArea: 'busstoprun-stop-area',
  /** 알림 후 버스 탑승 여부를 확인하기 위한 위치 추적 */
  boardingTracking: 'busstoprun-boarding-tracking',
} as const;
