import type { SpotPhoto } from "@/lib/course";

export type SpotSource = {
  key: string;
  /** 결과 화면에 표시되는 카테고리 이름 */
  label: string;
};

/**
 * 스팟 카테고리 우선순위. 무료(3개)는 앞의 3개 = 카페·식당·공원,
 * 프리미엄(5개)은 명소·문화까지. 어떤 장소가 어느 카테고리인지는 tourapi.ts의 분류표가 정한다.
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
 * 후보 중 `count`개를 고른다 (FR-3).
 * 1) 카테고리가 겹치지 않게 SPOT_SOURCES 순서대로 하나씩
 * 2) 카테고리가 모자라면 같은 카테고리에서 추가
 * 3) 경로 지점을 돌아가며 골라 코스가 한쪽에 몰리지 않게 하고, 결과는 경로 순서로 정렬
 * 후보는 추천 순서(사진 있는 곳, 가까운 순)로 들어온다고 가정하고 앞쪽을 우선한다.
 */
export function selectSpots(candidates: Candidate[], count: number): Candidate[] {
  const seen = new Set<string>();
  const unique = candidates.filter((c) => {
    if (seen.has(c.id)) return false;
    seen.add(c.id);
    return true;
  });

  const anchors = [...new Set(unique.map((c) => c.anchorIndex))].sort((a, b) => a - b);
  const used = new Set<string>();
  const selected: Candidate[] = [];

  let progressed = true;
  while (selected.length < count && progressed) {
    progressed = false;
    for (const source of SPOT_SOURCES) {
      if (selected.length >= count) break;
      const pool = unique.filter((c) => c.sourceKey === source.key && !used.has(c.id));
      if (pool.length === 0) continue;

      const targetAnchor = anchors[selected.length % anchors.length];
      const pick = pool.find((c) => c.anchorIndex === targetAnchor) ?? pool[0];
      used.add(pick.id);
      selected.push(pick);
      progressed = true;
    }
  }

  return selected
    .map((spot, order) => ({ spot, order }))
    .sort((a, b) => a.spot.anchorIndex - b.spot.anchorIndex || a.order - b.order)
    .map(({ spot }) => spot);
}
