import { templateCourseText, type RoutePoint, type Spot } from "./buildCourse";
import { companionLabel, tasteLabels, type Trip } from "@/lib/trip";
import {
  chatCompletion,
  parseJsonFromLlm,
  UpstreamError,
  type ChatMessage,
  type ChatOptions,
} from "./llm";

const MAX_TITLE = 40;
const MAX_INTRO = 200;
const MAX_SPOT_DESCRIPTION = 120;

export type GeneratedCourseText = {
  title: string;
  intro: string;
  /** spot id → 설명. 빠진 스팟은 템플릿 설명 유지 */
  descriptions: Record<string, string>;
};

export type Course = { title: string; intro: string; spots: Spot[] };

/**
 * 짧게 유지할 것: ernie(1순위, 추론 필수)는 규칙이 많을수록 추론이 길어진다.
 * 2026-11-13 측정 — 규칙·예시가 많은 버전: 추론 ~2,000토큰·9.6초 / 이 버전: 430~715토큰·4~4.6초 (품질 동등).
 */
const SYSTEM_PROMPT = `국내 여행 패키지의 상품 이름, 소개, 장소 설명을 쓴다.

- 따뜻하고 담백한 "~해요"체. 장소가 하는 일을 설명하지 말고 들르는 순간의 느낌을 그린다.
- 제목 20자 이내(경로 나열 금지), 소개 1~2문장, 장소 설명 1문장(40자 이내). 설명마다 표현을 다르게.
- 사실은 주어진 이름·카테고리·주소·hint에서만 가져온다. hint에 없는 메뉴·가격·영업시간·평점·역사를 지어내지 말고, 가게 이름으로 메뉴를 짐작하지 않는다.
- 설명마다 hint에 있는 그 장소만의 특징을 하나 담는다. 어느 가게에나 맞는 말은 쓰지 않는다.
- "OO은 ~이에요"처럼 장소를 정의하는 문장 대신, 그곳에서 하는 일을 "~해요"로 끝맺는다("~니다" 금지).
- 말투 예(베끼지 말 것): hint "1903년에 세운 하얀 등대" → "120년 넘게 바다를 지킨 하얀 등대 아래에서 잠시 쉬어요."

JSON만 출력: {"title": "...", "intro": "...", "spots": [{"id": "<주어진 id>", "description": "..."}]}`;

export function buildCourseTextMessages(places: RoutePoint[], spots: Spot[], trip?: Trip): ChatMessage[] {
  const route = places.map((p) => p.query).join(" → ");
  const spotLines = spots
    .map((s) =>
      JSON.stringify({ id: s.id, name: s.name, category: s.category, hint: s.description, address: s.address }),
    )
    .join("\n");

  const wishes = [trip?.nights ? "1박 2일" : "당일", companionLabel(trip?.companion), ...tasteLabels(trip?.tastes)].filter(Boolean).join(", ");

  return [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: `여행지: ${route}${wishes && `\n여행 조건(분위기 참고): ${wishes}`}\n\n장소 ${spots.length}곳 — 조건과 상관없이 모두 설명할 것:\n${spotLines}` },
  ];
}

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/\s+/g, " ").trim();
  return text && text.length <= max ? text : null;
}

/** LLM 응답 검증. 제목·소개가 쓸 만하지 않으면 null (→ 전부 템플릿) */
export function parseCourseText(raw: string, spots: Spot[]): GeneratedCourseText | null {
  const data = parseJsonFromLlm(raw) as
    | { title?: unknown; intro?: unknown; spots?: unknown }
    | null;
  if (!data || typeof data !== "object") return null;

  const title = cleanText(data.title, MAX_TITLE);
  const intro = cleanText(data.intro, MAX_INTRO);
  if (!title || !intro) return null;

  const knownIds = new Set(spots.map((s) => s.id));
  const descriptions: Record<string, string> = {};
  if (Array.isArray(data.spots)) {
    for (const item of data.spots as Array<{ id?: unknown; description?: unknown }>) {
      const id = typeof item?.id === "string" ? item.id : null;
      const description = cleanText(item?.description, MAX_SPOT_DESCRIPTION);
      if (id && knownIds.has(id) && description) descriptions[id] = description;
    }
  }
  return { title, intro, descriptions };
}

/** 생성 결과를 코스에 입히고, 빠진 부분은 템플릿으로 채운다 */
export function composeCourse(
  places: RoutePoint[],
  spots: Spot[],
  generated: GeneratedCourseText | null,
  trip?: Trip,
): Course {
  if (!generated) return { ...templateCourseText(places, trip), spots };
  return {
    title: generated.title,
    intro: generated.intro,
    spots: spots.map((spot) => ({
      ...spot,
      description: generated.descriptions[spot.id] ?? spot.description,
    })),
  };
}

/** LLM으로 코스 텍스트 생성 (FR-4). 응답이 형식에 안 맞으면 UpstreamError — 캐시되지 않게 */
export async function generateCourseText(
  places: RoutePoint[],
  spots: Spot[],
  options: ChatOptions,
  trip?: Trip,
): Promise<GeneratedCourseText> {
  const content = await chatCompletion(buildCourseTextMessages(places, spots, trip), options);
  const parsed = parseCourseText(content, spots);
  if (!parsed) throw new UpstreamError("course text response was not usable");
  return parsed;
}

/** LLM이 안 되면(한도·장애·형식 오류) 템플릿 문구로 코스를 완성한다 — 생성 자체는 실패시키지 않음 */
export async function writeCourseWithFallback(
  places: RoutePoint[],
  spots: Spot[],
  generate: (places: RoutePoint[], spots: Spot[], trip?: Trip) => Promise<GeneratedCourseText>,
  trip?: Trip,
): Promise<Course> {
  try {
    return composeCourse(places, spots, await generate(places, spots, trip), trip);
  } catch (error) {
    if (!(error instanceof UpstreamError)) throw error;
    console.warn("[course-text] LLM unavailable, using template:", error.message);
    return composeCourse(places, spots, null, trip);
  }
}
