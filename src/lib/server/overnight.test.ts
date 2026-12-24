import { describe, expect, test, vi } from "vitest";
import type { Candidate } from "./curateSpots";
import type { GeoPlace } from "./kakao";
import { buildOvernight, planDay } from "./overnight";

const place = (name: string): GeoPlace => ({ query: name, name, address: "", x: 127, y: 37 });
const make = (id: string, sourceKey: string, anchorIndex = 0): Candidate => ({
  id, name: id, sourceKey, categoryDetail: "곳", address: "", lat: 37, lng: 127, anchorIndex,
});
const kinds = ["cafe", "food", "park", "attraction", "culture"];
const many = (prefix: string) => kinds.flatMap((k) => [1, 2, 3].map((n) => make(`${prefix}-${k}${n}`, k)));

describe("planDay", () => {
  test("always leaves room for a meal", () => {
    for (const tastes of [[], ["park"], ["food"], ["cafe", "culture"], kinds]) {
      for (const day of [0, 1] as const) {
        expect(planDay(tastes, day)).toHaveLength(4);
        expect(planDay(tastes, day)).toContain("food");
      }
    }
    expect(planDay(["park"], 0)).toEqual(["park", "food", "park", "cafe"]);
  });
});

describe("buildOvernight", () => {
  const lodging = [make("stay1", "lodging"), make("stay2", "lodging")];

  test("puts a stay between two different days", async () => {
    const spots = await buildOvernight([place("전주")], {
      search: async () => many("a"),
      searchLodging: async () => lodging,
      seen: ["stay1"],
    });
    expect(spots).toHaveLength(9);
    expect(spots?.[4]).toMatchObject({ id: "stay2", category: "숙소" });
    expect(new Set(spots?.map((s) => s.id)).size).toBe(9);
    expect(spots?.slice(5).some((s) => s.category === "식당")).toBe(true);
  });

  test("visits the first place on day one and the last on day two", async () => {
    const search = vi.fn(async (anchors: GeoPlace[]) => many(anchors[0].query));
    const spots = await buildOvernight([place("애월"), place("협재")], { search, searchLodging: async () => lodging, seen: [] });
    expect(spots?.slice(0, 4).every((s) => s.id.startsWith("애월"))).toBe(true);
    expect(spots?.slice(5).every((s) => s.id.startsWith("협재"))).toBe(true);
  });

  test("is null without a stay or enough places", async () => {
    const search = async () => many("a");
    expect(await buildOvernight([place("섬")], { search, searchLodging: async () => [], seen: [] })).toBeNull();
    expect(
      await buildOvernight([place("섬")], { search: async () => [make("a", "cafe")], searchLodging: async () => lodging, seen: [] }),
    ).toBeNull();
  });
});
