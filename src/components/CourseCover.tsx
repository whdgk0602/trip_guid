"use client";

import { coverPhoto, type Spot } from "@/lib/course";
import { CoverImage } from "./SpotPhoto";

/** 여행의 대표 사진. 변경 금지(3유형) 사진밖에 없으면 자르지 않고 전체를 보여준다 */
export function CourseCover({ spots, className = "" }: { spots: Spot[]; className?: string }) {
  const photo = coverPhoto(spots);
  const cropped = !photo || photo.canExport;
  return (
    <>
      <CoverImage
        src={photo?.url}
        contain={!cropped}
        className={`${cropped ? "h-[240px] lg:h-[400px]" : "h-auto max-h-[300px] lg:max-h-[440px]"} ${className}`}
      />
      {photo?.credit && <p className="px-5 pt-1 text-[12px] text-text-mute lg:px-0">사진 {photo.credit}</p>}
    </>
  );
}
