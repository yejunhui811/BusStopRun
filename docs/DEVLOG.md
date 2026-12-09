# 개발 일지

> 날짜별로 **무엇을 했고, 무엇을 확인했고, 다음에 무엇을 할지** 적는 곳입니다.
> 새로 합류한 사람은 **맨 위(가장 최근)** 부터 읽으면 지금 상황을 바로 알 수 있어요.
>
> - 새 기록은 **맨 위에** 추가해 주세요. (아래 양식 복사)
> - "왜 그렇게 정했는지"처럼 길게 남길 결정은 [DECISIONS.md](DECISIONS.md)에 적고, 여기에는 번호만 적어 주세요.

```markdown
## YYYY-MM-DD (요일): 한 줄 요약

**한 일**
-

**확인한 것 / 확인 못 한 것**
-

**다음 할 일**
-
```

---

## 2026-12-10 (목): MVP v0.1 코드 업로드 + 협업 기반 정리

**한 일**
- 첫 번째 버전(v0.1) 코드 전체를 저장소에 올림
  - `docs` 프로젝트 소개·협업 문서 + 기본 설정 ([4597783](https://github.com/yejunhui811/BusStopRun/commit/4597783603d4eeaaec51d96b002e17b1784f24a1))
  - `feat` 핵심 계산 로직과 테스트: 속도 계산, 탑승 판정, 포인트 ([3340682](https://github.com/yejunhui811/BusStopRun/commit/3340682d3bfc0d22cab48aa83e4c1e706af3904b))
  - `feat` 알림·위치·버스 API 연결, 데모 시나리오 ([110a429](https://github.com/yejunhui811/BusStopRun/commit/110a4290046a67e575661d39b5077756b1fc4221))
  - `feat` 홈·정류장 추가 화면 ([8c7bc15](https://github.com/yejunhui811/BusStopRun/commit/8c7bc15b4d4c8f57b9413d3c68aba1640cc3b683))
- 팀원이 따라오기 쉽도록 정리
  - 이 개발 일지(DEVLOG)와 [결정 기록(DECISIONS)](DECISIONS.md) 추가
  - README에 "현재 상태" 추가
  - v0.2 할 일을 [이슈 #1~#10](https://github.com/yejunhui811/BusStopRun/issues?q=label%3Av0.2)으로, 확장 계획을 [이슈 #11~#13](https://github.com/yejunhui811/BusStopRun/issues?q=label%3A%ED%99%95%EC%9E%A5)으로 등록
  - 자동 테스트(GitHub Actions) 추가: `main`에 올리거나 PR을 만들면 `npm test`가 자동 실행됨
  - 이슈 #1~#10을 [v0.2 마일스톤](https://github.com/yejunhui811/BusStopRun/milestone/1)에 묶음
  - 첫 버전을 [v0.1.0 릴리스](https://github.com/yejunhui811/BusStopRun/releases/tag/v0.1.0)로 표시 (실제 휴대폰 확인 전이라 Pre-release)

**확인한 것**
- ✅ 계산 로직 테스트 41개 모두 통과 (`src/core/*.test.ts`)
- ✅ 휴대폰 기능(GPS, 알림, 저장소)을 가짜로 바꿔 끼운 상태에서 아래 흐름이 동작함
  - 데모: 알림 "시속 8km로 달리면 탈 수 있어요!" → 정류장 도착 → 탑승 → +30P (데모 포인트는 합계 제외)
  - 실제 흐름: 300m 진입 → 알림 → 위치 추적 시작 → 탑승 → +30P → 위치 추적 종료
  - 같은 정류장 30분 안 재진입 시 알림 안 보냄, 울타리에서 나갈 때는 무시
- ✅ 계산·흐름 코드(`.ts`) 타입 검사 통과 (화면 `.tsx` 제외)
- ✅ 문서의 다이어그램(Mermaid) 5개 문법 확인
- ✅ 첫 자동 테스트 통과: GitHub 서버(리눅스)에서 `npm install` 과 테스트 41개가 모두 성공 → `package.json` 의 패키지 버전이 실제로 설치된다는 것도 확인

**확인 못 한 것** (다음 사람이 꼭 알아야 할 것)
- ⬜ 실제 휴대폰에서 실행 → [#1](https://github.com/yejunhui811/BusStopRun/issues/1)
- ⬜ `package-lock.json` 생성 (`npm install` 자체는 GitHub 서버에서 성공) → [#2](https://github.com/yejunhui811/BusStopRun/issues/2)
- ⬜ 화면 코드 포함 전체 타입 검사 → [#3](https://github.com/yejunhui811/BusStopRun/issues/3)
- ⬜ 서울시 버스 API 실제 키로 응답 확인 → [#4](https://github.com/yejunhui811/BusStopRun/issues/4)

**메모**
- 초기 세팅이라 `main` 브랜치에 바로 올렸습니다. **다음 작업부터는 브랜치 + PR**로 진행합니다. ([CONTRIBUTING.md](../CONTRIBUTING.md))
- 처음 두 커밋(`.editorconfig`, 문서·설정)에는 커밋 메시지에 공동 작성자 표시가 있습니다. 이후 커밋부터는 넣지 않기로 했습니다.
- 커밋 `bcd1663` 의 메시지에는 README·CONTRIBUTING·ROADMAP·PR 템플릿 수정이 적혀 있지만, 실제로는 DEVLOG·DECISIONS만 들어갔고 나머지는 바로 다음 커밋(`490f68b`, `afa85de`)에 들어갔습니다.
- 자동 테스트 파일(`.github/workflows/test.yml`)은 보안상 별도 권한이 필요해서 GitHub 웹 화면에서 직접 추가했습니다.

**다음 할 일**
- [#1](https://github.com/yejunhui811/BusStopRun/issues/1) 실제 휴대폰에서 처음 실행해 보기 ← 가장 먼저
- [#2](https://github.com/yejunhui811/BusStopRun/issues/2) → [#3](https://github.com/yejunhui811/BusStopRun/issues/3) → [#4](https://github.com/yejunhui811/BusStopRun/issues/4) 순서로 "확인 못 한 것" 채우기

---

## 2026-12-09 (수): 기획 확정 + 저장소 생성

**한 일**
- 앱 아이디어와 원칙 정리
  - **하고 싶은 것**: 정류장 300m 앞에서 "다음 버스, 시속 8km로 달리면 탈 수 있어요!" 알림
  - **꼭 지킬 것**: 앱이 직관적이어야 함 → **알림 → 달리기 → 탑승 → 포인트** 4단계가 바로 보여야 함
  - **의도**: 일상 속 짧은 운동 + 작은 목표 + 대중교통 이용 늘리기
  - **확장 계획**: 혼잡도 기반 버스 추천, 운동화·운동복 브랜드 리워드, 지하철
- GitHub 저장소 `BusStopRun` 생성 (공개, README 포함, 라이선스 없음, SHA-1) → [D-002](DECISIONS.md#d-002)
- 기술 스택 결정: React Native(Expo) + TypeScript → [D-001](DECISIONS.md#d-001)
- **탑승 인증 방법 결정**: 정류장에 도착한 뒤, 휴대폰 위치가 같은 노선을 따라 차량 속도로 움직이면 자동으로 탑승 인정 → [D-004](DECISIONS.md#d-004)
- 협업 원칙: 효율적인 코드보다 **사람이 이해하기 쉬운 코드**, 주석·README를 직관적으로 → [D-009](DECISIONS.md#d-009)
