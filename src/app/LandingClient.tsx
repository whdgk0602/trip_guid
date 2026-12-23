"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CourseCard } from "@/components/CourseCard";
import { Icon } from "@/components/Icon";
import { SceneStrip } from "@/components/SceneStrip";
import { SiteHeader } from "@/components/SiteHeader";
import { CoverImage } from "@/components/SpotPhoto";
import { container, textButton } from "@/components/ui";
import { courseSummary } from "@/lib/course";
import { fetchGallery, type PublicCourse } from "@/lib/galleryClient";
import { isValidRouteInput } from "./validateRouteInput";

const EXAMPLES = [
  "퇴근길에 성수역에서 내려서 서울숲까지 걸어가요",
  "출근길에 대림역에서 2호선 갈아타고 강남역에서 내려요",
  "토요일마다 망원시장에 들렀다가 한강까지 걸어요",
];

export default function LandingClient({ initialText }: { initialText: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initialText);
  const [error, setError] = useState(false);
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
    router.push(`/generate?text=${encodeURIComponent(value.trim())}`);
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
              당신의 출퇴근길은
              <br />
              누군가의 여행지입니다
            </h1>
            <p className="mt-2.5 mb-6 max-w-[460px] text-[15px] leading-[1.65] text-text-sub lg:mt-3.5 lg:mb-8 lg:text-[17px]">
              매일 지나는 길을 한 문장으로 적으면, 주변의 갈 만한 곳을 골라 코스로 만들어 드려요.
            </p>

            <form onSubmit={handleSubmit} noValidate>
              <div
                className={`rounded-panel border pt-4 pr-3 pb-3 pl-4 has-[textarea:focus-visible]:border-primary ${
                  error ? "border-danger" : "border-line-strong"
                }`}
              >
                <label htmlFor="route" className="block text-meta font-semibold">
                  오늘 지나는 길
                </label>
                <textarea
                  id="route"
                  rows={3}
                  maxLength={300}
                  value={value}
                  onChange={(e) => change(e.target.value)}
                  aria-invalid={error}
                  aria-describedby={error ? "route-error" : undefined}
                  placeholder="출근길에 대림역에서 2호선 갈아타고 강남역에서 내려요"
                  className="mt-1.5 block h-[78px] w-full resize-none bg-transparent text-body leading-[1.6] focus-visible:outline-none"
                />
                <div className="flex items-center justify-between">
                  <span className="text-caption text-text-mute">{value.length} / 300</span>
                  <button
                    type="submit"
                    className="flex h-11 items-center rounded-control bg-primary px-[18px] text-[15px] font-semibold text-white"
                  >
                    코스 만들기
                  </button>
                </div>
              </div>
              {error && (
                <p id="route-error" role="alert" className="mt-2 text-meta text-danger">
                  조금만 더 길게 적어주세요. 10자부터 만들 수 있어요.
                </p>
              )}
            </form>

            <div className="mt-5">
              <p className="text-caption text-text-mute">이렇게 적어보세요</p>
              {EXAMPLES.map((text) => (
                <button
                  key={text}
                  type="button"
                  onClick={() => change(text)}
                  className="flex min-h-[46px] w-full items-center justify-between gap-3 border-b border-line py-2 text-left text-[15px] leading-[1.45]"
                >
                  {text}
                  <Icon name="next" size={16} className="text-[#9A9A9A]" />
                </button>
              ))}
            </div>
          </div>

          {/* 시안의 예시 사진 자리. 쓸 수 있는 사진이 생기기 전까지 공용 이미지를 쓴다 */}
          <CoverImage className="hidden h-[520px] min-w-0 flex-1 rounded-[10px] lg:block" />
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
            데일리루트, 매일 지나는 길로 만드는 동네 여행
          </footer>
        </div>
      </main>
    </div>
  );
}
