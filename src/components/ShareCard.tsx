"use client";

import { useState, type Ref } from "react";
import { routeLabel, splitTitle, toCategory, type CardCourse } from "@/lib/course";
import { FALLBACK_IMAGE } from "./SpotPhoto";

export type Ratio = "feed" | "story";
export const CARD_SIZE = { feed: { w: 1080, h: 1350 }, story: { w: 1080, h: 1920 } } as const;

interface Props {
  course: CardCourse;
  ratio: Ratio;
  /** 무료 등급이면 true. 아래쪽에 서비스 이름이 들어간다 */
  watermark: boolean;
  ref?: Ref<HTMLDivElement>;
}

/** 1080px 원본 크기로 그린다. 화면에서는 바깥 요소에 transform: scale()을 걸어 줄인다 */
export function ShareCard({ course, ratio, watermark, ref }: Props) {
  const [failed, setFailed] = useState<string[]>([]);
  const { w, h } = CARD_SIZE[ratio];
  const story = ratio === "story";
  const spots = course.spots.slice(0, 5);
  const many = spots.length > 3;
  // 구글 사진처럼 저장할 수 없는 사진과 불러오지 못한 사진은 여기서 거른다
  const photos = spots
    .flatMap((s) => (s.photo?.canExport && !failed.includes(s.photo.url) ? [s.photo] : []))
    .slice(0, 3);
  const top = story ? (many ? 860 : 980) : many ? 600 : 700;
  const row = story ? (many ? 82 : 92) : many ? 72 : 82;
  const credits = [...new Set(photos.map((p) => p.credit).filter(Boolean))].join(", ");
  // 긴 줄이 952px 안에 들어오게 글자를 줄인다. 한 글자 폭은 크기의 약 0.8배
  const lines = splitTitle(course.title);
  const size = Math.max(
    40,
    Math.min(story ? 78 : 66, Math.floor(952 / (0.8 * Math.max(...lines.map((l) => l.length))))),
  );
  const columns = ["1fr", "1fr", "1.4fr 1fr", "2fr 1fr"][photos.length];

  return (
    <div
      ref={ref}
      className="relative overflow-hidden bg-white tracking-[-0.02em] text-text"
      style={{ width: w, height: h }}
    >
      {photos.length === 0 ? (
        <img src={FALLBACK_IMAGE} alt="" className="block w-full max-w-none object-cover" style={{ height: top }} />
      ) : (
        <div
          className="grid gap-2"
          style={{ height: top, gridTemplateColumns: columns, gridTemplateRows: photos.length === 3 ? "1fr 1fr" : "1fr" }}
        >
          {photos.map((p, i) => (
            <div key={i} className={`relative min-h-0 ${photos.length === 3 && i === 0 ? "row-span-2" : ""}`}>
              <img
                src={p.source === "tourapi" ? `/api/photo?src=${encodeURIComponent(p.url)}` : p.url}
                alt=""
                crossOrigin="anonymous"
                onError={() => setFailed((f) => [...f, p.url])}
                className="absolute inset-0 size-full max-w-none object-cover"
              />
            </div>
          ))}
        </div>
      )}
      <div className="px-16 pt-12">
        <p className="truncate text-[28px] leading-[1.6] font-semibold text-primary">
          {routeLabel(course.from, course.to)}
        </p>
        <h2 className="mt-2.5 font-title leading-[1.3] font-normal tracking-[-0.04em]" style={{ fontSize: size }}>
          {lines.map((l) => (
            <span key={l} className="block truncate">
              {l}
            </span>
          ))}
        </h2>
        <ol style={{ marginTop: many ? 16 : 26 }}>
          {spots.map((s, i) => (
            <li key={s.id} className="relative flex items-center gap-[26px]" style={{ height: row }}>
              {i < spots.length - 1 && (
                <span aria-hidden className="absolute top-1/2 left-[23px] h-full w-0.5 bg-route" />
              )}
              <span className="relative size-12 shrink-0 rounded-full bg-primary text-center text-[26px] leading-[48px] font-semibold text-white">
                {i + 1}
              </span>
              <span className="truncate text-[36px] leading-[1.5] font-medium">{s.name}</span>
              <span className="shrink-0 text-[28px] text-text-mute">{toCategory(s.category)}</span>
            </li>
          ))}
        </ol>
      </div>
      <div
        className="absolute right-16 left-16 flex items-center justify-between text-[26px] leading-[1.6] text-text-sub"
        style={{ bottom: story ? 250 : 40 }}
      >
        {watermark ? (
          <span className="flex items-center gap-3 font-semibold text-text">
            <img src="/logo.svg" alt="" width={36} height={36} />
            데일리루트 <span className="ml-2 font-normal text-text-sub">trip-guid.vercel.app</span>
          </span>
        ) : (
          <span />
        )}
        {credits && <span className="max-w-[420px] truncate text-[20px] text-text-mute">사진 {credits}</span>}
      </div>
    </div>
  );
}
