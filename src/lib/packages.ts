import data from "@/data/packages.json";
import type { CourseMeta, Spot } from "./course";

/** 첫 화면에 진열하는 추천 여행. 미리 만들어 확인한 코스라 볼 때 AI를 부르지 않는다 */
export type TripPackage = CourseMeta & {
  id: string;
  /** 카드에 붙는 한 줄 (예: "친구와, 맛집") */
  theme: string;
  /** 만들 때 적은 말. "내 조건으로 바꿔 만들기"가 이어받는다 */
  text: string;
  title: string;
  intro: string;
  spots: Spot[];
};

export const PACKAGES = data as TripPackage[];

export function findPackage(id: string): TripPackage | undefined {
  return PACKAGES.find((p) => p.id === id);
}
