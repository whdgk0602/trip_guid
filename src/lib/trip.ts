/** 여행 조건 — 모두 선택 사항. 코스와 함께 저장하고 서명한다 */
export const COMPANIONS = [
  ["alone", "혼자"],
  ["friend", "친구와"],
  ["couple", "연인과"],
  ["family", "가족과"],
] as const;

/** 취향 키는 추천 종류(curateSpots.ts의 SPOT_SOURCES)와 같다 */
export const TASTES = [
  ["food", "맛집"],
  ["cafe", "카페"],
  ["park", "자연·공원"],
  ["attraction", "명소·골목"],
  ["culture", "전시·공연"],
] as const;

export type Companion = (typeof COMPANIONS)[number][0];
export type Taste = (typeof TASTES)[number][0];

export type Trip = {
  /** YYYY-MM-DD. 날짜를 정하지 않았으면 없다 */
  start?: string;
  end?: string;
  companion?: Companion;
  tastes?: Taste[];
  /** 1박 2일이면 1. 당일이면 없다 */
  nights?: 1;
};

function toDate(value: unknown): string | undefined {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().startsWith(value) ? value : undefined;
}

/** 밖에서 온 값을 아는 조건만 남겨 정해진 순서로 만든다 (서명이 항상 같게). 남는 게 없으면 undefined */
export function parseTrip(value: unknown): Trip | undefined {
  if (!value || typeof value !== "object") return undefined;
  const v = value as Record<string, unknown>;
  const trip: Trip = {};
  const start = toDate(v.start);
  const end = toDate(v.end) ?? start;
  const nights = v.nights === 1;
  // 하루만 골라도 1박 2일이면 다음 날까지
  if (start && end && start <= end) {
    Object.assign(trip, { start, end: nights && start === end ? addDays(start, 1) : end });
  }
  const companion = COMPANIONS.find(([key]) => key === v.companion)?.[0];
  if (companion) trip.companion = companion;
  const list = Array.isArray(v.tastes) ? v.tastes : [];
  const tastes = TASTES.map(([key]) => key).filter((key) => list.includes(key));
  if (tastes.length > 0) trip.tastes = tastes;
  if (nights) trip.nights = 1;
  return Object.keys(trip).length > 0 ? trip : undefined;
}

type Query = Record<string, string | string[] | undefined>;

export function tripFromQuery({ start, end, with: companion, like, stay }: Query): Trip | undefined {
  return parseTrip({ start, end, companion, tastes: typeof like === "string" ? like.split(",") : [], nights: stay === "1" ? 1 : undefined });
}

/** 만들기 화면 주소의 물음표 뒤 */
export function tripQuery(text: string, trip?: Trip): string {
  const query = new URLSearchParams({ text });
  if (trip?.start) query.set("start", trip.start);
  if (trip?.end) query.set("end", trip.end);
  if (trip?.companion) query.set("with", trip.companion);
  if (trip?.tastes) query.set("like", trip.tastes.join(","));
  if (trip?.nights) query.set("stay", "1");
  return query.toString();
}

/** 한국 날짜 YYYY-MM-DD */
export function koreanDate(now: Date = new Date()): string {
  return now.toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 다가오는 토·일. 이미 주말이면 오늘부터 일요일까지 */
export function thisWeekend(today: string): { start: string; end: string } {
  const day = new Date(`${today}T00:00:00Z`).getUTCDay();
  if (day === 0) return { start: today, end: today };
  return { start: addDays(today, 6 - day), end: addDays(today, 7 - day) };
}

function shortDate(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  return `${month}월 ${day}일`;
}

export function dateRangeLabel(start: string, end: string): string {
  return start === end ? shortDate(start) : `${shortDate(start)}~${shortDate(end)}`;
}

export function companionLabel(companion?: Companion): string | undefined {
  return COMPANIONS.find(([key]) => key === companion)?.[1];
}

export function tasteLabels(tastes: Taste[] = []): string[] {
  return TASTES.filter(([key]) => tastes.includes(key)).map(([, label]) => label);
}
