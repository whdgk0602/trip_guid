"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CourseCard } from "@/components/CourseCard";
import { SceneStrip } from "@/components/SceneStrip";
import { SiteHeader } from "@/components/SiteHeader";
import { FilterTabs } from "@/components/FilterTabs";
import { CoverImage } from "@/components/SpotPhoto";
import { container, primaryButton, textButton } from "@/components/ui";
import { courseSummary } from "@/lib/course";
import { fetchGallery, type PublicCourse } from "@/lib/galleryClient";
import { PACKAGE_TABS, type TripPackage } from "@/lib/packages";
import { parseTrip, tripQuery, type Trip } from "@/lib/trip";
import { TripOptions } from "./TripOptions";
import { isValidRouteInput } from "./validateRouteInput";

const EXAMPLES = [
  "전주 한옥마을",
  "제주 애월에서 협재까지",
  "퇴근길에 성수역에서 내려서 서울숲까지 걸어가요",
];

export default function LandingClient({
  initialText,
  initialTrip,
  packages,
}: {
  initialText: string;
  initialTrip?: Trip;
  packages: TripPackage[];
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialText);
  const [trip, setTrip] = useState<Trip>(initialTrip ?? {});
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<(typeof PACKAGE_TABS)[number][0]>("alone");
  const [preview, setPreview] = useState<PublicCourse[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetchGallery()
      .then((courses) => {
        if (!cancelled) setPreview(courses.slice(0, 4));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidRouteInput(value)) {
      setError(true);
      return;
    }
    router.push(`/generate?${tripQuery(value.trim(), parseTrip(trip))}`);
  }

  function change(text: string) {
    setValue(text);
    setError(false);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <section className={`${container} flex gap-[72px] pt-7 lg:items-start lg:pt-16`}>
          <div className="min-w-0 flex-1">
            <h1 className="font-title text-[30px] leading-[1.4] font-normal tracking-[-0.03em] max-[359px]:text-[26px] lg:text-[clamp(30px,3.2vw,46px)]">
              좋아하는 동네가
              <br />
              하루 여행이 됩니다
            </h1>
            <p className="mt-2.5 mb-6 max-w-[460px] text-[15px] leading-[1.65] text-text-sub lg:mt-3.5 lg:mb-8 lg:text-[17px]">
              가고 싶은 곳만 알려 주세요. 갈 만한 곳과 그때 열리는 축제를 골라 여행 하나로 묶어 드려요.
            </p>

            <form onSubmit={handleSubmit} noValidate>
              <div
                className={`rounded-panel border pt-4 pr-3 pb-3 pl-4 has-[textarea:focus-visible]:border-primary ${
                  error ? "border-danger" : "border-line-strong"
                }`}
              >
                <label htmlFor="route" className="block text-meta font-semibold">
                  어디로 갈까요?
                </label>
                <textarea
                  id="route"
                  rows={2}
                  maxLength={300}
                  value={value}
                  onChange={(e) => change(e.target.value)}
                  aria-invalid={error}
                  aria-describedby={error ? "route-error" : undefined}
                  placeholder="동네 이름, 좋아하는 산책길, 매일 지나는 길"
                  className="mt-1.5 block h-[54px] w-full resize-none bg-transparent text-body leading-[1.6] focus-visible:outline-none"
                />
                <p className="text-caption text-text-mute">{value.length} / 300</p>
              </div>
              {error && (
                <p id="route-error" role="alert" className="mt-2 text-meta text-danger">
                  가고 싶은 곳을 두 글자 이상 적어 주세요.
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-x-4">
                <span className="text-caption text-text-mute">예를 들면</span>
                {EXAMPLES.map((text) => (
                  <button key={text} type="button" onClick={() => change(text)} className={`${textButton} text-left underline`}>
                    {text}
                  </button>
                ))}
              </div>
              <TripOptions value={trip} onChange={setTrip} />
              <button type="submit" className={`${primaryButton} mt-7 w-full`}>
                여행 만들기
              </button>
            </form>
          </div>

          {/* 시안의 예시 사진 자리. 쓸 수 있는 사진이 생기기 전까지 공용 이미지를 쓴다 */}
          <CoverImage className="hidden h-[520px] min-w-0 flex-1 rounded-[10px] lg:block" />
        </section>

        <section className="mx-auto w-full max-w-[1168px] pt-12 lg:px-6 lg:pt-[88px]">
          <h2 className="px-5 text-section font-semibold tracking-[-0.02em] lg:px-0 lg:text-section-lg">바로 떠나는 하루 여행</h2>
          <div className="mt-1 px-5 lg:px-0">
            <FilterTabs label="누구와 떠나는 여행" options={PACKAGE_TABS} value={tab} onChange={setTab} />
          </div>
          <ul className="flex gap-3 overflow-x-auto px-5 pt-3 pb-1 lg:grid lg:grid-cols-3 lg:gap-5 lg:overflow-visible lg:px-0 lg:pt-[18px]">
            {packages.filter((p) => p.trip?.companion === tab).map((p) => (
              <li key={p.id} className="w-[216px] shrink-0 lg:w-auto">
                <Link href={`/course/${p.id}`} className="block no-underline">
                  <CourseCard title={p.title} summary={p.theme} spots={p.spots} imageClass="h-[150px] lg:h-[220px]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {preview.length > 0 && (
          <section className="mx-auto w-full max-w-[1168px] pt-12 lg:px-6 lg:pt-[88px]">
            <div className="flex items-center justify-between px-5 lg:mb-[18px] lg:px-0">
              <h2 className="text-section font-semibold tracking-[-0.02em] lg:text-section-lg">방금 올라온 코스</h2>
              <Link href="/gallery" className={`${textButton} lg:text-[15px]`}>
                더보기
              </Link>
            </div>
            <ul className="flex gap-3 overflow-x-auto px-5 pt-2 pb-1 lg:grid lg:grid-cols-4 lg:gap-5 lg:overflow-visible lg:p-0">
              {preview.map((c) => (
                <li key={c.id} className="w-[216px] shrink-0 lg:w-auto">
                  <Link href={`/gallery?course=${c.id}`} className="block no-underline">
                    <CourseCard title={c.title} summary={courseSummary(c)} spots={c.spots} imageClass="h-[150px] lg:h-[190px]" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-auto pt-11 lg:pt-[72px]">
          <SceneStrip className="bg-[#F6F9F7]" />
          <footer className={`${container} pt-5 pb-8 text-caption text-text-mute lg:pt-6 lg:pb-10 lg:text-meta`}>
            데일리루트, 좋아하는 동네로 만드는 하루 여행
          </footer>
        </div>
      </main>
    </div>
  );
}
