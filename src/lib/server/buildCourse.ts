import type { Spot } from "@/lib/course";
import { selectSpots, SPOT_SOURCES, type Candidate } from "./curateSpots";
import type { GeoPlace } from "./kakao";

/** 반경을 넓혀가며 재검색 (feature-spec.md 5장 "주변 장소 부족") */
export const SEARCH_RADII_M = [500, 1000, 2000];
const MAX_ANCHORS = 3;
/** 식당만 네 곳인 코스가 되지 않게, 이만큼 종류가 모일 때까지 반경을 넓힌다 */
const MIN_KINDS = 4;

export type { Spot };

/** 문구를 쓸 때 필요한 것은 사용자가 적은 지명뿐 — 카카오 응답은 넘기지 않는다 */
export type RoutePoint = Pick<GeoPlace, "query">;

export type SearchNearby = (anchors: GeoPlace[], radiusM: number) => Promise<Candidate[]>;

/** 검색 기준점: 지명이 많으면 출발·중간·도착 3곳만 (API 호출 수 제한) */
export function pickAnchors(places: GeoPlace[]): GeoPlace[] {
  if (places.length <= MAX_ANCHORS) return places;
  return [places[0], places[Math.floor(places.length / 2)], places[places.length - 1]];
}

/** FR-4(AI 텍스트 생성) 연동 전까지 쓰는 제목/소개 템플릿 */
export function templateCourseText(places: RoutePoint[]): { title: string; intro: string } {
  const first = places[0].query;
  const last = places[places.length - 1].query;
  if (places.length === 1) {
    return {
      title: `${first} 산책`,
      intro: `${first} 주변에서 들르기 좋은 곳들을 모았어요.`,
    };
  }
  return {
    title: `${first}에서 ${last}까지`,
    intro: `${first}에서 ${last}까지 가는 길에 들르기 좋은 곳들을 모았어요.`,
  };
}

function toSpot(candidate: Candidate, anchors: GeoPlace[]): Spot {
  const label = SPOT_SOURCES.find((s) => s.key === candidate.sourceKey)?.label ?? "";
  const anchor = anchors[candidate.anchorIndex]?.query ?? "";
  return {
    id: candidate.id,
    name: candidate.name,
    category: label,
    description: `${anchor} 근처의 ${candidate.categoryDetail}.`,
    address: candidate.address,
    ...(candidate.lat !== undefined && candidate.lng !== undefined && { lat: candidate.lat, lng: candidate.lng }),
    ...(candidate.photo && { photo: candidate.photo }),
  };
}

/**
 * 경로 지점 주변 실제 장소로 스팟 `count`개 구성 (FR-3).
 * 개수나 종류가 부족하면 반경을 넓히고, 최대 반경에서도 부족하면 찾은 만큼만 반환한다.
 * `seen`("다시 만들기" 전에 보여준 곳)은 새로운 곳만으로 채울 수 없을 때만 다시 쓴다.
 */
export async function buildSpots(
  places: GeoPlace[],
  count: number,
  { search, seen = [] }: { search: SearchNearby; seen?: string[] },
): Promise<Spot[]> {
  const anchors = pickAnchors(places);
  // 경로 지명 자체(예: "망리단길")가 스팟으로 다시 나오지 않게
  const anchorNames = new Set(places.flatMap((p) => [p.name, p.query]));

  const shown = new Set(seen);
  const isVaried = (spots: Candidate[]) =>
    spots.length >= count && new Set(spots.map((c) => c.sourceKey)).size >= Math.min(count, MIN_KINDS);

  let best: Candidate[] = [];
  const candidates: Candidate[] = [];
  for (const radius of SEARCH_RADII_M) {
    // 넓힌 반경에서 새로 나온 곳은 뒤에 붙인다 — 가까운 곳이 먼저 뽑히게 (중복은 selectSpots가 거른다)
    candidates.push(...(await search(anchors, radius)).filter((c) => !anchorNames.has(c.name)));
    const fresh = candidates.filter((c) => !shown.has(c.id));
    best = selectSpots(fresh, count);
    // 한 지점에서만 다 채워지면 코스가 그쪽에 몰리므로, 모든 지점에서 후보가 나올 때까지 넓힌다
    const everyAnchor = new Set(fresh.map((c) => c.anchorIndex)).size === anchors.length;
    if (everyAnchor && isVaried(best)) break;
  }
  if (shown.size > 0 && !isVaried(best)) {
    const fresh = candidates.filter((c) => !shown.has(c.id));
    best = selectSpots([...fresh, ...candidates.filter((c) => shown.has(c.id))], count);
  }
  return best.map((c) => toSpot(c, anchors));
}
