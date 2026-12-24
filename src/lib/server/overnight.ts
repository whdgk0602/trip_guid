import { LODGING, type Spot } from "@/lib/course";
import { buildSpots, toSpot, type SearchNearby } from "./buildCourse";
import type { Candidate } from "./curateSpots";
import type { GeoPlace } from "./kakao";

export const DAY_SPOT_COUNT = 4;
/** 하루에 이만큼도 못 채우면 1박 2일로 만들지 않는다 */
const MIN_DAY_SPOTS = 2;

export type SearchLodging = (at: { x: number; y: number }) => Promise<Candidate[]>;

/** 하루 4곳의 자리. 취향이 여럿이면 두 날에 나누고, 식당은 날마다 한 곳 이상 넣는다 */
export function planDay(tastes: string[], day: 0 | 1): string[] {
  const liked = tastes.length > 1 ? tastes.filter((_, i) => i % 2 === day) : tastes;
  const twice = liked.length === 1 ? liked : [];
  const rest = ["cafe", "attraction", "park", "culture"].filter((k) => !liked.includes(k));
  return [...liked, ...(liked.includes("food") ? [] : ["food"]), ...twice, ...rest].slice(0, DAY_SPOT_COUNT);
}

/**
 * 첫째 날 4곳, 숙소, 둘째 날 4곳을 순서대로. 숙소가 없거나 장소가 모자라면 null (→ 당일 여행).
 * 지명이 여럿이면 앞쪽은 첫째 날, 뒤쪽은 둘째 날에 둘러본다.
 */
export async function buildOvernight(
  places: GeoPlace[],
  { search, searchLodging, seen, tastes = [] }: {
    search: SearchNearby;
    searchLodging: SearchLodging;
    seen: string[];
    tastes?: string[];
  },
): Promise<Spot[] | null> {
  const half = Math.ceil(places.length / 2);
  const [day1, day2] = places.length > 1 ? [places.slice(0, half), places.slice(half)] : [places, places];

  const first = await buildSpots(day1, DAY_SPOT_COUNT, { search, seen, plan: planDay(tastes, 0) });
  const used = new Set(first.map((s) => s.id));
  const second = (
    await buildSpots(day2, DAY_SPOT_COUNT, { search, seen: [...seen, ...used], plan: planDay(tastes, 1) })
  ).filter((s) => !used.has(s.id));
  if (first.length < MIN_DAY_SPOTS || second.length < MIN_DAY_SPOTS) return null;

  const last = first[first.length - 1];
  const base = day1[day1.length - 1];
  const at = last.lat !== undefined && last.lng !== undefined ? { x: last.lng, y: last.lat } : base;
  const found = await searchLodging(at);
  const lodging = found.find((c) => !seen.includes(c.id)) ?? found[0];
  if (!lodging) return null;

  const spot = { ...toSpot(lodging, [{ ...base, query: last.name }]), category: LODGING };
  return [...first, spot, ...second];
}
