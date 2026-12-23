"use client";

import { useEffect, useState } from "react";
import { isTourSpot, type Spot } from "@/lib/course";
import type { SpotDetail } from "@/lib/spotDetail";
import { textButton } from "./ui";

const loaded = new Map<string, Promise<SpotDetail | null>>();

function load(id: string): Promise<SpotDetail | null> {
  let request = loaded.get(id);
  if (!request) {
    request = fetch(`/api/spots/${id}`).then((r) => (r.ok ? (r.json() as Promise<SpotDetail>) : null));
    // 실패는 기억하지 않는다 — 다음에 열 때 다시 받는다
    request.catch(() => loaded.delete(id));
    loaded.set(id, request);
  }
  return request;
}

/** 이보다 길면 접어 두고 "더 보기" */
const LONG_OVERVIEW = 130;

/** 스팟의 설명 한 줄 아래에 붙는 소개글, 이용 정보, 다른 사진 */
export function SpotDetails({ spot }: { spot: Spot }) {
  const [detail, setDetail] = useState<SpotDetail | null | undefined>(isTourSpot(spot) ? undefined : null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!isTourSpot(spot)) return;
    let cancelled = false;
    load(spot.id)
      .catch(() => null)
      .then((d) => {
        if (!cancelled) setDetail(d);
      });
    return () => {
      cancelled = true;
    };
  }, [spot]);

  // 설명이 소개글 첫 문장 그대로면 두 번 보이지 않게 소개글만 남긴다
  const repeated = Boolean(detail?.overview.startsWith(spot.description));
  const photos = detail?.photos.filter((p) => p.url !== spot.photo?.url) ?? [];
  const long = (detail?.overview.length ?? 0) > LONG_OVERVIEW;

  return (
    <>
      {spot.description && !repeated && <p className="mt-1.5 text-body">{spot.description}</p>}
      {detail === undefined && (
        <div aria-hidden className="mt-3 flex animate-skeleton flex-col gap-2.5">
          {[100, 92, 60].map((w) => (
            <div key={w} className="h-3 rounded bg-skeleton" style={{ width: `${w}%` }} />
          ))}
        </div>
      )}
      {detail?.overview && (
        <>
          <p
            className={`mt-1.5 text-[15px] leading-[1.7] break-words whitespace-pre-line text-text-sub ${
              long && !open ? "line-clamp-4" : ""
            }`}
          >
            {detail.overview}
          </p>
          {long && (
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={textButton}>
              {open ? "접기" : "더 보기"}
            </button>
          )}
        </>
      )}
      {photos.length > 0 && (
        <>
          <ul aria-label={`${spot.name} 다른 사진`} className="mt-2 flex gap-2 overflow-x-auto pb-1">
            {photos.map((p) => (
              <li key={p.url} className="shrink-0">
                {/* 변경 금지 사진도 있어 자르지 않고 높이만 맞춘다 */}
                <img src={p.url} alt="" loading="lazy" className="block h-[120px] w-auto max-w-none bg-surface lg:h-[150px]" />
              </li>
            ))}
          </ul>
          <p className="text-[12px] leading-[1.6] text-text-mute">
            사진 {[...new Set(photos.map((p) => p.credit))].join(", ")}
          </p>
        </>
      )}
      {detail && detail.facts.length > 0 && (
        <dl className="mt-3 rounded-control bg-surface px-3.5 py-3 text-meta">
          {detail.facts.map((f) => (
            <div key={f.label} className="flex gap-3 py-0.5">
              <dt className="w-16 shrink-0 text-text-mute">{f.label}</dt>
              <dd className="min-w-0 break-words whitespace-pre-line">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}
