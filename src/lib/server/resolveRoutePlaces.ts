import { distanceKm } from "@/lib/distance";
import type { GeoPlace } from "./kakao";
import { isInRegion, toRegion } from "./regions";

const MAX_PLACES = 5;
/**
 * 직전 경로 지점에서 이보다 멀면 같은 이름의 다른 지역으로 보고 버린다
 * (예: "돌담길" → 춘천). 일상 경로 한 구간이 30km를 넘는 경우는 드물다.
 */
export const MAX_HOP_KM = 30;

export type RouteResolveErrorCode = "PLACE_NOT_FOUND" | "GEOCODE_FAILED";

/** 사용자 입력으로는 장소를 특정할 수 없음 — 재입력 안내 대상 (feature-spec.md 5장) */
export class RouteResolveError extends Error {
  constructor(public readonly code: RouteResolveErrorCode) {
    super(code);
    this.name = "RouteResolveError";
  }
}

export type ResolveDeps = {
  extractPlaceNames: (text: string) => Promise<string[]>;
  /** `near`: 앞서 찾은 경로 지점 — 같은 이름의 먼 곳 대신 가까운 후보를 고르게 */
  geocode: (name: string, near?: GeoPlace) => Promise<GeoPlace | null>;
};

/** LLM 출력(배열 또는 {places: [...]})을 정리된 지명 목록으로 */
export function normalizePlaceNames(raw: unknown): string[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && Array.isArray((raw as { places?: unknown }).places)
      ? (raw as { places: unknown[] }).places
      : [];

  const names = list
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);

  return [...new Set(names)].slice(0, MAX_PLACES);
}

function samePoint(a: GeoPlace, b: GeoPlace): boolean {
  return a.x.toFixed(4) === b.x.toFixed(4) && a.y.toFixed(4) === b.y.toFixed(4);
}

/**
 * 경로 텍스트 → 좌표가 확보된 장소 목록 (FR-2).
 * 일부 지명만 실패하면 건너뛰고, 하나도 못 찾을 때만 에러.
 * 도시 이름은 바로 앞뒤 장소가 그 도시 안이면 경유지에서 뺀다 — "부산 서면역에서 전포동까지"에
 * 부산 한가운데가 끼어들어 엉뚱한 동네를 추천하지 않게.
 */
export async function resolveRoutePlaces(
  text: string,
  { extractPlaceNames, geocode }: ResolveDeps,
): Promise<GeoPlace[]> {
  const names = await extractPlaceNames(text);
  if (names.length === 0) {
    throw new RouteResolveError("PLACE_NOT_FOUND");
  }

  // 순차 지오코딩: 각 지명을 직전에 찾은 지점 기준으로 해석 (경로는 이어져 있으므로)
  const places: GeoPlace[] = [];
  /** 문장에 나온 도시 이름. "제주 함덕에서 성산까지"의 성산을 제주에서 찾을 때 쓴다 */
  let area: string | null = null;
  for (const name of names) {
    const previous = places.at(-1);
    const region = toRegion(name);
    const areaWord = name.split(" ")[0];
    if (toRegion(areaWord)) area = areaWord;
    if (region && previous && isInRegion(previous.address, region)) continue;

    // 바로 앞이 도시 이름이면 "부산 서면역"으로 먼저 찾아 보고, 그 도시 안이면 도시를 대신한다
    const city = !region && previous ? toRegion(previous.query) : null;
    if (previous && city) {
      const inside = await geocode(`${previous.query} ${name}`);
      if (inside && isInRegion(inside.address, city)) {
        // 밖으로 나가는 query는 사용자가 적은 그대로 둔다
        places[places.length - 1] = { ...inside, query: name };
        continue;
      }
    }

    const isNear = (p: GeoPlace | null): p is GeoPlace =>
      p !== null && (!previous || distanceKm(previous, p) <= MAX_HOP_KM);
    let place = await geocode(name, previous);
    if (!isNear(place) && previous && area && !region && areaWord !== area) {
      const inArea = await geocode(`${area} ${name}`, previous);
      place = inArea && { ...inArea, query: name };
    }
    if (!isNear(place)) continue;
    if (places.some((p) => samePoint(p, place))) continue;
    places.push(place);
  }

  if (places.length === 0) {
    throw new RouteResolveError("GEOCODE_FAILED");
  }
  return places;
}
