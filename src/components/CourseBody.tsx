"use client";

import type { CourseMeta, Spot } from "@/lib/course";
import { formatDistance, distanceKm } from "@/lib/distance";
import { companionLabel, dateRangeLabel, tasteLabels } from "@/lib/trip";
import { NearbyEvents } from "./NearbyEvents";
import { SpotList, type SpotSwap } from "./SpotList";

/** 스팟을 순서대로 이은 직선거리의 합. 좌표가 없는 예전 코스는 null */
function totalDistance(spots: Spot[]): string | null {
  let km = 0;
  for (let i = 1; i < spots.length; i++) {
    const [a, b] = [spots[i - 1], spots[i]];
    if (a.lat === undefined || a.lng === undefined || b.lat === undefined || b.lng === undefined) return null;
    km += distanceKm({ x: a.lng, y: a.lat }, { x: b.lng, y: b.lat });
  }
  return spots.length > 1 ? formatDistance(km) : null;
}

/** 여행 상품 한 장의 본문: 요약, 장소 소개, 근처 축제. 결과·공유·내 코스·갤러리가 함께 쓴다 */
export function CourseBody({ spots, trip, swap }: { spots: Spot[]; swap?: SpotSwap } & CourseMeta) {
  const rows: [string, string | null | undefined][] = [
    ["일정", trip?.nights && "1박 2일"],
    ["장소", trip?.nights ? `${spots.length - 1}곳과 숙소` : `${spots.length}곳`],
    ["장소 사이", totalDistance(spots) && `직선 ${totalDistance(spots)}`],
    ["언제", trip?.start && trip.end && dateRangeLabel(trip.start, trip.end)],
    ["누구와", companionLabel(trip?.companion)],
    ["취향", tasteLabels(trip?.tastes).join(", ")],
  ];
  return (
    <>
      <dl className="mb-8 flex flex-wrap gap-x-7 gap-y-3 border-y border-line py-4">
        {rows.map(
          ([label, value]) =>
            value && (
              <div key={label}>
                <dt className="text-caption text-text-mute">{label}</dt>
                <dd className="text-[15px] font-semibold">{value}</dd>
              </div>
            ),
        )}
      </dl>
      <SpotList spots={spots} swap={swap} />
      <NearbyEvents spots={spots} trip={trip} />
      <p className="mt-7 text-caption text-text-mute">
        장소와 행사 정보는 한국관광공사에서 받아요. 이용시간과 일정은 바뀔 수 있으니 가기 전에 한 번 더 확인해 주세요.
      </p>
    </>
  );
}
