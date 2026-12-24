import { describe, expect, test, vi } from "vitest";
import type { Candidate } from "./curateSpots";
import { swapSpot } from "./swapSpot";

const spot = (id: string, category: string) => ({
  id, name: `가게${id}`, category, description: "설명", address: "서울", lat: 37.5, lng: 127,
});
const candidate = (id: string, sourceKey: string): Candidate => ({
  id, name: `가게${id}`, sourceKey, categoryDetail: "카페", address: "서울", lat: 37.51, lng: 127, anchorIndex: 0,
});
const course = { title: "성수, 하루 여행", intro: "좋은 하루", from: "성수", to: "한 바퀴", spots: [spot("1", "카페"), spot("2", "식당")] };
const deps = (...found: Candidate[]) => ({
  search: vi.fn(async () => found),
  searchLodging: vi.fn(async () => [candidate("9", "lodging")]),
  describe: vi.fn(async (s: ReturnType<typeof spot>) => ({ ...s, description: "소개" })) as never,
});

describe("swapSpot", () => {
  test("replaces only that place, same kind first, skipping shown ones", async () => {
    const d = deps(candidate("2", "cafe"), candidate("3", "cafe"), candidate("4", "food"), candidate("5", "cafe"));
    const result = await swapSpot(course, "1", ["3"], d);
    expect(result?.spots.map((s) => s.id)).toEqual(["5", "2"]);
    expect(result?.spots[0]).toMatchObject({ category: "카페", description: "소개" });
    expect(result?.intro).toBe("좋은 하루");
  });

  test("falls back to another kind, then gives up", async () => {
    expect((await swapSpot(course, "1", [], deps(candidate("4", "food"))))?.spots[0].id).toBe("4");
    expect(await swapSpot(course, "1", ["4"], deps(candidate("4", "food")))).toBeNull();
    expect(await swapSpot(course, "없음", [], deps(candidate("4", "food")))).toBeNull();
  });

  test("swaps a stay for another stay", async () => {
    const stay = { ...course, spots: [...course.spots, spot("8", "숙소")] };
    const result = await swapSpot(stay, "8", [], deps(candidate("4", "food")));
    expect(result?.spots[2]).toMatchObject({ id: "9", category: "숙소" });
  });

  test("drops text that mentions the removed place", async () => {
    const result = await swapSpot({ ...course, intro: "가게1에서 시작해요" }, "1", [], deps(candidate("5", "cafe")));
    expect(result?.intro).not.toContain("가게1");
    expect(result?.title).toBe("성수, 하루 여행");
  });
});
