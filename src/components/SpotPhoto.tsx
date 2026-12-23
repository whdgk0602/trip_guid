"use client";

import { useState } from "react";
import type { Spot } from "@/lib/course";

/** 사진을 찾지 못한 모든 장소에 쓰는 공용 그림 (1200×800) */
export const FALLBACK_IMAGE = "/images/spot-fallback.png";

/** 대표 이미지. 사진이 없거나 불러오지 못하면 공용 그림 */
export function CoverImage({ src, className = "" }: { src?: string; className?: string }) {
  const [failed, setFailed] = useState<string>();
  const url = src && src !== failed ? src : FALLBACK_IMAGE;
  return (
    <img
      src={url}
      alt=""
      loading={url === FALLBACK_IMAGE ? undefined : "lazy"}
      onError={() => setFailed(src)}
      className={`block w-full bg-surface object-cover ${className}`}
    />
  );
}

/** 스팟 사진과 출처. 사진이 없거나 불러오지 못하면 공용 그림만 보여주고 출처 줄은 숨긴다 */
export function SpotPhoto({ spot, className = "h-[196px] lg:h-[300px]" }: { spot: Spot; className?: string }) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const photo = spot.photo && spot.photo.url !== failedUrl ? spot.photo : undefined;

  if (!photo) {
    return (
      <img src={FALLBACK_IMAGE} alt="" className={`mb-3 block w-full rounded-control object-cover ${className}`} />
    );
  }
  return (
    <figure className="m-0">
      <img
        src={photo.url}
        alt={spot.name}
        loading="lazy"
        onError={() => setFailedUrl(photo.url)}
        className={`block w-full rounded-control bg-surface object-cover ${className}`}
      />
      {photo.credit && (
        <figcaption className="mt-1 text-[12px] leading-[1.6] text-text-mute">
          사진{" "}
          {photo.creditUrl ? (
            <a href={photo.creditUrl} target="_blank" rel="noreferrer" className="underline">
              {photo.credit}
            </a>
          ) : (
            photo.credit
          )}
        </figcaption>
      )}
    </figure>
  );
}
