import { describe, expect, test, vi } from "vitest";
import {
  buildSpots,
  pickAnchors,
  templateCourseText,
  type SearchNearby,
} from "./buildCourse";
import type { GeoPlace } from "./kakao";
import type { Candidate } from "./curateSpots";

function place(query: string, x = 127, y = 37.5): GeoPlace {
  return { query, name: query, address: "", x, y };
}

describe("pickAnchors", () => {
  test("keeps up to 3 anchors: first, middle, last", () => {
    const places = ["a", "b", "c", "d", "e"].map((q) => place(q));
    expect(pickAnchors(places).map((p) => p.query)).toEqual(["a", "c", "e"]);
  });

  test("returns all when 3 or fewer", () => {
    expect(pickAnchors([place("a"), place("b")])).toHaveLength(2);
  });
});

describe("templateCourseText", () => {
  test("names the route from first to last place", () => {
    const { title, intro } = templateCourseText([place("망원동"), place("망원한강공원")]);
    expect(title).toBe("망원동에서 망원한강공원까지, 하루 여행");
    expect(intro).toContain("망원동");
  });

  test("uses a single-place title when there is only one place", () => {
    expect(templateCourseText([place("서울숲")]).title).toBe("서울숲, 하루 여행");
    const { title, intro } = templateCourseText([place("서울숲")], { companion: "friend", tastes: ["cafe"] });
    expect(title).toBe("친구와 서울숲, 하루 여행");
    expect(intro).toContain("카페 위주");
  });
});

function candidates(n: number, anchorIndex = 0): Candidate[] {
  const keys = ["cafe", "food", "park", "attraction", "culture"];
  return Array.from({ length: n }, (_, i) => ({
    id: `${anchorIndex}-${i}`,
    name: `장소${i}`,
    sourceKey: keys[i % keys.length],
    categoryDetail: "카페",
    address: "서울 어딘가",
    anchorIndex,
  }));
}

describe("buildSpots", () => {
  test("searches once at the first radius when enough spots are found", async () => {
    const search = vi.fn<SearchNearby>(async () => candidates(5));

    const spots = await buildSpots([place("강남역")], 3, { search });

    expect(spots).toHaveLength(3);
    expect(search).toHaveBeenCalledTimes(1);
    expect(search.mock.calls[0][1]).toBe(500);
  });

  test("expands the radius when there are not enough spots", async () => {
    const search = vi
      .fn()
      .mockResolvedValueOnce(candidates(1))
      .mockResolvedValueOnce(candidates(2))
      .mockResolvedValueOnce(candidates(5));

    const spots = await buildSpots([place("시골역")], 3, { search });

    expect(search.mock.calls.map((c) => c[1])).toEqual([500, 1000, 2000]);
    expect(spots).toHaveLength(3);
  });

  test("widens the search when the nearby spots are all the same kind", async () => {
    const food = candidates(5).map((c) => ({ ...c, sourceKey: "food" }));
    const far = ["cafe", "park", "culture"].map((sourceKey) => ({ ...food[0], id: sourceKey, sourceKey }));
    const search = vi.fn().mockResolvedValueOnce(food).mockResolvedValueOnce([...far, ...food]);

    const spots = await buildSpots([place("노원역")], 5, { search });

    expect(search).toHaveBeenCalledTimes(2);
    expect(new Set(spots.map((s) => s.category)).size).toBe(4);
  });

  test("returns what it has after the largest radius", async () => {
    const search = vi.fn(async () => candidates(2));

    const spots = await buildSpots([place("시골역")], 5, { search });

    expect(spots).toHaveLength(2);
    expect(search).toHaveBeenCalledTimes(3);
  });

  test("widens the search until every route point has a candidate", async () => {
    const search = vi
      .fn()
      .mockResolvedValueOnce(candidates(5, 1))
      .mockResolvedValueOnce([...candidates(2, 0), ...candidates(5, 1)]);

    const spots = await buildSpots([place("애월"), place("협재")], 5, { search });

    expect(search).toHaveBeenCalledTimes(2);
    expect(spots.some((s) => s.id.startsWith("0-"))).toBe(true);
  });

  test("widens the search until the chosen taste is filled", async () => {
    const parks = candidates(2).map((c, i) => ({ ...c, id: `p${i}`, sourceKey: "park" }));
    const search = vi.fn().mockResolvedValueOnce(candidates(5)).mockResolvedValueOnce(parks);

    const spots = await buildSpots([place("양재천")], 5, { search, tastes: ["park"] });

    expect(search).toHaveBeenCalledTimes(2);
    expect(spots.filter((s) => s.category === "공원")).toHaveLength(2);
  });

  test("keeps the named destination, but not a named cafe", async () => {
    const [cafe, garden] = candidates(2);
    const found = [
      { ...cafe, name: "동네카페", sourceKey: "cafe" },
      { ...garden, name: "국가정원", sourceKey: "park" },
    ];
    const spots = await buildSpots([place("동네카페"), place("국가정원")], 5, { search: async () => found });
    expect(spots.map((s) => s.name)).toEqual(["국가정원"]);
  });

  test("offers different places when some were already shown", async () => {
    const search = vi.fn(async () => [...candidates(5), ...candidates(5).map((c) => ({ ...c, id: `new-${c.id}` }))]);

    const spots = await buildSpots([place("강남역")], 5, { search, seen: candidates(5).map((c) => c.id) });

    expect(spots.every((s) => s.id.startsWith("new-"))).toBe(true);
    expect(search).toHaveBeenCalledTimes(1);
  });

  test("widens the radius for unseen places, then falls back to seen ones", async () => {
    const search = vi.fn(async () => candidates(5));

    const spots = await buildSpots([place("시골역")], 5, { search, seen: ["0-0", "0-1"] });

    expect(search).toHaveBeenCalledTimes(3);
    expect(spots).toHaveLength(5);
  });

  test("keeps the photo when the place has one", async () => {
    const photo = { url: "https://a/b.jpg", source: "tourapi" as const, credit: "한국관광공사", canExport: true };
    const search = vi.fn(async () => candidates(1).map((c) => ({ ...c, photo })));

    expect((await buildSpots([place("강남역")], 1, { search }))[0].photo).toEqual(photo);
  });

  test("maps spots to the result schema with a template description", async () => {
    const search = vi.fn(async () => candidates(3));

    const [spot] = await buildSpots([place("강남역")], 1, { search });

    expect(spot).toEqual({
      id: "0-0",
      name: "장소0",
      category: "카페",
      description: "강남역 근처의 카페.",
      address: "서울 어딘가",
    });
  });
});
