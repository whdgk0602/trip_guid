"use client";

import { useEffect, useState } from "react";
import type { Spot } from "@/lib/course";
import type { TripEvent } from "@/lib/spotDetail";
import { dateRangeLabel, type Trip } from "@/lib/trip";
import { CoverImage } from "./SpotPhoto";

/** 여행 기간에 근처에서 열리는 축제·행사. 없거나 불러오지 못하면 아무것도 보이지 않는다 */
export function NearbyEvents({ spots, trip }: { spots: Spot[]; trip?: Trip }) {
  const [events, setEvents] = useState<TripEvent[] | null>(null);
  const base = spots.find((s) => s.lat !== undefined && s.lng !== undefined);
  const query = base
    ? new URLSearchParams({
        lat: String(base.lat),
        lng: String(base.lng),
        ...(trip?.start && trip.end && { start: trip.start, end: trip.end }),
      }).toString()
    : null;

  useEffect(() => {
    if (!query) return;
    let cancelled = false;
    fetch(`/api/events?${query}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("events unavailable"))))
      .then((data: { events: TripEvent[] }) => {
        if (!cancelled) setEvents(data.events);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [query]);

  if (!events || (events.length === 0 && !trip?.start)) return null;
  if (events.length === 0) {
    return <p className="mt-9 text-meta text-text-mute">고른 날짜에는 근처에서 열리는 축제나 행사가 없어요.</p>;
  }
  return (
    <section className="mt-11 border-t border-line pt-7">
      <h2 className="text-section font-semibold tracking-[-0.02em]">
        {trip?.start ? "이때 근처에서 열려요" : "한 달 안에 근처에서 열려요"}
      </h2>
      <ul className="mt-2">
        {events.map((e) => (
          <li key={e.id} className="flex gap-3.5 border-b border-line py-4">
            <CoverImage
              src={e.photo?.url}
              contain={!e.photo?.canExport}
              className="h-24 w-24! shrink-0 rounded-control"
            />
            <div className="min-w-0">
              <h3 className="text-body leading-[1.45] font-semibold break-words">{e.title}</h3>
              <p className="mt-0.5 text-meta text-primary">{dateRangeLabel(e.start, e.end)}</p>
              <p className="text-meta text-text-mute">
                {e.address}
                {e.address && ", "}직선 {e.distanceKm}km
              </p>
              {e.photo && <p className="text-[12px] text-text-mute">사진 {e.photo.credit}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
