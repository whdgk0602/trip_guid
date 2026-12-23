/** 화면·공유 카드가 함께 쓰는 코스 타입 (디자인 전달물의 lib/types.ts를 기존 데이터에 맞춤) */

export type Category = "카페" | "식당" | "공원" | "명소" | "문화";

const CATEGORIES: readonly string[] = ["카페", "식당", "공원", "명소", "문화"];

/** 저장된 문자열 → 표시용 카테고리. 예전 저장분의 "볼거리"는 "명소"로 본다 */
export function toCategory(value: string): Category {
  return CATEGORIES.includes(value) ? (value as Category) : "명소";
}

export type SceneKey = "seongsu" | "mangwon" | "daelim" | "yeonnam" | "euljiro" | "jeongdong";

export const SCENE_KEYS: SceneKey[] = ["seongsu", "mangwon", "daelim", "yeonnam", "euljiro", "jeongdong"];

export function isSceneKey(value: unknown): value is SceneKey {
  return typeof value === "string" && (SCENE_KEYS as string[]).includes(value);
}

export type SpotPhoto = {
  url: string;
  source: "user" | "tourapi" | "google";
  /** 화면에 그대로 보여줄 출처. 사용자가 찍은 사진은 빈 문자열 */
  credit: string;
  creditUrl?: string;
  /** 공유 카드(PNG)에 넣어도 되는 사진인지. 이용 조건을 확인한 경우에만 true, 구글은 항상 false */
  canExport: boolean;
};

export type Spot = {
  id: string;
  name: string;
  category: string;
  description: string;
  address: string;
  /** 화면에서만 붙이는 값. 저장·서명·갤러리 게시에는 들어가지 않는다 */
  photo?: SpotPhoto;
};

/** 무료 등급에서 잠긴 칸. 이름·주소는 서버가 아예 내려보내지 않는다 */
export type LockedSpot = { category: string };

/** 출발·도착 이름과 풍경. 리디자인 이전 저장분에는 없을 수 있다 */
export type CourseMeta = {
  from?: string;
  to?: string;
  scene?: SceneKey;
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
