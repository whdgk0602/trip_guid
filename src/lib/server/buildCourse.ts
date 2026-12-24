import type { Spot } from "@/lib/course";
import { planSources, selectSpots, SPOT_SOURCES, type Candidate } from "./curateSpots";
import { companionLabel, tasteLabels, type Trip } from "@/lib/trip";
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

/** AI가 글을 못 쓸 때의 제목/소개 */
export function templateCourseText(places: RoutePoint[], trip?: Trip): { title: string; intro: string } {
  const first = places[0].query;
  const last = places[places.length - 1].query;
  const area = places.length === 1 ? `${first}에서` : `${first}에서 ${last}까지`;
  const companion = companionLabel(trip?.companion);
  const tastes = tasteLabels(trip?.tastes);
  return {
    title: `${companion ? `${companion} ` : ""}${places.length === 1 ? first : area}, ${trip?.nights ? "1박 2일" : "하루"} 여행`.slice(0, 60),
    intro:
      tastes.length > 0
        ? `${area} 이어지는 ${trip?.nights ? "이틀이에요" : "하루예요"}. ${tastes.join(", ")} 위주로 골랐어요.`
        : `${area} 이어지는 ${trip?.nights ? "이틀이에요" : "하루예요"}. 둘러보기 좋은 곳을 골랐어요.`,
  };
}

export function toSpot(candidate: Candidate, anchors: GeoPlace[]): Spot {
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
  {
    search,
    seen = [],
    tastes = [],
    plan = planSources(tastes, count),
  }: { search: SearchNearby; seen?: string[]; tastes?: string[]; plan?: string[] },
): Promise<Spot[]> {
  const anchors = pickAnchors(places);
  // 적은 곳이 카페·식당이면 다시 추천하지 않는다. 공원·명소·문화시설은 그 여행의 목적지이므로 남긴다
  const anchorNames = new Set(places.flatMap((p) => [p.name, p.query]));

  const shown = new Set(seen);
  const kinds = Math.min(MIN_KINDS, new Set(plan).size);
  const isVaried = (spots: Candidate[]) =>
    spots.length >= count &&
    new Set(spots.map((c) => c.sourceKey)).size >= kinds &&
    // 고른 취향은 계획한 만큼 채워졌는지까지 본다
    tastes.every(
      (key) => spots.filter((c) => c.sourceKey === key).length >= plan.filter((k) => k === key).length,
    );

  let best: Candidate[] = [];
  const candidates: Candidate[] = [];
  for (const radius of SEARCH_RADII_M) {
    // 넓힌 반경에서 새로 나온 곳은 뒤에 붙인다 — 가까운 곳이 먼저 뽑히게 (중복은 selectSpots가 거른다)
    candidates.push(...(await search(anchors, radius)).filter(
      (c) => !anchorNames.has(c.name) || !["cafe", "food"].includes(c.sourceKey),
    ));
    const fresh = candidates.filter((c) => !shown.has(c.id));
    best = selectSpots(fresh, count, plan);
    // 한 지점에서만 다 채워지면 코스가 그쪽에 몰리므로, 모든 지점에서 후보가 나올 때까지 넓힌다
    const everyAnchor = new Set(fresh.map((c) => c.anchorIndex)).size === anchors.length;
    if (everyAnchor && isVaried(best)) break;
  }
  if (shown.size > 0 && !isVaried(best)) {
    const fresh = candidates.filter((c) => !shown.has(c.id));
    best = selectSpots([...fresh, ...candidates.filter((c) => shown.has(c.id))], count, plan);
  }
  return best.map((c) => toSpot(c, anchors));
}
