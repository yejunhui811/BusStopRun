# 로드맵

> 모든 기능은 **"① 알림 → ② 달리기 → ③ 탑승 → ④ 포인트"** 흐름을 더 쉽고 재밌게 만드는지를 기준으로 판단합니다.

---

## ✅ v0.1: MVP (현재)

- [x] 자주 타는 정류장 + 노선 등록
- [x] 정류장 300m 진입 감지 (지오펜스)
- [x] 버스 도착 시간 → 필요 속도 계산 → 알림
- [x] 이번 버스가 힘들면 다음 버스 추천
- [x] 탑승 자동 인증 (다음 정류장을 차량 속도로 통과)
- [x] 포인트 (탑승 +10, 달리기 보너스 +20)
- [x] 데모 모드 (밖에 나가지 않고 전체 흐름 체험)
- [x] Mock 데이터 (API 키 없이 개발)

## 🔜 v0.2: 실제 사용 다듬기

> 각 항목은 GitHub 이슈로 등록되어 있어요. 맡고 싶은 이슈에 댓글을 남겨 주세요.

- [ ] 실제 휴대폰에서 처음 실행해 보기 → [#1](https://github.com/yejunhui811/BusStopRun/issues/1) (방법: [PHONE_TEST.md](PHONE_TEST.md))
- [x] Expo Go 에서도 실제 정류장 테스트를 할 수 있는 "앱 켜둔 상태로 테스트" 모드
- [x] 정류장 목록에 정류장 번호·진행 방향 표시, 알림 미리보기 버튼
- [ ] `package-lock.json` 추가 → [#2](https://github.com/yejunhui811/BusStopRun/issues/2)
- [x] 화면 코드 포함 전체 타입 검사 + 자동 테스트에 추가 → [#3](https://github.com/yejunhui811/BusStopRun/issues/3)
- [ ] 서울시 버스 API 실제 키로 응답 확인 → [#4](https://github.com/yejunhui811/BusStopRun/issues/4)
- [ ] 실제 기기 테스트 및 설정값 조정 (300m, 15km/h 등이 적절한지) → [#5](https://github.com/yejunhui811/BusStopRun/issues/5)
- [ ] 알림 받을 시간대 설정 (예: 출근 07~09시만) → [#6](https://github.com/yejunhui811/BusStopRun/issues/6)
- [ ] 알림 받을 방향 설정 (집에 돌아올 때 집 앞 정류장 알림 방지) → [#7](https://github.com/yejunhui811/BusStopRun/issues/7)
- [ ] 포인트 내역 전체 보기 화면 → [#8](https://github.com/yejunhui811/BusStopRun/issues/8)
- [ ] 화면이 늘어나면 `expo-router` 도입
- [ ] 노선이 겹칠 때 탑승 판정 정확도 개선 → [#9](https://github.com/yejunhui811/BusStopRun/issues/9)
  - 아이디어: 버스 위치 API(실시간 차량 위치)와 내 위치를 비교해서 "내가 그 버스와 같이 움직이는지" 확인
- [ ] 안드로이드 배포 빌드에서 서울시 API(http) 허용 → [#10](https://github.com/yejunhui811/BusStopRun/issues/10)

---

## 🚀 확장 1: 혼잡도 기반 버스 추천 ([#11](https://github.com/yejunhui811/BusStopRun/issues/11))

**목표**: 지금 오는 버스가 붐비면, 비슷한 노선 중 덜 붐비는 버스를 추천

| 필요한 것 | 상태 |
| --- | --- |
| 버스 혼잡도 데이터 | ✅ 서울시 도착정보 API에 있음 (`BusArrival.congestion`으로 이미 변환 중) |
| 사용자의 최종 목적지 | ❌ 정류장 등록 시 "내릴 정류장"도 받도록 추가 필요 |
| "비슷한 노선" 찾기 | ❌ 같은 정류장을 지나는 노선 중 목적지 근처를 지나는 노선 찾기 (정류소별 경유노선 API) |

**구현 위치 제안**

- `src/core/routeRecommender.ts`: 후보 노선 중 추천 (순수 함수 + 테스트)
- `src/core/catchPlanner.ts`의 알림 문구에 추천 한 줄 추가
  - 예: "🚌 7016번은 혼잡해요. 1020번(여유)은 5분 후 도착"

---

## 👟 확장 2: 운동화·운동복 브랜드 리워드 ([#12](https://github.com/yejunhui811/BusStopRun/issues/12))

**목표**: 버스를 잡아 타고 인증하면 제휴 브랜드 리워드 적립

| 필요한 것 | 이유 |
| --- | --- |
| 회원 계정 + 서버 | 지금은 포인트가 휴대폰 안에만 있음. 리워드를 주려면 서버에 기록 필요 |
| 부정 사용 방지 | 위치 조작 앱으로 포인트를 쌓는 것을 막아야 함 (서버 검증, 하루 적립 한도 등) |
| 탑승 판정 정확도 | 다른 노선 버스를 타도 인정되는 문제 해결 ([#9](https://github.com/yejunhui811/BusStopRun/issues/9)) |
| 리워드 교환 화면 | 포인트 → 쿠폰/할인 |
| 제휴 브랜드별 미션 | 예: "이번 주 5번 달려서 탑승하면 ○○ 러닝화 10% 쿠폰" |

**구현 위치 제안**

- `src/services/storage.ts` → 서버 API 호출로 교체 (다른 코드는 그대로)
- `src/core/points.ts`에 브랜드 미션 보너스 항목 추가

---

## 🚇 확장 3: 지하철 지원 ([#13](https://github.com/yejunhui811/BusStopRun/issues/13))

**목표**: 지하철역 근처에서도 "지금 뛰면 탈 수 있어요" 알림

| 고려할 점 | 설명 |
| --- | --- |
| 도착 정보 | 서울시 지하철 실시간 도착정보 API 사용 |
| 역 입구 → 승강장 시간 | 역마다 개찰구·승강장까지 걸리는 시간이 달라서 추가 보정 필요 |
| 탑승 판정 | **지하에서는 GPS가 잘 안 잡힘** → 다음 역 근처 지상 위치, 또는 다른 인증 방식 고민 필요 |

**구현 위치 제안**

- `BusApi`와 비슷한 `TransitApi`로 일반화하거나 `SubwayApi`를 따로 만들기
- 탑승 판정은 `src/core/subwayBoardingDetector.ts`로 분리

---

## 💡 아이디어 보관함

- 친구와 "이번 주 달려서 잡은 버스 수" 경쟁
- 날씨가 나쁘면 알림 문구 변경 ("비 와요, 미끄러우니 조심!")
- 걸음 수·칼로리 표시
- 경기도·인천 버스 지원 (국토교통부 TAGO API)

새 아이디어는 [Issues](https://github.com/yejunhui811/BusStopRun/issues)에 `idea` 라벨로 올려 주세요.
