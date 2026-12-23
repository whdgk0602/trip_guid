import { distanceKm } from "@/lib/distance";
import type { TripEvent } from "@/lib/spotDetail";
import { addDays } from "@/lib/trip";

export type Festival = Omit<TripEvent, "distanceKm"> & { lat: number; lng: number; isFestival: boolean };

const MAX_KM = 20;
const MAX_EVENTS = 3;
/** 날짜를 정하지 않은 여행은 앞으로 한 달 안의 행사를 보여준다 */
const DEFAULT_DAYS = 30;

/** 여행 기간과 겹치고 가까운 행사. 축제를 공연·전시보다 앞에, 그 안에서는 가까운 순 */
export function pickEvents(
  festivals: Festival[],
  at: { lat: number; lng: number },
  today: string,
  trip: { start?: string; end?: string } = {},
): TripEvent[] {
  const from = trip.start && trip.start > today ? trip.start : today;
  const until = trip.end ?? addDays(today, DEFAULT_DAYS);
  if (until < today) return [];
  return festivals
    .filter((f) => f.start <= until && f.end >= from)
    .map((f) => ({ ...f, distanceKm: distanceKm({ x: at.lng, y: at.lat }, { x: f.lng, y: f.lat }) }))
    .filter((f) => f.distanceKm <= MAX_KM)
    .sort((a, b) => Number(b.isFestival) - Number(a.isFestival) || a.distanceKm - b.distanceKm)
    .slice(0, MAX_EVENTS)
    .map(({ id, title, address, start, end, distanceKm: km, photo }) => ({
      id,
      title,
      address,
      start,
      end,
      distanceKm: Math.round(km * 10) / 10,
      ...(photo && { photo }),
    }));
}
