import { ruleBasedPlaceNames } from "@/lib/server/ruleBasedPlaceNames";

export const LOADING_STEPS = [
  { done: "지명을 찾았어요", current: "지명을 찾고 있어요", pending: "지명을 찾을 거예요" },
  { done: "주변 장소를 골랐어요", current: "주변 장소를 고르고 있어요", pending: "주변 장소를 고를 거예요" },
  { done: "코스 소개를 썼어요", current: "코스 소개를 쓰고 있어요", pending: "코스 소개를 쓸 거예요" },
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

/** 제목 첫 줄 ("둘러보고 있어요" 앞). 문장에서 지명을 못 찾으면 "동네를" */
export function getLoadingArea(text: string): string {
  const names = ruleBasedPlaceNames(text);
  if (names.length === 0) return "동네를";
  if (names.length === 1) return `${names[0]} 주변을`;
  return `${names[0]}에서 ${names[names.length - 1]}까지`;
}

/** 대기 중 안내. 동네 이야기는 사실 확인이 필요해서, 서비스에 대한 사실만 쓴다 */
export const LOADING_TIPS = [
  "코스에 담기는 곳은 모두 한국관광공사에 등록된 실제 장소예요.",
  "저장한 코스는 로그인 없이 이 브라우저에 보관돼요.",
  "공개로 저장하면 갤러리에서 다른 사람도 이 길을 따라 걸을 수 있어요.",
  "프리미엄이면 한 코스에 5곳까지 담기고, 다녀온 곳을 기록할 수 있어요.",
];
