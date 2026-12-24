import { isValidRouteInput } from "@/app/validateRouteInput";
import { LODGING, TOUR_ID_PREFIX, type CourseMeta } from "@/lib/course";
import { pickScene } from "@/lib/scenes";
import { parseTrip, type Trip } from "@/lib/trip";
import type { RoutePoint, Spot } from "@/lib/server/buildCourse";
import type { Course } from "@/lib/server/courseText";
import type { GeoPlace } from "@/lib/server/kakao";
import { UpstreamError } from "@/lib/server/llm";
import { RouteResolveError } from "@/lib/server/resolveRoutePlaces";

/** 등급과 상관없이 모두 보여준다 (2026-12-23 결정: 가려진 칸이 있으면 여행 상품으로 보이지 않아서) */
export const SPOT_COUNT = 5;
/** 1박 2일: 하루 4곳씩과 숙소 */
export const OVERNIGHT_SPOT_COUNT = 9;

export type GenerateDeps = {
  resolvePlaces: (text: string) => Promise<GeoPlace[]>;
  /** `seen`: 이미 보여준 스팟 id — 되도록 다른 곳을 고른다 */
  buildSpots: (places: GeoPlace[], count: number, seen: string[], trip?: Trip) => Promise<Spot[]>;
  /** 제목·소개·스팟 설명 작성 (FR-4). LLM 실패 시 템플릿으로 채우므로 보통 throw하지 않음 */
  writeCourse: (places: RoutePoint[], spots: Spot[], trip?: Trip) => Promise<Course>;
  /** 갤러리 게시용 서버 서명 (FR-8). 서명 키가 없으면 undefined — 생성은 계속 동작 */
  sign: (course: Course & CourseMeta) => string | undefined;
};

/** 역명판(출발 → 도착)과 풍경 그림. 지명이 하나면 도착 대신 "한 바퀴" */
export function courseMeta(text: string, places: RoutePoint[]): Required<Omit<CourseMeta, "trip">> {
  const from = places[0].query;
  const to = places.length > 1 ? places[places.length - 1].query : "한 바퀴";
  return { from, to, scene: pickScene(text) };
}

export type GenerateErrorCode =
  | "INVALID_INPUT"
  | "PLACE_NOT_FOUND"
  | "GEOCODE_FAILED"
  | "NO_NEARBY_SPOTS"
  | "UPSTREAM_ERROR";

const MAX_SEEN = 100;

export function toSeenIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((id): id is string => typeof id === "string" && id.startsWith(TOUR_ID_PREFIX) && id.length <= 64)
    .slice(-MAX_SEEN);
}

function errorResponse(code: GenerateErrorCode, status: number) {
  return Response.json({ error: code }, { status });
}

/**
 * POST /api/routes/generate
 * 경로 텍스트 → 지명 추출 + 지오코딩(FR-2) → 주변 장소 큐레이션(FR-3) → 코스 텍스트 생성(FR-4).
 */
export function createGenerateHandler({
  resolvePlaces,
  buildSpots,
  writeCourse,
  sign,
}: GenerateDeps) {
  return async function POST(request: Request): Promise<Response> {
    const body = await request.json().catch(() => null);
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (!isValidRouteInput(text)) {
      return errorResponse("INVALID_INPUT", 400);
    }
    const asked = parseTrip(body?.trip);

    try {
      const places = await resolvePlaces(text);
      const spots = await buildSpots(places, SPOT_COUNT, toSeenIds(body?.seen), asked);
      if (spots.length === 0) {
        return errorResponse("NO_NEARBY_SPOTS", 422);
      }

      // 근처에 숙소가 없으면 당일 여행으로 만들고 화면에서 알린다
      const dayTripOnly = asked?.nights === 1 && !spots.some((s) => s.category === LODGING);
      const trip = dayTripOnly ? parseTrip({ ...asked, nights: undefined }) : asked;

      // 카카오가 준 이름·주소·좌표는 LLM, 캐시, 응답 어디에도 넣지 않는다
      const names = places.map(({ query }) => ({ query }));
      const course = {
        ...(await writeCourse(names, spots, trip)),
        ...courseMeta(text, names),
        ...(trip && { trip }),
      };

      return Response.json({
        ...course,
        signature: sign(course),
        requestedSpotCount: trip?.nights ? OVERNIGHT_SPOT_COUNT : SPOT_COUNT,
        ...(dayTripOnly && { dayTripOnly }),
      });
    } catch (error) {
      if (error instanceof RouteResolveError) {
        return errorResponse(error.code, 422);
      }
      console.error("[generate] upstream failure", error);
      return errorResponse(
        "UPSTREAM_ERROR",
        error instanceof UpstreamError ? 502 : 500,
      );
    }
  };
}
