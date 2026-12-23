# PLAN.md — 2026-11-12 작업 계획

> `docs/prd.md`(v0.2)와 `CLAUDE.md`를 기준으로 잡은 이번 세션 실행 계획. 범위가 바뀌면 이 파일을 다시 씀 (누적 문서 아님).

## 현재 위치

Phase 0(목업 프로토타입) 완료 — `docs/slices/01~09` 전부 구현 + MVP_DESIGN 적용, 테스트 44개 통과.
남은 "가짜" 부분:

- `POST /api/routes/generate` — 고정 강남역 코스를 반환하는 목업 (FR-2~4 미구현)
- 갤러리 — 내 localStorage의 공개 코스만 보임 (FR-8 실질 미충족, 서버 저장소 없음)
- AI 여행기 — 결정론적 템플릿 함수 (`buildTravelogue`)

## 오늘의 목표

Phase 1(백엔드 연동) 시작. **목업 생성 API를 실제 파이프라인(지명 추출 → 지오코딩 → 장소 검색)으로 교체**해서, 사용자가 입력한 경로 근처의 실제 장소가 결과 화면에 나오게 한다. 응답 스키마(`{ title, intro, spots[] }`)는 그대로 유지해 프론트는 건드리지 않는다.

## 시작 전 준비 / 결정할 것

- [x] 카카오 REST API 키 → `.env.local` `KAKAO_REST_API_KEY` — 키워드·카테고리 검색 실호출 200 확인
- [x] LLM은 **OpenRouter 무료 모델** 사용 (Claude API는 별도 결제라 제외) → `OPENROUTER_API_KEY` 인증 확인
  - `OPENROUTER_MODEL`은 쉼표로 구분한 폴백 목록: `gemma-4-26b-a4b-it:free` → `nemotron-3.5-super-vl:free` → `ernie-5.5-flash-preview:free` (OpenRouter `models` 파라미터로 자동 폴백)
  - `gemma-4-31b-it:free`는 2026-11-12 테스트 시 업스트림 429(공유 풀 한도)로 제외
  - 모델이 JSON을 ```json 코드펜스로 감싸 반환하는 경우가 있음 → 파싱 시 펜스 제거 필요
  - OpenAI 호환 REST라 SDK 없이 `fetch`로 호출 → 새 라이브러리 설치 불필요
  - 무료 모델은 요청 한도가 낮고 언제든 내려갈 수 있음 → 모델 ID는 환경변수로만 바꾸게 하고, 실패 시 NFR-3 에러/재시도 경로로 처리
- [x] `.env.local` 생성 (값은 비어 있음), `.env*`는 `.gitignore`에 포함 확인

## 오늘 만들 기능 (최대 3개)

### 1. Vercel 배포 — PRD 8장 ✅ (이미 배포돼 있었음)
https://trip-guid.vercel.app — GitHub `main` 연동 자동 배포. 이후 API 키는 Vercel 프로젝트 설정 > Environment Variables에 등록.

**완료조건**
- [x] 배포 URL의 전 페이지 200, 생성 API가 목업 JSON 반환
- [x] `main` push 시 자동 배포 — 최신 Production 배포가 `main` HEAD(`920372b`)와 일치

### 2. 지명 추출 + 지오코딩 — PRD FR-2
입력 텍스트에서 LLM으로 지명 목록을 추출하고, 카카오 지오코딩(키워드/주소 검색)으로 좌표로 변환하는 서버 모듈 (`src/lib/server/` 등). 외부 호출부는 주입 가능하게 만들어 단위 테스트에서 목으로 대체.

**완료조건** ✅ (2026-11-12)
- [x] 경로 입력 시 2개 이상 지명과 좌표가 반환된다 — 응답에 `places[]`(query/name/address/x/y) 추가, 스팟·제목·소개는 아직 목업
- [x] 지명 추출 실패 → 422 `PLACE_NOT_FOUND`, 지오코딩 전부 실패 → 422 `GEOCODE_FAILED`, 입력 길이 위반 → 400 `INVALID_INPUT` → 재입력 안내 + 예시 문구 (feature-spec.md 5장)
- [x] 외부 API 실패 → 502 `UPSTREAM_ERROR` → 에러 + 재시도 버튼 (NFR-3)

**구현 메모**
- 구조: `src/lib/server/{llm,kakao,extractPlaceNames,resolveRoutePlaces}.ts` → `api/routes/generate/handler.ts`(의존성 주입, 테스트 대상) → `route.ts`(env 연결)
- OpenRouter 호출에 `reasoning: {enabled: false}` — 추론형 폴백 모델이 토큰을 다 써서 content가 null이 되는 문제 방지
- 행정구역명(…동/…구)은 카카오 주소 검색 먼저 — 키워드 검색이 엉뚱한 길 이름을 반환함
- 오타 교정은 LLM에 맡기지 않음 (임의 지명으로 바꾸는 환각 확인됨)
- 알려진 한계: 지명별로 독립 지오코딩이라 동명이소 구분은 LLM 구체화 프롬프트에 의존 (FR-3에서 경로 근접도 보정 검토)

### 3. 주변 장소 큐레이션 — PRD FR-3
좌표 주변을 카카오 로컬 API(카테고리 검색)로 조회하고, 카테고리가 겹치지 않게 등급별 개수(무료 3 / 프리미엄 5)만큼 선택. 부족하면 반경을 넓혀 재검색. 이 단계에서 제목/소개/스팟 설명은 임시 템플릿으로 채운다 (FR-4는 다음 세션).

**완료조건** ✅ (2026-11-13)
- [x] 생성 결과의 스팟이 입력 경로 근처 실제 장소(이름·카테고리·주소)로 채워진다 — 목업(`mockCourse.ts`) 제거
- [x] 무료 3개(카페·식당·공원) / 프리미엄 5개(+볼거리·문화), 카테고리 중복 최소화, 경로 지점에 고르게 분산
- [x] 반경 500m → 1km → 2km 확대, 그래도 부족하면 찾은 만큼 + 결과 화면 안내 / 0개면 422 `NO_NEARBY_SPOTS`
- [x] 선택 로직은 외부 호출 없이 단위 테스트로 검증 (`curateSpots`, `buildCourse`)

**구현 메모**
- 카카오는 평점 미제공 → `sort=accuracy` 순위를 대리 지표로 사용
- 필터: CE7에서 만화·보드카페 제외, 공원은 키워드 검색 후 `> 공원` 카테고리만 + 어린이공원 후순위, 경로 지명 자체는 스팟에서 제외
- 지오코딩을 순차로 바꿔 직전 지점에서 가장 가까운 후보 선택 (상위 5개 중) — "원대리"가 충북 제천으로, "한강공원"이 여의도로 잡히던 문제 해결
- LLM 폴백을 OpenRouter `models` 대신 직접 순회로 변경 — 모델당 8초 제한, 429/빈 응답 시 다음 모델, "reasoning is mandatory"(ernie) 400이면 reasoning 옵션 빼고 재시도
- 제목/소개/스팟 설명은 템플릿 (`templateCourseText`, "OO 근처의 카페.") → FR-4에서 교체
- 모델 순서를 `ernie → gemma → nemotron`으로 변경 (2026-11-13 벤치마크: ernie 1.2~2.5s·4/5 정확, gemma 5/5 429, nemotron 정확하나 17~25s 지연 빈발). `.env.local`·Vercel 3개 환경 모두 반영
- 알려진 한계: ernie가 빈 응답이면 ~10초까지 걸릴 수 있음, ernie는 preview 모델이라 중단 가능 (폴백으로 흡수). FR-4와 함께 캐싱(NFR-5) 검토

### 3-1. LLM 한도 대응 — NFR-3/NFR-5 ✅ (2026-11-13)
배포 직후 운영에서 전 요청 502 — 원인은 OpenRouter **계정 단위 무료 일일 한도**(`429 free-models-per-day`, 크레딧 미충전 계정). 개발 테스트와 운영이 같은 계정 한도를 나눠 씀. 크레딧 충전(B) 대신 코드로 대응(C):

- [x] 지명 추출 캐시: `unstable_cache`로 같은 문장(공백 정규화) 결과 30일 재사용, 실패는 캐시 안 함. 프롬프트 변경 시 키(`extract-place-names-v1`) 버전 올릴 것
- [x] 규칙 기반 비상 추출기(`ruleBasedPlaceNames`): LLM이 `UpstreamError`일 때만 사용 — "OO역/동/공원/길/궁/시장…" 접미사 + 조사 제거 + 불용어(출근길·운동·등산 등)
- [x] `OPENROUTER_API_KEY`가 비어 있으면 LLM을 건너뜀 → 로컬 개발 시 키를 비워 운영 한도 보호 가능
- [x] 경로 이탈 방지: 직전 지점에서 30km 넘게 떨어진 지오코딩 결과는 버림 ("돌담길" → 춘천 사례)
- 확인: LLM 한도 소진 상태에서 로컬 e2e 4건 정상(0.2~0.7s). 캐시 적중은 LLM 복구 후 확인 필요

### 4. AI 코스 텍스트 생성 — PRD FR-4 🟡 (2026-11-13, 코드 완료 · 실 LLM 품질 미확인)
- [x] `courseText.ts`: 경로+스팟(이름·카테고리·주소)을 주고 제목(≤20자)·소개(1~2문장)·스팟 설명(1문장)을 JSON으로 생성
- [x] 사실성 가드: 영업시간·가격·메뉴·평점·역사 등 주어지지 않은 사실 금지 (프롬프트) / 응답 검증 — 길이 초과·알 수 없는 id·빈 값은 버리고 해당 부분만 템플릿 유지
- [x] 폴백: LLM 장애·한도·형식 오류 시 템플릿 문구로 코스 완성 (생성 자체는 실패하지 않음) — 한도 소진 상태에서 로컬 e2e로 확인
- [x] 캐시: `unstable_cache` 키 `course-text-v1` (places+spots 인자 포함), 30일
- [ ] **실제 LLM 생성 문구 품질 확인** — OpenRouter 일일 한도 초기화 후. 톤·사실 날조 여부·응답 시간 점검, 필요 시 프롬프트 수정 후 캐시 키 버전 올리기
- 참고: OpenRouter 키의 사용 한도가 $100로 설정돼 있음 (무료 계정이라 현재 과금 불가, 크레딧 충전 시 낮출 것)

### 5. 갤러리 서버 저장소 — PRD FR-8 🟡 (2026-11-13, 코드 완료 · 운영 저장소 연결 대기)
- 저장소: **Upstash Redis** (Vercel Marketplace, REST라 SDK 없이 fetch). `gallery:course:{id}` JSON + ZSET `gallery:index`(score=createdAt)
- 범위: **공개 코스만** 서버에 올림. 비공개는 지금처럼 브라우저 localStorage에만
- 위조 방지: 생성 API가 코스(title/intro/spots)에 HMAC 서명(`GALLERY_SIGNING_SECRET`) → 게시 시 검증, 불일치 403
- 소유권: `sha256(anonymousId)`만 저장, 다른 사람의 코스 덮어쓰기·삭제 403. 목록 응답엔 소유자 정보 없음
- API: `GET /api/gallery`(최신 50개), `PUT /api/gallery/[id]`(같은 요청 반복해도 안전), `DELETE /api/gallery/[id]`
- 클라이언트: 공개 저장 시 게시 / 마이페이지 토글 시 게시·삭제 / 마이페이지 방문 시 공개 코스 재동기화(실패분 복구) / 갤러리는 서버 목록 + 로딩·에러·재시도
- 서명 도입 전에 저장한 코스는 서명이 없어 갤러리에 안 올라감 (이 브라우저에만 남음)
- 로컬: Upstash 환경변수가 없으면 **개발 서버에서만** 메모리 저장소, 운영은 502
- [x] 로컬 e2e: 생성→공개 저장→갤러리 노출→비공개 전환→갤러리에서 사라짐, 위조 403, 타인 삭제 403
- [x] Vercel에 Upstash Redis(`upstash-kv-violet-bridge`, Production·Preview) 연결 + `GALLERY_SIGNING_SECRET` 등록 → push → 운영 확인 (2026-11-13): 공개 저장 → 갤러리·외부 API 조회에 노출 → 비공개 전환 → 사라짐, 위조 403

### 다음 할 일 (운영 확인 중 발견)
- [x] **생성 응답 시간** 22초 → 로컬 11초 (같은 스팟 조합 재요청은 캐시로 1.7초)
  - 원인 (실측): ernie는 추론 필수라 코스 문구에서 max_tokens 800을 추론에 다 써 **빈 응답** → gemma 429 → nemotron 22~26초
  - 수정: 추론 필수 재시도 시 max_tokens 3,000 (ernie 문구 ~6초, 추론 ~1,300토큰) / 단계별 시간 예산 추출 8초·문구 10초, 넘으면 규칙 기반·템플릿으로 마무리
  - `reasoning.effort: "low"`는 오히려 추론 2,000토큰 다 쓰고 빈 응답 → 쓰지 않음
  - 남은 시간 구성(추정): 추출 ~2~3초 + 카카오 ~1초 + 문구 ~6초. 더 줄이려면 nemotron 대체 모델 탐색 또는 문구 생성 스트리밍 검토
- [x] **AI 문구 톤** → `course-text-v2`: "~해요"체, 들르는 순간 묘사, 경로 나열형 제목 금지, 가게 이름으로 메뉴 짐작 금지
  - 규칙·예시를 많이 넣은 버전은 ernie 추론 ~2,000토큰·9.6초로 예산 초과 → 템플릿 폴백 발생. **짧은 프롬프트**로 추론 430~715토큰·4~4.6초, 품질 동등
  - 로컬 e2e 전체 응답 4.9초 / 8.3초 (이전 11~12초), 폴백 0건
- [x] **NFR-6**: 저장 모달(공개 선택 시 "데이터 유실 시 갤러리에서 직접 내릴 수 없음" 추가), `/plan`에 등급 저장 위치 안내 신설, `/my` 안내 보강
- [x] **문서**: README를 Phase 1 기준으로 재작성(파이프라인·설계 포인트·환경변수 표), `CLAUDE.md` 현재 상태·핵심 결정(LLM·갤러리·서버 구조) 갱신, `.env.example` 추가

### 6. 체크인 AI 여행기 — PRD FR-12 ✅ (2026-11-13, API 실측 · 화면 육안 확인 미완)
- `POST /api/travelogue`: 코스 + 체크인 기록 → LLM이 1인칭 "~했다" 일기체 한 문단. 기록의 감정·단어를 살리고 없는 사건은 지어내지 않음, 산책과 무관한 기록(지시문 등)은 언급 없이 건너뜀
- 프롬프트는 짧게 유지 (ernie 추론 시간). 시간 예산 12초. 실측 2.3~6.3초
- 실패 시 기존 템플릿 여행기를 보여주되 **저장하지 않음** + "AI로 다시 만들기" 버튼. AI 결과만 localStorage에 저장
- 등급(프리미엄)은 서버에서 검증 불가 — 앱 전체의 화면 단위 게이팅과 동일
- [x] 브라우저 확인 (2026-11-13): 생성 중 버튼 문구 → AI 여행기 카드·저장 / API 실패 시 "여행기" 라벨 + 안내 + "AI로 다시 만들기", 저장 안 됨

### 7. 체크인 사진 저장 + 모델 교체 + 문서 정리 ✅ (2026-11-13)
- [x] 체크인 사진: 브라우저에서 긴 변 640px·JPEG 0.7로 줄여 체크인과 함께 localStorage 저장. 저장 공간 부족(QuotaExceeded) 시 그 사진만 빼고 저장 + 안내. 여행기 API에는 사진을 보내지 않음
  - 브라우저 확인: 1600×1200 이미지 → 미리보기 data URL, 체크인 후 새로고침해도 사진 유지
- [x] 모델 순서 `particle-1 → apodex-1.1-mini → ernie → gemma-26b` (nemotron 제외). 코스 문구 측정: particle 3.7s(품질 최상), apodex 2.3s, nemotron-lightning 1.8s(구절체), dots 4.5s(사실 날조 ❌), flint 14.5s ❌, inkling 403, gemma-31b 429. 지명 추출: particle·apodex 0.6~1.7s 정확
  - `.env.local`·`.env.example`·Vercel 3개 환경 반영 + 재배포 (2026-11-13). 운영 실측: 코스 생성 3.6~6.0초(이전 10~11초), 여행기 1.8초(이전 6.4초)
- [x] `docs/slices/` 02·07·09에 "Phase 1에서 대체됨" 표시, `10-phase1-real-apis.md` 신설

### 8. 리디자인 적용 🟡 (2026-12-23, 로컬 확인 · 미배포)
디자인 전달물 `dailyroute-handoff/`(gitignore, 참고용) 기준으로 전 화면 교체.
- [x] 토큰(`src/app/tokens.css`)·글꼴(next/font: Do Hyeon·Gothic A1·Gaegu)·그림(`public/scenes|categories|icons`)·컴포넌트(ShareCard·SpotRoute·StationSign·Stamp + Icon·Modal·SiteHeader·CourseCard)
- [x] 생성 API: `from`/`to`(역명판)·`scene`(풍경, `pickScene` 단어 규칙) 추가하고 서명에 포함(있을 때만 → 예전 서명 그대로 통과). 무료는 5곳을 찾아 넘치는 칸을 `locked: [{category}]`로만 보냄(이름·주소 미노출)
- [x] 카테고리 "볼거리" → "명소"(예전 저장분은 화면에서 명소로 표시)
- [x] 결정(2026-12-23): 저장 기본값 **비공개**, 풍경 규칙 제안대로, 데스크톱 시안 없는 상태는 비슷한 배치 재사용, 갤러리에 원문 미노출
- [x] 체크인: 메모 없이 "다녀왔어요"만으로 완료, 다녀온 날짜(`at`) 저장 → 도장 날짜
- [x] 공개 토글: 즉시 반영, 서버 실패 시 되돌리고 안내
- 확인: 테스트 182개·tsc·lint·build 통과. 피드/스토리 PNG 1080×1350/1920 저장·글꼴 포함(데스크톱 Chrome). 390·768·1024px 가로 스크롤 없음
- [ ] 아이폰 Safari에서 이미지 저장·공유 창 확인 (README 8장 — 기기 필요)
- [ ] 배포 후 운영 확인

### 9. 최종 디자인 적용 🟡 (2026-12-23, 사진 연결·약관 결정 남음)
`dailyroute-handoff-final/`(README가 기준, 레포에는 넣지 않음)을 전 화면에 적용. 8번 리디자인의 그림·색·글꼴을 대체한다.

- [x] 토큰·글꼴(고운돋움 + Pretendard 직접 제공)·아이콘·파비콘·manifest 교체, 옛 그림 삭제
- [x] 첫 화면, 만드는 중, 결과, 에러, 저장, 공유 카드, 내 코스, 체크인, 여행기, 갤러리, 프리미엄·결제
- [x] 사진이 없거나 깨진 장소는 공용 이미지(`public/images/spot-fallback.png`). 시안의 예시 사진은 쓰지 않음
- [x] 320/390/768/1024/1440px 가로 넘침 없음, 공유 카드 PNG 1080×1350 · 1080×1920 (Chrome)
- [ ] 아이폰 Safari에서 공유 카드 이미지 저장 확인
- [ ] 장소 사진 연결 — TourAPI 키 발급 → `scripts/check-photos.mjs`로 점검 → `Spot.photo` 채우기
- [ ] **카카오 장소 데이터 저장 여부 결정** — 카카오 데브톡 답변(2026-09-17, 151720)은 장소 ID와 URL만 저장 가능하다고 함.
  지금은 공개 코스의 장소명·주소·카테고리를 Redis에, 코스를 localStorage에, 검색 결과를 30일 캐시에 둔다. 데브톡 문의 후 구조 결정

시안과 다르게 한 곳: 갤러리 카드는 코스 내용을 모달로 연다(공개 코스 상세 화면이 없어서), 첫 화면·프리미엄의 큰 사진은 공용 이미지,
여행기 제목은 "A에서 B까지 걸은 날"로 고정(API가 본문만 반환), 잠긴 체크인의 예시 카드는 사진 없음.

### 남은 과제
PRD의 P0(MVP)와 P2(체크인·AI 여행기)는 모두 운영 반영됨. 선택 개선만 남음:
- [x] **무료 모델 교체 (2026-12-23)**: apodex 404·ernie 무료판 종료·particle/gemma/glm/intellect 429. 실제 프롬프트로 재측정 → `nemotron-3.5-super-vl`(추출 0.3~0.5s, 코스 2.0~2.4s, 여행기 1.1~1.4s, 메모에 없는 내용 안 지어냄) → `nemotron-3-ultra`(문장 좋음, 코스 4.1s) → `nemotron-3-nano-omni` → particle → gemma-26b. nemotron-3.5-lightning은 여행기에 영어 단어 섞여서 제외, flint·lfm 빈 응답. `.env.local`·`.env.example`·Vercel 3개 환경 반영
- 무료 모델 상황은 수시로 바뀜 → 주기적으로 모델 순서 재측정
- 등급·여행기 API의 서버 측 검증 (현재 화면 단위 게이팅, 실제 결제 도입 시 필요)
