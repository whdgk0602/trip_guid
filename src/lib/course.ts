/** 화면·공유 카드가 함께 쓰는 코스 타입 (디자인 전달물의 lib/types.ts를 기존 데이터에 맞춤) */

import type { Trip } from "./trip";

export type Category = "카페" | "식당" | "공원" | "명소" | "문화" | "숙소";

const CATEGORIES: readonly string[] = ["카페", "식당", "공원", "명소", "문화", "숙소"];

/** 1박 2일의 첫째 날과 둘째 날 사이에 들어가는 스팟의 카테고리 */
export const LODGING = "숙소";

/** 저장된 문자열 → 표시용 카테고리. 예전 저장분의 "볼거리"는 "명소"로 본다 */
export function toCategory(value: string): Category {
  return CATEGORIES.includes(value) ? (value as Category) : "명소";
}

export type SceneKey = "seongsu" | "mangwon" | "daelim" | "yeonnam" | "euljiro" | "jeongdong";

export const SCENE_KEYS: SceneKey[] = ["seongsu", "mangwon", "daelim", "yeonnam", "euljiro", "jeongdong"];

export function isSceneKey(value: unknown): value is SceneKey {
  return typeof value === "string" && (SCENE_KEYS as string[]).includes(value);
}

/**
 * 관광공사(TourAPI) 장소 ID 앞에 붙는 말. 이것이 없는 스팟은 카카오에서 받은 예전 데이터라
 * 저장하거나 갤러리에 올릴 수 없다.
 */
export const TOUR_ID_PREFIX = "tour-";

export function isTourSpot(spot: { id: string }): boolean {
  return spot.id.startsWith(TOUR_ID_PREFIX);
}

export type SpotPhoto = {
  url: string;
  source: "user" | "tourapi" | "google";
  /** 화면에 그대로 보여줄 출처. 사용자가 찍은 사진은 빈 문자열 */
  credit: string;
  creditUrl?: string;
  /** 자르거나 합쳐도 되는 사진인지(공유 카드, 목록 썸네일). 변경 금지(공공누리 3유형)는 false */
  canExport: boolean;
};

export type Spot = {
  id: string;
  name: string;
  category: string;
  description: string;
  address: string;
  /** 관광공사가 준 위도·경도. 2026-12-23 이전에 저장한 코스에는 없다 */
  lat?: number;
  lng?: number;
  photo?: SpotPhoto;
};

/** 출발·도착 이름과 풍경. 리디자인 이전 저장분에는 없을 수 있다 */
export type CourseMeta = {
  from?: string;
  to?: string;
  scene?: SceneKey;
  trip?: Trip;
};

export type CardCourse = {
  title: string;
  intro: string;
  from: string;
  to: string;
  spots: Spot[];
};

/** 메타가 없는 예전 코스도 화면에 그릴 수 있게 채운다 */
export function toCardCourse(course: { title: string; intro: string; spots: Spot[] } & CourseMeta): CardCourse {
  const first = course.spots[0]?.name ?? "출발";
  const last = course.spots[course.spots.length - 1]?.name ?? "도착";
  return {
    title: course.title,
    intro: course.intro,
    from: course.from ?? first,
    to: course.to ?? last,
    spots: course.spots,
  };
}

/** 코스 카드 아랫줄: "성수역, 스팟 3곳". 출발지를 모르는 예전 코스는 개수만 */
export function courseSummary(course: { from?: string; spots: unknown[] }): string {
  const count = `스팟 ${course.spots.length}곳`;
  return course.from ? `${course.from}, ${count}` : count;
}

/** 제목은 쉼표에서 두 줄로 나눈다 */
export function splitTitle(title: string): string[] {
  const m = title.match(/^(.+?,)\s*(.+)$/);
  return m ? [m[1], m[2]] : [title];
}

/** 목록 카드의 대표 사진. 자를 수 있는 사진 가운데 여행지다운 명소·공원을 먼저 쓴다 */
export function coverPhoto(spots: Spot[]): SpotPhoto | undefined {
  const isScenic = (s: Spot) => ["명소", "공원"].includes(toCategory(s.category));
  const photos = [...spots.filter(isScenic), ...spots.filter((s) => !isScenic(s))].flatMap((s) =>
    s.photo ? [s.photo] : [],
  );
  return photos.find((p) => p.canExport) ?? photos[0];
}

/** 역명판 문구: "성수역에서 서울숲" 또는 지명이 하나면 "성수역 한 바퀴" */
export function routeLabel(from: string, to: string): string {
  return to === "한 바퀴" ? `${from} 한 바퀴` : `${from}에서 ${to}`;
}
