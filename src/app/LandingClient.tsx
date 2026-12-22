"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CourseCard, SceneArt } from "@/components/CourseCard";
import { SiteHeader } from "@/components/SiteHeader";
import { toCardCourse, toCategory } from "@/lib/course";
import { fetchGallery, type PublicCourse } from "@/lib/galleryClient";
import { isValidRouteInput } from "./validateRouteInput";

const EXAMPLES = [
  { label: "성수역 → 서울숲 퇴근길", text: "퇴근길에 성수역에서 내려서 서울숲까지 걸어가요" },
  { label: "대림역 → 강남역 출근길", text: "출근길에 대림역에서 2호선 갈아타고 강남역에서 내려요" },
  { label: "망원시장 산책길", text: "주말에 망원시장에서 장 보고 망원한강공원까지 산책해요" },
];

/** "카페, 식당, 공원 3곳" */
function spotSummary(spots: PublicCourse["spots"]): string {
  const categories = [...new Set(spots.map((s) => toCategory(s.category)))];
  return `${categories.join(", ")} ${spots.length}곳`;
}

export default function LandingClient({ initialText }: { initialText: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initialText);
  const [error, setError] = useState(false);
  const [preview, setPreview] = useState<PublicCourse[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetchGallery()
      .then((courses) => {
        if (!cancelled) setPreview(courses.slice(0, 3));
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

  return (
    <div className="flex min-h-screen flex-col overflow-hidden bg-paper text-ink">
      <section className="relative bg-sky-day">
        <SiteHeader />
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-[72px] gap-y-8 lg:px-6 lg:pt-11 lg:pb-5">
          <div className="min-w-0 flex-[1_1_420px] px-5 pt-[22px] lg:px-0 lg:pt-0">
            <h1 className="font-display text-display font-normal tracking-[-0.01em] lg:text-[clamp(44px,6.6vw,92px)] lg:leading-[1.16]">
              <span className="lg:hidden">
                당신의 출퇴근길은
                <br />
                누군가의
                <br />
                여행지입니다
              </span>
              <span className="hidden lg:inline">
                당신의
                <br />
                출퇴근길은
                <br />
                누군가의
                <br />
                여행지입니다
              </span>
            </h1>
            <p className="mt-3.5 max-w-[480px] text-body font-medium text-[#2F4A41] lg:mt-6 lg:text-[19px]">
              매일 지나는 길을 한 문장으로 적어주세요.
              <br className="lg:hidden" /> AI가 주변 장소를 골라 로컬 코스로 만들어 드려요.
            </p>
          </div>

          <div className="relative z-[2] min-w-0 flex-[1_1_420px] px-4 lg:px-0">
            <form
              onSubmit={handleSubmit}
              noValidate
              className={`mt-6 rounded-panel border-2 bg-surface px-4 pt-[18px] pb-4 lg:mt-0 lg:px-6 lg:pt-6 lg:pb-5 ${
                error ? "border-danger" : "border-ink"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="route" className="font-display text-[20px] lg:text-[24px]">
                  오늘 어떤 길을 지나나요?
                </label>
                <span className="text-caption font-medium whitespace-nowrap text-ink-3">{value.length} / 300</span>
              </div>
              <textarea
                id="route"
                rows={3}
                maxLength={300}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setError(false);
                }}
                aria-invalid={error}
                aria-describedby={error ? "route-error" : undefined}
                placeholder="출근길에 대림역에서 2호선 갈아타고 강남역에서 내려요"
                className="mt-2.5 block h-[82px] w-full resize-none border-0 bg-transparent p-0 text-[17px] leading-[1.55] text-ink focus-visible:outline-none lg:h-[92px] lg:text-[19px]"
              />
              {error && (
                <p id="route-error" role="alert" className="mb-3 text-label leading-[1.5] font-medium text-danger">
                  조금만 더 길게 적어주세요. 10자부터 만들 수 있어요.
                </p>
              )}
              <button
                type="submit"
                className="flex h-[54px] w-full items-center justify-center rounded-pill bg-route font-display text-button text-white"
              >
                코스 만들기
              </button>
              <p className="mt-2.5 text-center text-caption text-ink-3">보통 10초 안에 완성돼요</p>
            </form>

            <div className="pt-[18px]">
              <p className="mx-1 mb-2.5 text-label font-bold">이런 길도 좋아요</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex.label}
                    type="button"
                    onClick={() => {
                      setValue(ex.text);
                      setError(false);
                    }}
                    aria-pressed={value === ex.text}
                    className={`h-11 rounded-pill border-[1.5px] border-ink px-4 text-label font-medium text-ink ${
                      value === ex.text ? "bg-sun" : "bg-[#EAF4F2]"
                    }`}
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <img
          src="/scenes/hero-mobile.svg"
          alt="벽돌 건물과 나무 사이로 노선이 이어지는 동네 풍경"
          className="-mt-1 block w-full lg:hidden"
        />
        <div
          role="img"
          aria-label="벽돌 공장, 전철, 시장, 숲길이 한 노선으로 이어지는 동네 풍경"
          className="hidden h-[300px] w-full bg-[url(/scenes/hero-wide.svg)] bg-cover bg-bottom lg:block"
        />
      </section>

      {preview.length > 0 && (
        <section className="mx-auto w-full max-w-[1200px] pt-10 pb-11 lg:px-6 lg:py-[72px]">
          <div className="flex flex-wrap items-end justify-between gap-3 pr-3 pl-5 lg:mb-7 lg:px-0">
            <h2 className="font-display text-[28px] leading-[1.2] font-normal lg:text-title-2-lg">
              다른 사람의 매일은
              <br className="lg:hidden" /> 이런 여행이었어요
            </h2>
            <Link
              href="/gallery"
              className="flex h-11 items-center px-2 text-label font-bold whitespace-nowrap lg:px-3 lg:text-[17px] lg:underline lg:underline-offset-4"
            >
              <span className="lg:hidden">더 보기</span>
              <span className="hidden lg:inline">갤러리 더 보기</span>
            </Link>
          </div>

          <div className="flex flex-col gap-3 px-4 pt-5 lg:hidden">
            {preview.slice(0, 2).map((c) => {
              const card = toCardCourse(c);
              return (
                <Link
                  key={c.id}
                  href="/gallery"
                  className="flex items-stretch overflow-hidden rounded-card bg-surface text-ink no-underline"
                >
                  <SceneArt scene={card.scene} className="w-[110px] shrink-0" />
                  <div className="flex min-h-[120px] flex-col justify-center gap-1.5 p-4">
                    <strong className="font-display text-[20px] leading-[1.25] font-normal text-balance">{c.title}</strong>
                    <span className="text-label text-ink-3">{spotSummary(c.spots)}</span>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="hidden grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-6 lg:grid">
            {preview.map((c) => {
              const card = toCardCourse(c);
              return <CourseCard key={c.id} title={c.title} scene={card.scene} spots={c.spots} />;
            })}
          </div>
        </section>
      )}

      <div className="mx-auto w-full max-w-[1200px] px-5 pb-11 lg:px-6">
        <p className="border-t-[1.5px] border-dashed border-[#A9B8AF] pt-5 text-label leading-[1.6] text-ink-2">
          내가 만든 코스가 궁금하다면{" "}
          <Link href="/my" className="inline-block px-1 py-2.5 font-bold underline underline-offset-4">
            내 코스 보기
          </Link>
        </p>
      </div>
    </div>
  );
}
