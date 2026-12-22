import { pickScene } from "./scenes";

/** 화면·공유 카드가 함께 쓰는 코스 타입 (리디자인 handoff의 lib/types.ts를 기존 데이터에 맞춤) */

export type Category = "카페" | "식당" | "공원" | "명소" | "문화";

export const CATEGORY_FILE: Record<Category, string> = {
  카페: "cafe",
  식당: "food",
  공원: "park",
  명소: "landmark",
  문화: "culture",
};

/** 저장된 문자열 → 표시용 카테고리. 예전 저장분의 "볼거리"는 "명소"로 본다 */
export function toCategory(value: string): Category {
  if (value in CATEGORY_FILE) return value as Category;
  return "명소";
}

export type SceneKey = "seongsu" | "mangwon" | "daelim" | "yeonnam" | "euljiro" | "jeongdong";

export const SCENE_KEYS: SceneKey[] = ["seongsu", "mangwon", "daelim", "yeonnam", "euljiro", "jeongdong"];

export function isSceneKey(value: unknown): value is SceneKey {
  return typeof value === "string" && (SCENE_KEYS as string[]).includes(value);
}

export type Spot = {
  id: string;
  name: string;
  category: string;
  description: string;
  address: string;
};

/** 무료 등급에서 잠긴 칸. 이름·주소는 서버가 아예 내려보내지 않는다 */
export type LockedSpot = { category: string };

/** 역명판·공유 카드·풍경 그림에 쓰는 정보. 리디자인 이전 저장분에는 없을 수 있다 */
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
  scene: SceneKey;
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
    // 예전 코스는 풍경 정보가 없어 제목 단어로 고른다
    scene: course.scene ?? pickScene(course.title),
    spots: course.spots,
  };
}
