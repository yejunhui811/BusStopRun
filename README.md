# 🏃🚌 BusStopRun

> 정류장 300m 앞, 휴대폰이 울립니다.
> **"🏃 7016번, 지금 뛰면 탑니다! 3분 2초 후 도착 · 시속 8km로 달리면 탈 수 있어요!"**

BusStopRun은 버스 정류장 근처에서 **"지금 달리면 다음 버스를 탈 수 있는지"** 알려주고,
실제로 버스를 타면 **포인트**를 주는 앱입니다.

- 🎯 **목적**: 일상 속 짧은 운동 + 작은 목표 + 대중교통 이용 늘리기
- 📱 **기술**: React Native ([Expo](https://expo.dev)) + TypeScript
- 🚦 **상태**: MVP(첫 버전) 개발 중

[![테스트](https://github.com/yejunhui811/BusStopRun/actions/workflows/test.yml/badge.svg)](https://github.com/yejunhui811/BusStopRun/actions/workflows/test.yml)

---

## 📍 현재 상태 (2026-12-11 기준)

| 항목 | 상태 |
| --- | --- |
| 계산 로직 (속도 계산, 탑승 판정, 포인트) | ✅ 테스트 47개 통과 |
| 알림 → 달리기 → 탑승 → 포인트 흐름 | ✅ 휴대폰 기능을 가짜로 바꿔 끼운 상태에서 동작 확인 |
| 설치 (`npm install`) | ✅ Expo SDK 58 권장 버전과 일치 |
| `package-lock.json` | ⬜ 아직 없음 → [#2](https://github.com/yejunhui811/BusStopRun/issues/2) |
| 화면 코드 포함 전체 타입 검사 | ✅ 통과 (자동 테스트에서도 실행) |
| 안드로이드·iOS 앱 번들 빌드 | ✅ 성공 (`npx expo export`) |
| 서울시 버스 API 연결 | 🔶 서버 응답 확인(http). 실제 키로 응답 확인은 아직 → [#4](https://github.com/yejunhui811/BusStopRun/issues/4) |
| 실제 휴대폰에서 실행 | ⬜ 아직 안 해봄 → [#1](https://github.com/yejunhui811/BusStopRun/issues/1), 방법: [docs/PHONE_TEST.md](docs/PHONE_TEST.md) |

- 📅 **지금까지 한 일**: [docs/DEVLOG.md](docs/DEVLOG.md) (날짜별 개발 일지)
- 🤔 **왜 이렇게 만들었나**: [docs/DECISIONS.md](docs/DECISIONS.md) (결정 기록)
- ✅ **다음에 할 일**: [이슈 목록](https://github.com/yejunhui811/BusStopRun/issues) (`v0.2` 라벨부터, 처음이라면 `good first issue`)

---

## 이렇게 동작해요

```mermaid
flowchart LR
    A["① 알림<br/>정류장 300m 앞<br/>'시속 8km면 탑니다!'"] --> B["② 달리기<br/>탈 수 있겠다 싶으면<br/>정류장으로 GO"]
    B --> C["③ 탑승<br/>버스를 타면<br/>자동으로 인증"]
    C --> D["④ 포인트<br/>탑승 +10P<br/>달리기 보너스 +20P"]
```

| 단계 | 사용자가 하는 일 | 앱이 하는 일 |
| --- | --- | --- |
| ① 알림 | 평소처럼 걷기 | 등록한 정류장 300m 안에 들어오면 버스 도착 시간을 확인하고, 필요한 속도를 계산해서 알림 |
| ② 달리기 | 탈 수 있겠다 싶으면 달리기 | 정류장 도착 여부와 평균 속도를 기록 |
| ③ 탑승 | 버스 타기 | 버스 노선의 **다음 정류장**을 **차량 속도**로 지나가면 "탑승"으로 자동 인증 |
| ④ 포인트 | 기다리기만 하면 끝 | 탑승 +10P, 정류장까지 달려왔다면 보너스 +20P |

자세한 흐름은 [docs/FLOW.md](docs/FLOW.md)에 그림으로 정리되어 있습니다.

---

## 5분 만에 실행해 보기

### 준비물

- [Node.js](https://nodejs.org) 20 이상
- 휴대폰에 **Expo Go** 앱 (앱스토어 / 플레이스토어)

### 실행

```bash
git clone https://github.com/yejunhui811/BusStopRun.git
cd BusStopRun
npm install
npx expo install --fix   # Expo 버전에 맞게 패키지 버전 맞추기 (처음 한 번)
npx expo start
```

터미널에 나오는 QR 코드를 휴대폰 카메라(또는 Expo Go)로 찍으면 앱이 열립니다.

### 데모로 전체 흐름 보기

API 키가 없어도 **가짜 데이터(Mock)**로 동작합니다.
홈 화면 아래 **🎬 데모 실행** 버튼을 누르면, 밖에 나가지 않고 10초 만에
"알림 → 달리기 → 탑승 → 포인트"를 체험할 수 있습니다.

### 실제 버스 데이터 쓰기

1. [docs/BUS_API.md](docs/BUS_API.md)를 보고 공공데이터포털에서 키 발급
2. `.env.example`을 복사해서 `.env` 파일을 만들고 키 입력
   ```bash
   cp .env.example .env
   ```
3. 앱 다시 실행 → 화면 맨 아래가 "버스 데이터: 서울시 버스 API"로 바뀌면 성공

### 실제 정류장에서 테스트하기

👉 단계별 안내: **[docs/PHONE_TEST.md](docs/PHONE_TEST.md)**

- **Expo Go**: 앱을 꺼두면 정류장 알림이 오지 않습니다. (Expo Go 는 백그라운드 위치를 지원하지 않음)
  대신 홈 화면의 **🧪 앱 켜둔 상태로 테스트**를 켜고 화면을 켜둔 채 정류장에 가면 전체 흐름을 확인할 수 있어요.
- **알림 미리보기**: 정류장에 가지 않고도, 등록한 정류장의 실제 버스 정보로 어떤 알림이 오는지 볼 수 있어요.
- **앱을 꺼둔 상태의 알림**은 개발 빌드로 확인해 주세요.

```bash
npx expo run:android   # 안드로이드 폰을 USB로 연결한 상태에서
npx expo run:ios       # 맥 + Xcode 필요
```

---

## 폴더 구조

```text
BusStopRun/
├── index.ts                  # 🚀 앱 시작 지점 (백그라운드 작업 등록)
├── App.tsx                   # 📱 화면 전환 (홈 ↔ 정류장 추가)
├── app.json                  # Expo 설정 (앱 이름, 권한 문구 등)
├── .env.example              # API 키 예시 (복사해서 .env 로 사용)
│
├── src/
│   ├── config.ts             # ⚙️ 모든 숫자 설정 (300m, 포인트 등) ← 기획 변경은 여기서!
│   ├── types.ts              # 📦 데이터 모양 정의 (정류장, 도전, 포인트 ...)
│   ├── theme.ts              # 🎨 색상·간격
│   │
│   ├── core/                 # 🧮 순수 계산 로직 (휴대폰 기능 X, 테스트 O)
│   │   ├── geo.ts            #    거리·속도 계산
│   │   ├── catchPlanner.ts   #    "몇 km/h로 가면 탈 수 있나?" + 알림 문구
│   │   ├── boardingDetector.ts #  "버스를 탔나?" 판정
│   │   ├── points.ts         #    포인트 계산
│   │   ├── favorites.ts      #    자주 타는 정류장 만들기
│   │   ├── stopArea.ts       #    "정류장 300m 안에 막 들어왔나?"
│   │   └── *.test.ts         #    각 파일의 테스트
│   │
│   ├── flow/                 # 🔗 핵심 흐름 (core + services 를 이어 붙임)
│   │   ├── handleStopApproach.ts   # ①② 정류장 접근 → 알림 → 도전 시작
│   │   ├── handleLocationUpdate.ts # ③④ 위치 변화 → 탑승 확인 → 포인트
│   │   ├── handleForegroundLocation.ts # 🧪 앱 켜둔 상태로 테스트 (Expo Go용)
│   │   └── previewStopAlert.ts     # 👀 알림 미리보기
│   │
│   ├── services/             # 📱 휴대폰·외부 기능 (GPS, 알림, 저장소, 버스 API)
│   │   ├── busApi/           #    버스 API (서울시 실제 / Mock 가짜)
│   │   ├── location.ts       #    위치 권한, 정류장 감시, 위치 추적
│   │   ├── notifications.ts  #    알림
│   │   └── storage.ts        #    휴대폰 안에 데이터 저장
│   │
│   ├── tasks/                # 🛰️ 백그라운드 작업 (앱이 꺼져 있어도 실행)
│   ├── screens/              # 🖼️ 화면 (홈, 정류장 추가)
│   ├── components/           # 🧩 화면 조각 (카드, 버튼, 단계 표시)
│   └── dev/                  # 🎬 데모 시나리오
│
└── docs/                     # 📚 문서
    ├── FLOW.md               #    서비스 흐름 (그림)
    ├── ARCHITECTURE.md       #    코드 구조와 규칙
    ├── BUS_API.md            #    버스 API 키 발급·사용법
    ├── ROADMAP.md            #    확장 계획
    ├── PHONE_TEST.md         #    📱 휴대폰에서 실행하기 (단계별)
    ├── DEVLOG.md             #    📅 날짜별 개발 일지
    └── DECISIONS.md          #    🤔 결정 기록 (왜 이렇게 만들었나)
```

**처음 합류했다면** 이 순서로 읽는 걸 추천합니다.

0. `docs/DEVLOG.md` 맨 위: 지금 어디까지 왔는지
1. `src/config.ts`: 앱의 규칙(숫자)
2. `src/types.ts`: 데이터 모양
3. `src/flow/handleStopApproach.ts` → `src/flow/handleLocationUpdate.ts`: 전체 흐름
4. `src/core/*`: 세부 계산

---

## 자주 바꾸는 설정

기획이 바뀌면 [`src/config.ts`](src/config.ts)의 숫자만 바꾸면 됩니다.

| 설정 | 기본값 | 설명 |
| --- | --- | --- |
| `ALERT_RADIUS_METERS` | 300 | 정류장 몇 m 앞에서 알림을 보낼지 |
| `WALKING_DETOUR_FACTOR` | 1.2 | 직선거리 → 실제 걷는 거리 보정 |
| `SAFETY_MARGIN_SECONDS` | 20 | 버스보다 몇 초 먼저 도착해야 하는지 |
| `RUN_MAX_SPEED_KMH` | 13 | 이보다 빨라야 하면 "이번 버스는 힘들어요" |
| `VEHICLE_MIN_SPEED_KMH` | 15 | 이 속도 이상이면 버스로 이동 중이라고 판단 |
| `BOARDING_POINTS` | 10 | 탑승 포인트 |
| `RUNNING_BONUS_POINTS` | 20 | 달리기 보너스 포인트 |

---

## 테스트

```bash
npm test          # 계산 로직 테스트 (src/core/*.test.ts)
npm run typecheck # 타입 검사
npm run check     # 둘 다
```

계산 로직(`src/core`)은 휴대폰 없이도 테스트할 수 있게 만들었습니다.
**로직을 바꾸면 테스트도 꼭 함께 고쳐 주세요.**

---

## 안전 원칙

이 앱은 사람을 **달리게** 만듭니다. 그래서 아래 원칙을 지킵니다.

- 시속 13km보다 빨리 달려야 하는 경우엔 **"무리해서 뛰지 마세요"**라고 안내하고, 다음 버스를 추천합니다.
- 알림 문구에 "서두르세요" 같은 압박 표현은 쓰지 않습니다.
- 앞으로 추가할 기능도 **신호 무시·무단횡단을 부추기지 않는지** 꼭 확인해 주세요.

---

## 지금 버전의 한계 (MVP)

솔직하게 적어 둡니다. 이 부분을 개선하는 기여를 환영합니다!

- **노선이 겹치면 구분 못 함**: 같은 길을 가는 다른 버스를 타도 탑승으로 인정될 수 있음
- **직선거리 기준**: 실제 길 거리 대신 직선거리 × 1.2로 계산
- **API 키가 앱 안에 들어감**: 정식 출시 전에는 서버를 거쳐 호출하도록 바꿔야 함
- **서울 버스만 지원**: 경기도 등 다른 지역은 [docs/ROADMAP.md](docs/ROADMAP.md) 참고
- **포인트는 휴대폰 안에만 저장**: 앱을 지우면 사라짐 (회원 기능 필요)

---

## 함께 만들기

참여 방법은 [CONTRIBUTING.md](CONTRIBUTING.md)에 있습니다.
코드는 **"효율보다 읽기 쉬운 코드"**를 원칙으로 합니다.

## 확장 계획

- 🚌 **혼잡도 기반 추천**: 지금 오는 버스가 붐비면, 비슷한 노선 중 덜 붐비는 버스 추천
- 👟 **브랜드 리워드**: 운동화·운동복 브랜드와 제휴해서 포인트를 리워드로 교환
- 🚇 **지하철 지원**

자세한 내용은 [docs/ROADMAP.md](docs/ROADMAP.md)를 참고하세요.
