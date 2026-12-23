import type { SpotPhoto } from "@/lib/course";

export type SpotSource = {
  key: string;
  /** 결과 화면에 표시되는 카테고리 이름 */
  label: string;
};

/**
 * 스팟 카테고리와 기본 순서. 어떤 장소가 어느 카테고리인지는 tourapi.ts의 분류표가 정한다.
 */
export const SPOT_SOURCES: SpotSource[] = [
  { key: "cafe", label: "카페" },
  { key: "food", label: "식당" },
  { key: "park", label: "공원" },
  { key: "attraction", label: "명소" },
  { key: "culture", label: "문화" },
];

export type Candidate = {
  /** `tour-` + 관광공사 콘텐츠 ID */
  id: string;
  name: string;
  sourceKey: string;
  /** 설명 문구에 쓰는 세부 종류 (예: "베이커리") */
  categoryDetail: string;
  address: string;
  lat?: number;
  lng?: number;
  photo?: SpotPhoto;
  /** 어느 경로 지점(anchor) 주변에서 찾았는지 — 경로 순서 */
  anchorIndex: number;
};

/**
 * 취향을 반영한 자리 배치. 고른 종류를 먼저 하나씩, 이어서 하나 더 넣고 남는 자리는 다른 종류로 채운다.
 * 예: 공원만 고르면 [park, park, cafe, food, attraction]
 */
export function planSources(tastes: string[], count: number): string[] {
  const keys = SPOT_SOURCES.map((s) => s.key);
  const liked = keys.filter((k) => tastes.includes(k));
  const others = keys.filter((k) => !tastes.includes(k));
  return [...liked, ...liked, ...others].slice(0, count);
}

/**
 * 후보 중 `count`개를 고른다 (FR-3).
 * 1) `plan`의 순서대로 하나씩 (기본은 카테고리가 겹치지 않게 SPOT_SOURCES 순서)
 * 2) 카테고리가 모자라면 같은 카테고리에서 추가
 * 3) 경로 지점을 돌아가며 골라 코스가 한쪽에 몰리지 않게 하고, 결과는 경로 순서로 정렬
 * 후보는 추천 순서(사진 있는 곳, 가까운 순)로 들어온다고 가정하고 앞쪽을 우선한다.
 */
export function selectSpots(
  candidates: Candidate[],
  count: number,
  plan: string[] = planSources([], count),
): Candidate[] {
  const seen = new Set<string>();
  const unique = candidates.filter((c) => {
    if (seen.has(c.id)) return false;
    seen.add(c.id);
    return true;
  });

  const anchors = [...new Set(unique.map((c) => c.anchorIndex))].sort((a, b) => a - b);
  const used = new Set<string>();
  const selected: Candidate[] = [];

  const take = (sourceKey: string): boolean => {
    if (selected.length >= count) return false;
    const pool = unique.filter((c) => c.sourceKey === sourceKey && !used.has(c.id));
    if (pool.length === 0) return false;
    const targetAnchor = anchors[selected.length % anchors.length];
    const pick = pool.find((c) => c.anchorIndex === targetAnchor) ?? pool[0];
    used.add(pick.id);
    selected.push(pick);
    return true;
  };

  plan.forEach(take);
  // 빈 자리는 아직 없는 종류부터, 그래도 모자라면 같은 종류에서 더 고른다
  for (const { key } of SPOT_SOURCES) if (!selected.some((c) => c.sourceKey === key)) take(key);
  while (SPOT_SOURCES.map(({ key }) => take(key)).some(Boolean));

  return selected
    .map((spot, order) => ({ spot, order }))
    .sort((a, b) => a.spot.anchorIndex - b.spot.anchorIndex || a.order - b.order)
    .map(({ spot }) => spot);
}
