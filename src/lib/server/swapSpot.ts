import { LODGING } from "@/lib/course";
import type { SearchLodging } from "./overnight";
import { SEARCH_RADII_M, templateCourseText, toSpot, type SearchNearby, type Spot } from "./buildCourse";
import type { SignableCourse } from "./courseSignature";
import { SPOT_SOURCES } from "./curateSpots";

type Deps = { search: SearchNearby; searchLodging: SearchLodging; describe: (spot: Spot) => Promise<Spot> };

/**
 * 장소 하나를 그 자리에서 가까운 다른 곳으로 바꾼다. 같은 종류를 먼저 찾고, 없으면 다른 종류에서 고른다.
 * 바꿀 곳이 없으면 null.
 */
export async function swapSpot(
  course: SignableCourse,
  spotId: unknown,
  seen: string[],
  { search, searchLodging, describe }: Deps,
): Promise<SignableCourse | null> {
  const old = course.spots.find((s) => s.id === spotId);
  if (!old || old.lat === undefined || old.lng === undefined) return null;

  const used = new Set([...seen, ...course.spots.map((s) => s.id)]);
  const names = new Set([course.from, course.to, ...course.spots.map((s) => s.name)]);
  const kind = SPOT_SOURCES.find((s) => s.label === old.category)?.key;
  const anchor = { query: old.name, name: old.name, address: old.address, x: old.lng, y: old.lat };

  const isLodging = old.category === LODGING;
  const near = isLodging
    ? await searchLodging(anchor)
    : await search([anchor], SEARCH_RADII_M[SEARCH_RADII_M.length - 1]);
  const found = near.filter(
    (c) => !used.has(c.id) && !names.has(c.name),
  );
  const pick = found.find((c) => c.sourceKey === kind) ?? found[0];
  if (!pick) return null;

  const next = await describe({ ...toSpot(pick, [anchor]), ...(isLodging && { category: LODGING }) });
  const swapped = { ...course, spots: course.spots.map((s) => (s === old ? next : s)) };
  // AI가 쓴 제목·소개에 빠진 장소 이름이 남지 않게 기본 문구로 바꾼다
  if (`${course.title} ${course.intro}`.includes(old.name)) {
    const ends = [course.from, course.to].filter((q): q is string => Boolean(q) && q !== "한 바퀴");
    Object.assign(swapped, templateCourseText((ends.length > 0 ? ends : [next.name]).map((query) => ({ query })), course.trip));
  }
  return swapped;
}
