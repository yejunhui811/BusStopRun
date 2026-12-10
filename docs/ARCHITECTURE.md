# 코드 구조

## 한눈에 보기

```mermaid
flowchart TB
    subgraph 화면["🖼️ 화면 (screens, components)"]
        Home[HomeScreen]
        Add[AddStopScreen]
    end

    subgraph 백그라운드["🛰️ 백그라운드 작업 (tasks)"]
        StopTask[stopAreaTask<br/>300m 울타리 진입]
        TrackTask[boardingTrackingTask<br/>위치 변화]
    end

    subgraph 흐름["🔗 흐름 (flow)"]
        Approach[handleStopApproach<br/>① 알림]
        Update[handleLocationUpdate<br/>③ 탑승 ④ 포인트]
    end

    subgraph 계산["🧮 계산 (core) — 순수 함수, 테스트 O"]
        Planner[catchPlanner]
        Detector[boardingDetector]
        Points[points]
        Geo[geo]
    end

    subgraph 서비스["📱 서비스 (services) — 휴대폰·외부 기능"]
        BusApi[busApi]
        Location[location]
        Notify[notifications]
        Storage[storage]
    end

    StopTask --> Approach
    TrackTask --> Update
    Home -->|데모 버튼| Approach
    Home -->|데모 버튼| Update

    Approach --> Planner
    Approach --> 서비스
    Update --> Detector
    Update --> Points
    Update --> 서비스

    Home --> Storage
    Add --> BusApi
    Add --> Storage
```

---

## 계층별 역할과 규칙

### 🧮 `src/core/`: 계산

- "몇 km/h로 가야 하나", "버스를 탔나", "몇 포인트인가" 같은 **규칙**이 있는 곳
- **입력을 받아 결과를 돌려주기만** 합니다. (저장, 알림, GPS 사용 ❌)
- `react-native`, `expo-*` import 금지 → 휴대폰 없이 `npm test`로 테스트 가능
- 현재 시각도 `Date.now()`를 직접 쓰지 않고 **매개변수로 받습니다.** (테스트에서 시간을 마음대로 정하기 위해)
- 파일마다 `*.test.ts` 테스트가 있습니다.

### 📱 `src/services/`: 휴대폰·외부 기능

- GPS, 알림, 저장소, 버스 API처럼 **바깥 세상과 연결되는** 코드
- 다른 코드는 `expo-location` 등을 직접 쓰지 않고 여기 함수를 통해 씁니다.
  → 라이브러리를 바꿔도 이 폴더만 고치면 됨

### 🔗 `src/flow/`: 흐름

- core와 services를 이어 붙여서 **"알림 → 달리기 → 탑승 → 포인트"** 흐름을 만듭니다.
- "저장소에서 꺼내기 → core로 계산 → 결과 저장 / 알림" 순서가 보이도록 씁니다.
- 실제 상황(`real`)과 데모(`demo`)가 **같은 코드**를 씁니다. 그래서 데모가 잘 되면 실제도 같은 방식으로 동작합니다.
- `handleForegroundLocation.ts`: Expo Go 처럼 백그라운드 위치가 안 될 때, 앱을 켜둔 동안 받은 위치로 지오펜스·백그라운드 추적의 일을 대신 합니다. ([D-013](DECISIONS.md#d-013))
- `previewStopAlert.ts`: 실제 버스 정보로 알림만 미리 보여줍니다. (도전은 시작하지 않음)
- 알림 보내기나 위치 추적 시작이 실패해도 흐름은 멈추지 않습니다. (`services/` 가 오류를 삼키고 경고만 남김)

### 🛰️ `src/tasks/`: 백그라운드 작업

- 앱이 꺼져 있어도 휴대폰이 대신 실행해 주는 코드
- 하는 일은 "휴대폰이 준 데이터 → flow 함수에 넘기기"뿐입니다.
- ⚠️ `index.ts`에서 **가장 먼저** import 해야 합니다.

### 🖼️ `src/screens/`, `src/components/`: 화면

- 저장소에서 데이터를 읽어 보여주고, 버튼을 누르면 services/flow 함수를 부릅니다.
- 색상·간격은 `src/theme.ts`의 이름을 씁니다.

---

## 데이터는 어디에 저장되나요?

모두 휴대폰 안(`AsyncStorage`)에 저장됩니다. (`src/services/storage.ts`)

| 저장 키 | 내용 |
| --- | --- |
| `busstoprun/favorites` | 자주 타는 정류장 목록 |
| `busstoprun/activeChallenge` | 진행 중인 도전 (없으면 비어 있음) |
| `busstoprun/pointRecords` | 포인트 내역 |
| `busstoprun/lastAlertTimes` | 정류장별 마지막 알림 시각 (쿨타임용) |

> 백그라운드 작업은 실행될 때마다 메모리가 초기화될 수 있습니다.
> 그래서 진행 중인 도전도 **매번 저장소에 저장**하고 다시 꺼내 씁니다.

---

## 새 기능을 추가할 때 예시

### 예) "연속 3일 탑승 보너스 +50P" 추가

1. `src/config.ts`에 `STREAK_BONUS_POINTS = 50`, `STREAK_DAYS = 3` 추가
2. `src/core/points.ts`의 `calculatePointItems()`에 항목 추가 (과거 기록을 매개변수로 받기)
3. `src/core/points.test.ts`에 테스트 추가
4. `src/flow/handleLocationUpdate.ts`에서 과거 기록을 꺼내 넘겨주기

### 예) 경기도 버스 지원

1. `src/services/busApi/gyeonggiBusApi.ts` 생성: `BusApi` 인터페이스(`types.ts`)대로 구현
2. `src/services/busApi/index.ts`에서 선택 로직 추가
3. 나머지 코드는 수정할 필요 없음
