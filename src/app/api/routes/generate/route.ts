import { unstable_cache } from "next/cache";
import { buildSpots, type RoutePoint, type Spot } from "@/lib/server/buildCourse";
import { signCourse } from "@/lib/server/courseSignature";
import {
  composeCourse,
  generateCourseText,
  writeCourseWithFallback,
  type Course,
} from "@/lib/server/courseText";
import { extractPlaceNames, extractWithFallback } from "@/lib/server/extractPlaceNames";
import { geocodePlace } from "@/lib/server/kakao";
import { parseModelList, UpstreamError } from "@/lib/server/llm";
import { resolveRoutePlaces } from "@/lib/server/resolveRoutePlaces";
import { joinSplitNames, plainPlaceNames, ruleBasedPlaceNames } from "@/lib/server/ruleBasedPlaceNames";
import { describeSpot } from "@/lib/server/tourCache";
import type { Trip } from "@/lib/trip";
import { buildOvernight } from "@/lib/server/overnight";
import { createTourSearch, searchLodging } from "@/lib/server/tourapi";
import { createGenerateHandler } from "./handler";

const EXTRACT_CACHE_SECONDS = 60 * 60 * 24 * 30;
/**
 * LLM 단계별 시간 예산. 넘기면 규칙 기반 추출 / 템플릿 문구로 마무리해 응답 시간을 묶는다
 * (무료 모델 폴백이 순서대로 느려지면 최악 1분 가까이 걸리던 문제 — 2026-11-13 운영 22초 측정).
 */
const EXTRACT_BUDGET_MS = 8_000;
const COURSE_TEXT_BUDGET_MS = 10_000;
/** 1박 2일은 쓸 장소가 9곳이라 더 기다린다 */
const OVERNIGHT_TEXT_BUDGET_MS = 16_000;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new UpstreamError(`missing env ${name}`);
  return value;
}

/**
 * 같은 경로 문장의 LLM 지명 추출 결과를 30일간 재사용 (NFR-5).
 * OpenRouter 무료 한도(계정당 일일 요청 수)를 아끼기 위함 — 결과는 Next.js 캐시에 저장돼
 * 요청·배포를 넘어 유지되고, 실패(throw)는 캐시되지 않는다.
 * 키 문자열("v1")은 프롬프트를 바꿀 때 올려서 이전 결과를 무효화.
 */
const cachedLlmExtract = unstable_cache(
  async (normalizedText: string) =>
    extractPlaceNames(normalizedText, {
      apiKey: requireEnv("OPENROUTER_API_KEY"),
      models: parseModelList(requireEnv("OPENROUTER_MODEL")),
      budgetMs: EXTRACT_BUDGET_MS,
    }),
  ["extract-place-names-v1"],
  { revalidate: EXTRACT_CACHE_SECONDS },
);

/**
 * 같은 경로·같은 스팟 조합의 코스 텍스트 재사용 (NFR-5). 인자(places, spots)가 캐시 키에 포함되고,
 * 형식이 안 맞는 응답은 generateCourseText가 throw하므로 캐시되지 않는다.
 * 인자에 카카오 응답이 섞이면 캐시에 저장되므로 지명(query)만 받는다.
 * 프롬프트를 바꾸면 키 버전을 올릴 것 (v9: 1박 2일, 2026-12-24).
 */
const cachedCourseText = unstable_cache(
  async (places: RoutePoint[], spots: Spot[], trip?: Trip) =>
    generateCourseText(places, spots, {
      apiKey: requireEnv("OPENROUTER_API_KEY"),
      models: parseModelList(requireEnv("OPENROUTER_MODEL")),
      maxTokens: trip?.nights ? 1400 : 800,
      // ernie(1순위) 정상 응답이 ~6초 — 모델당 10초, 단계 전체도 10초를 넘기면 템플릿 문구로
      timeoutMs: trip?.nights ? OVERNIGHT_TEXT_BUDGET_MS : 10_000,
      budgetMs: trip?.nights ? OVERNIGHT_TEXT_BUDGET_MS : COURSE_TEXT_BUDGET_MS,
    }, trip),
  ["course-text-v9"],
  { revalidate: EXTRACT_CACHE_SECONDS },
);

function writeCourse(places: RoutePoint[], spots: Spot[], trip?: Trip): Promise<Course> {
  if (!process.env.OPENROUTER_API_KEY) {
    return Promise.resolve(composeCourse(places, spots, null, trip));
  }
  return writeCourseWithFallback(places, spots, cachedCourseText, trip);
}

function extract(text: string): Promise<string[]> {
  const normalized = joinSplitNames(text.replace(/\s+/g, " ").trim());
  const plain = plainPlaceNames(normalized);
  if (plain) return Promise.resolve(plain);
  // 키가 없으면(로컬에서 의도적으로 비운 경우 등) LLM을 건너뛰고 규칙 기반만 사용
  if (!process.env.OPENROUTER_API_KEY) {
    return Promise.resolve(ruleBasedPlaceNames(normalized));
  }
  return extractWithFallback(normalized, cachedLlmExtract, ruleBasedPlaceNames);
}

export const POST = createGenerateHandler({
  resolvePlaces: (text) => {
    const kakao = { apiKey: requireEnv("KAKAO_REST_API_KEY") };
    return resolveRoutePlaces(text, {
      extractPlaceNames: extract,
      geocode: (name, near) => geocodePlace(name, kakao, near),
    });
  },
  buildSpots: async (places, count, seen, trip) => {
    const search = createTourSearch({ apiKey: requireEnv("TOURAPI_KEY") });
    const overnight = trip?.nights
      ? await buildOvernight(places, {
          search,
          searchLodging: (at) => searchLodging(at, { apiKey: requireEnv("TOURAPI_KEY") }),
          seen,
          tastes: trip.tastes,
        })
      : null;
    const spots = overnight ?? (await buildSpots(places, count, { search, seen, tastes: trip?.tastes }));
    return Promise.all(spots.map(describeSpot));
  },
  writeCourse,
  sign: (course) => {
    const secret = process.env.GALLERY_SIGNING_SECRET;
    return secret ? signCourse(course, secret) : undefined;
  },
});
