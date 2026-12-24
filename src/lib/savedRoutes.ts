import { isTourSpot, type CourseMeta, type Spot } from "./course";

export type Course = CourseMeta & {
  title: string;
  intro: string;
  spots: Spot[];
  /** 생성 API의 서버 서명 — 갤러리 게시에 필요 (서명 도입 전 저장분에는 없음) */
  signature?: string;
};

export type Visibility = "public" | "private";

export type SavedRoute = Course & {
  id: string;
  visibility: Visibility;
  createdAt: string;
};

type RoutesStorage = Pick<Storage, "getItem" | "setItem">;

function savedRoutesKey(anonymousId: string): string {
  return `routes:${anonymousId}`;
}

export function addSavedRoute(
  routes: SavedRoute[],
  course: Course,
  visibility: Visibility,
): SavedRoute[] {
  const newRoute: SavedRoute = {
    ...course,
    id: crypto.randomUUID(),
    visibility,
    createdAt: new Date().toISOString(),
  };
  return [...routes, newRoute];
}

/** 이미 담은 같은 코스 (제목과 장소가 모두 같은 것) */
export function findSameCourse(routes: SavedRoute[], course: Course): SavedRoute | undefined {
  const key = (c: Course) => JSON.stringify([c.title, c.spots.map((s) => s.id)]);
  return routes.find((route) => key(route) === key(course));
}

export function setSavedRouteVisibility(
  routes: SavedRoute[],
  id: string,
  visibility: Visibility,
): SavedRoute[] {
  return routes.map((route) =>
    route.id === id ? { ...route, visibility } : route,
  );
}

export function removeSavedRoute(routes: SavedRoute[], id: string): SavedRoute[] {
  return routes.filter((route) => route.id !== id);
}

export type VisibilityFilter = "all" | Visibility;

export function filterRoutesByVisibility(
  routes: SavedRoute[],
  filter: VisibilityFilter,
): SavedRoute[] {
  if (filter === "all") {
    return routes;
  }
  return routes.filter((route) => route.visibility === filter);
}

export function sortRoutesByNewest(routes: SavedRoute[]): SavedRoute[] {
  return [...routes].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

/**
 * 2026-12-23 이전에 저장한 코스에는 카카오 장소 정보가 들어 있어 보관할 수 없다.
 * 장소 이름·주소와 그것으로 쓴 문구를 지우고, 스팟 id(체크인 메모·사진과 이어짐)와
 * 사용자가 적은 출발·도착만 남긴다. 서명도 지워 갤러리에 다시 올라가지 않는다.
 */
export function removeKakaoPlaces(route: SavedRoute): SavedRoute {
  if (route.spots.every(isTourSpot)) return route;
  const { id, from, to, scene, createdAt } = route;
  return {
    title: from && to ? `${from}에서 ${to}` : "예전에 저장한 코스",
    intro: "장소 정보의 이용 조건이 바뀌어 예전 장소 이름과 주소를 지웠어요. 남긴 메모와 사진은 그대로예요.",
    spots: route.spots.map((s, i) => ({
      id: s.id,
      name: `장소 ${i + 1}`,
      category: s.category,
      description: "",
      address: "",
    })),
    from,
    to,
    scene,
    id,
    visibility: "private",
    createdAt,
  };
}

export function loadSavedRoutes(
  storage: Pick<RoutesStorage, "getItem"> & Partial<RoutesStorage>,
  anonymousId: string,
): SavedRoute[] {
  const raw = storage.getItem(savedRoutesKey(anonymousId));
  if (!raw) {
    return [];
  }
  const routes = (JSON.parse(raw) as SavedRoute[]).map(removeKakaoPlaces);
  const cleaned = JSON.stringify(routes);
  if (cleaned !== raw) storage.setItem?.(savedRoutesKey(anonymousId), cleaned);
  return routes;
}

export function persistSavedRoutes(
  storage: Pick<RoutesStorage, "setItem">,
  anonymousId: string,
  routes: SavedRoute[],
): void {
  storage.setItem(savedRoutesKey(anonymousId), JSON.stringify(routes));
}
