import { describe, expect, test } from "vitest";
import {
  addSavedRoute,
  filterRoutesByVisibility,
  findSameCourse,
  loadSavedRoutes,
  persistSavedRoutes,
  removeKakaoPlaces,
  removeSavedRoute,
  type SavedRoute,
  setSavedRouteVisibility,
  sortRoutesByNewest,
} from "./savedRoutes";

const course = {
  title: "강남역 골목 산책",
  intro: "퇴근길에 만나는...",
  spots: [
    {
      id: "tour-1",
      name: "대림 커피",
      category: "카페",
      description: "조용한 카페",
      address: "서울 영등포구",
    },
  ],
};

function createFakeStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

describe("addSavedRoute", () => {
  test("appends a new route with the given visibility", () => {
    const result = addSavedRoute([], course, "public");

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe(course.title);
    expect(result[0].visibility).toBe("public");
    expect(result[0].id).toBeTruthy();
  });

  test("keeps existing routes and adds the new one after them", () => {
    const existing = addSavedRoute([], course, "private");

    const result = addSavedRoute(existing, course, "public");

    expect(result).toHaveLength(2);
    expect(result[0]).toBe(existing[0]);
    expect(result[1].visibility).toBe("public");
  });
});

describe("setSavedRouteVisibility", () => {
  test("flips the visibility of the matching route", () => {
    const routes = addSavedRoute([], course, "private");

    const result = setSavedRouteVisibility(routes, routes[0].id, "public");

    expect(result[0].visibility).toBe("public");
  });

  test("leaves other routes untouched", () => {
    const routes = addSavedRoute(
      addSavedRoute([], course, "private"),
      course,
      "private",
    );

    const result = setSavedRouteVisibility(routes, routes[0].id, "public");

    expect(result[1].visibility).toBe("private");
  });
});

describe("filterRoutesByVisibility", () => {
  test("returns all routes when filter is 'all'", () => {
    const routes = addSavedRoute(
      addSavedRoute([], course, "public"),
      course,
      "private",
    );

    expect(filterRoutesByVisibility(routes, "all")).toEqual(routes);
  });

  test("returns only public routes when filter is 'public'", () => {
    const routes = addSavedRoute(
      addSavedRoute([], course, "public"),
      course,
      "private",
    );

    const result = filterRoutesByVisibility(routes, "public");

    expect(result).toHaveLength(1);
    expect(result[0].visibility).toBe("public");
  });

  test("returns only private routes when filter is 'private'", () => {
    const routes = addSavedRoute(
      addSavedRoute([], course, "public"),
      course,
      "private",
    );

    const result = filterRoutesByVisibility(routes, "private");

    expect(result).toHaveLength(1);
    expect(result[0].visibility).toBe("private");
  });

  test("returns an empty array when no routes match the filter", () => {
    const routes = addSavedRoute([], course, "public");

    expect(filterRoutesByVisibility(routes, "private")).toEqual([]);
  });
});

describe("sortRoutesByNewest", () => {
  test("orders routes by createdAt descending", () => {
    const routes = [
      { ...course, id: "a", visibility: "public" as const, createdAt: "2026-01-01T00:00:00.000Z" },
      { ...course, id: "b", visibility: "public" as const, createdAt: "2026-03-01T00:00:00.000Z" },
      { ...course, id: "c", visibility: "public" as const, createdAt: "2026-02-01T00:00:00.000Z" },
    ];

    const result = sortRoutesByNewest(routes);

    expect(result.map((r) => r.id)).toEqual(["b", "c", "a"]);
  });

  test("does not mutate the input array", () => {
    const routes = [
      { ...course, id: "a", visibility: "public" as const, createdAt: "2026-01-01T00:00:00.000Z" },
      { ...course, id: "b", visibility: "public" as const, createdAt: "2026-03-01T00:00:00.000Z" },
    ];

    sortRoutesByNewest(routes);

    expect(routes.map((r) => r.id)).toEqual(["a", "b"]);
  });

  test("returns an empty array when given no routes", () => {
    expect(sortRoutesByNewest([])).toEqual([]);
  });
});

describe("loadSavedRoutes", () => {
  test("returns an empty array when nothing is stored", () => {
    const storage = createFakeStorage();

    expect(loadSavedRoutes(storage, "anon-1")).toEqual([]);
  });

  test("returns the routes previously persisted for that anonymousId", () => {
    const storage = createFakeStorage();
    const routes = addSavedRoute([], course, "public");

    persistSavedRoutes(storage, "anon-1", routes);

    expect(loadSavedRoutes(storage, "anon-1")).toEqual(routes);
  });
});

describe("removeKakaoPlaces", () => {
  const legacy: SavedRoute = {
    id: "r1",
    title: "피피커피 산책",
    intro: "피피커피에서 쉬어가요",
    spots: [{ id: "8137", name: "피피커피", category: "카페", description: "피피커피 한 잔", address: "동교로 23" }],
    from: "망원역",
    to: "한강공원",
    signature: "sig",
    visibility: "public",
    createdAt: "2026-11-01T00:00:00.000Z",
  };

  test("erases place details, keeps the spot id and the user's own words", () => {
    const cleaned = removeKakaoPlaces(legacy);
    expect(JSON.stringify(cleaned)).not.toMatch(/피피커피|동교로|sig/);
    expect(cleaned).toMatchObject({ id: "r1", title: "망원역에서 한강공원", visibility: "private" });
    expect(cleaned.spots[0].id).toBe("8137");
    expect(removeKakaoPlaces(cleaned)).toEqual(cleaned);
  });

  test("loading writes the cleaned courses back to the browser", () => {
    const data = new Map([["routes:me", JSON.stringify([legacy])]]);
    const storage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
    loadSavedRoutes(storage, "me");
    expect(data.get("routes:me")).not.toContain("피피커피");
  });
});

test("removeSavedRoute removes only the given course", () => {
  const routes = addSavedRoute(addSavedRoute([], course, "private"), course, "public");
  expect(removeSavedRoute(routes, routes[0].id)).toEqual([routes[1]]);
});

test("findSameCourse recognises a trip already saved, but not one with other places", () => {
  const trip = {
    title: "애월 산책",
    intro: "",
    spots: [{ id: "tour-1", name: "a", category: "카페", description: "", address: "" }],
  };
  const saved = addSavedRoute([], trip, "private");
  expect(findSameCourse(saved, trip)?.id).toBe(saved[0].id);
  expect(findSameCourse(saved, { ...trip, spots: [{ ...trip.spots[0], id: "tour-2" }] })).toBeUndefined();
});
