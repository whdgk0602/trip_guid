export const LOADING_STEPS = [
  { title: "지명 찾는 중", detail: "적어주신 문장에서 역과 동네를 읽고 있어요" },
  { title: "주변 장소 고르는 중", detail: "걸어서 갈 만한 곳을 살펴보고 있어요" },
  { title: "코스 쓰는 중", detail: "제목과 소개를 쓰고 있어요" },
] as const;

/** 단계 전환 시각(ms). 서버가 진행 상황을 알려주지 않아 시간으로 넘긴다 */
const STEP_AT_MS = [0, 1500, 4000];

/**
 * 경과 시간 → 현재 단계 번호(0~2).
 * 마지막 단계는 응답이 올 때까지 "진행 중"으로 남는다 — 완료 표시는 결과가 와야만.
 */
export function getLoadingStep(elapsedMs: number): number {
  let step = 0;
  STEP_AT_MS.forEach((at, i) => {
    if (elapsedMs >= at) step = i;
  });
  return step;
}

/** 대기 중 안내. 동네 이야기는 사실 확인이 필요해서, 서비스에 대한 사실만 쓴다 */
export const LOADING_TIPS = [
  "코스에 담기는 곳은 모두 카카오 지도에 있는 실제 장소예요.",
  "저장한 코스는 로그인 없이 이 브라우저에 보관돼요.",
  "공개로 저장하면 갤러리에서 다른 사람도 이 길을 따라 걸을 수 있어요.",
  "프리미엄이면 한 코스에 5곳까지 담기고, 다녀온 곳을 기록할 수 있어요.",
];
