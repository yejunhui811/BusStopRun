# 버스 API 사용법

API 키가 없어도 앱은 **가짜 데이터(Mock)**로 동작합니다.
실제 버스 정보를 쓰고 싶을 때만 아래를 따라 해 주세요.

---

## 1. 키 발급 (무료)

1. [공공데이터포털(data.go.kr)](https://www.data.go.kr) 회원가입 / 로그인
2. 아래 **2개 서비스**를 검색해서 각각 **[활용신청]** 클릭
   | 서비스 이름 | 쓰는 곳 |
   | --- | --- |
   | 서울특별시_버스도착정보조회 서비스 | 버스 도착 예정 시간 |
   | 서울특별시_노선정보조회 서비스 | 노선 검색, 노선별 정류장 목록 |
3. 활용 목적에 "앱 개발" 등을 적고 신청 → 개발계정은 보통 바로 자동 승인됩니다.
4. **마이페이지 → 개발계정 → 일반 인증키 (Decoding)** 를 복사

> 같은 계정이면 서비스가 달라도 **인증키는 하나**입니다.
> 승인 직후에는 키가 동작하기까지 시간이 조금 걸릴 수 있습니다.

## 2. 키 넣기

```bash
cp .env.example .env
```

`.env` 파일을 열어서:

```text
EXPO_PUBLIC_SEOUL_BUS_API_KEY=여기에_Decoding_키_붙여넣기
```

앱을 다시 실행(`npx expo start`)하고 화면 맨 아래가 **"버스 데이터: 서울시 버스 API"** 로 바뀌면 성공입니다.

---

## 3. 사용하는 API

코드: `src/services/busApi/seoulBusApi.ts`

| 기능 | 주소 | 주요 입력 | 주요 응답 |
| --- | --- | --- | --- |
| 노선 검색 | `busRouteInfo/getBusRouteList` | `strSrch` (노선 번호) | `busRouteId`, `busRouteNm` |
| 노선별 정류장 | `busRouteInfo/getStaionByRoute` | `busRouteId` | `station`, `stationNm`, `seq`, `gpsX`, `gpsY`, `arsId`(정류장 번호), `direction`(진행 방향) |
| 도착 정보 | `arrive/getArrInfoByRoute` | `stId`, `busRouteId`, `ord` | `exps1/2` (도착까지 초), `arrmsg1/2`, 혼잡도 |

- 기본 주소: `http://ws.bus.go.kr/api/rest` (2026-12-11 확인: http 는 응답, https 는 응답 없음 → [D-012](DECISIONS.md#d-012))
- `getStaionByRoute`의 "Staion"은 오타처럼 보이지만 **실제 주소**입니다.
- 응답은 `resultType=json`으로 받습니다.
- 인증키가 없거나 틀리면 HTTP 401 과 함께 `{"error":"Unauthorized","message":"serviceKey 파라미터가 필요합니다.","status":401}` 모양으로 옵니다. 앱은 이 `message` 를 오류 창에 그대로 보여줍니다.
- 키가 제대로 동작하는지는 앱의 **알림 미리보기** 버튼으로 바로 확인할 수 있어요.

### 혼잡도 (향후 기능용)

도착 정보의 `rerdie_Div1`(재차 구분)이 `4`이면 `reride_Num1`이 혼잡도입니다.

| 값 | 뜻 | 앱 내부 값 |
| --- | --- | --- |
| 3 | 여유 | `relaxed` |
| 4 | 보통 | `normal` |
| 5 | 혼잡 | `crowded` |

이미 `BusArrival.congestion`으로 변환해 두었으므로, "덜 붐비는 버스 추천" 기능에서 바로 쓸 수 있습니다.

---

## 4. 알아둘 점 ⚠️

| 문제 | 설명 | 해결 방향 |
| --- | --- | --- |
| **하루 호출 한도** | 개발계정은 서비스당 하루 1,000회 | 개발 중에는 Mock 위주로 테스트. 운영 시 활용사례 등록 후 증량 신청 |
| **API 키가 앱 안에 들어감** | `EXPO_PUBLIC_` 값은 앱 파일 안에 그대로 들어가서 누구나 꺼내볼 수 있음 | 정식 출시 전에 **서버(프록시)를 거쳐 호출**하도록 변경 |
| **http 주소** | 서울시 API가 `http://` 주소라서, 휴대폰 보안 정책에 막힐 수 있음 | iOS는 `app.json`에 예외 등록함. 안드로이드 배포용 빌드는 `expo-build-properties`로 `usesCleartextTraffic` 설정 필요 (또는 서버 프록시) |
| **필드 이름 변경 가능성** | 서울시가 API를 바꿀 수 있음 | 공공데이터포털의 최신 "활용가이드" 문서와 `seoulBusApi.ts`의 필드 이름을 비교 |

---

## 5. 다른 지역 추가하기

경기도·인천 등은 다른 API를 씁니다. (예: 국토교통부 TAGO 버스도착정보, 경기도 버스도착정보)

1. `src/services/busApi/` 에 새 파일을 만들고 `BusApi` 인터페이스(`types.ts`)대로 구현
2. `src/services/busApi/index.ts`에서 선택하도록 연결

자세한 내용은 [ARCHITECTURE.md](ARCHITECTURE.md)의 예시를 참고하세요.
