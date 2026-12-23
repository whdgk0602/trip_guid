import type { SpotPhoto } from "./course";

/** 장소 상세. 이용시간처럼 바뀌는 정보라 코스에 저장하지 않고 볼 때마다 서버에서 받는다 */
export type SpotDetail = {
  overview: string;
  /** 이용시간, 쉬는 날, 대표 메뉴, 주차, 이용요금 중 있는 것만 */
  facts: { label: string; value: string }[];
  photos: SpotPhoto[];
};

/** 여행 기간에 근처에서 열리는 축제·행사 */
export type TripEvent = {
  id: string;
  title: string;
  address: string;
  start: string;
  end: string;
  distanceKm: number;
  photo?: SpotPhoto;
};

const MAX_LEAD = 120;

/** 소개글의 첫 문장. AI가 글을 못 쓸 때의 설명이자 AI에게 주는 사실. 너무 길면 null */
export function firstSentence(overview: string): string | null {
  const sentence = overview.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? overview;
  return sentence && sentence.length <= MAX_LEAD ? sentence : null;
}
