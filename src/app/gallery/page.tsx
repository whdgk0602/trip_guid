"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CourseCard } from "@/components/CourseCard";
import { Icon } from "@/components/Icon";
import { SiteHeader } from "@/components/SiteHeader";
import { toCardCourse } from "@/lib/course";
import { fetchGallery, type PublicCourse } from "@/lib/galleryClient";

const primaryButton =
  "flex min-h-[54px] w-full items-center justify-center gap-2 rounded-pill bg-route px-[22px] font-display text-button text-white no-underline hover:text-white";

/** 빈 상태·에러 (데스크톱 시안이 없어 모바일 배치를 가운데 정렬로 사용) */
function StateBlock({
  art,
  title,
  description,
  action,
  role,
}: {
  art: string;
  title: string;
  description: string;
  action: React.ReactNode;
  role?: "alert";
}) {
  return (
    <div role={role} className="mx-auto flex w-full max-w-[420px] flex-col gap-5">
      <img src={art} alt="" className="w-full" />
      <div className="flex flex-col gap-2 text-center">
        <h2 className="font-display text-title-2 font-normal">{title}</h2>
        <p className="text-body text-ink-2">{description}</p>
      </div>
      {action}
    </div>
  );
}

export default function GalleryPage() {
  const [courses, setCourses] = useState<PublicCourse[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchGallery()
      .then((list) => {
        if (cancelled) return;
        setCourses(list);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1200px] px-4 pb-9 lg:px-6 lg:pt-8 lg:pb-16">
        <div className="flex flex-col gap-2 px-1 pt-6 pb-5 lg:mb-8 lg:gap-2.5 lg:p-0">
          <h1 className="font-display text-[36px] leading-[1.16] font-normal tracking-[-0.01em] lg:text-title-1-lg">
            누군가의 매일을
            <br className="lg:hidden" /> 따라 걸어 보세요
          </h1>
          <p className="text-body text-ink-2 lg:text-[18px]">다른 사람이 공개한 코스를 최신순으로 보여드려요.</p>
        </div>

        {status === "loading" && (
          <div aria-busy="true" aria-label="코스를 불러오는 중" className="grid gap-4 lg:grid-cols-3 lg:gap-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className={`overflow-hidden rounded-[20px] bg-surface ${i === 2 ? "hidden lg:block" : ""}`}>
                <div className="h-[150px] animate-pulse bg-[#DCE4D9]" />
                <div className="flex flex-col gap-3 px-4 pt-[18px] pb-[22px]">
                  <div className="h-[22px] w-[82%] rounded-lg bg-segment" />
                  <div className="mt-2.5 h-[5px] bg-segment" />
                  <div className="h-3.5 w-[60%] rounded-[7px] bg-mute" />
                </div>
              </div>
            ))}
          </div>
        )}

        {status === "error" && (
          <StateBlock
            role="alert"
            art="/error-temp.svg"
            title="코스를 불러오지 못했어요"
            description="인터넷 연결을 확인하고 다시 시도해 주세요."
            action={
              <button
                type="button"
                className={primaryButton}
                onClick={() => {
                  setStatus("loading");
                  setAttempt((n) => n + 1);
                }}
              >
                <Icon name="again" />
                다시 시도
              </button>
            }
          />
        )}

        {status === "ready" && courses.length === 0 && (
          <StateBlock
            art="/empty.svg"
            title="아직 공개된 코스가 없어요"
            description="첫 코스의 주인공이 되어 보세요."
            action={
              <Link href="/" className={primaryButton}>
                코스 만들러 가기
              </Link>
            }
          />
        )}

        {status === "ready" && courses.length > 0 && (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-4 lg:gap-6">
            {courses.map((c) => (
              <li key={c.id}>
                <CourseCard title={c.title} scene={toCardCourse(c).scene} spots={c.spots} />
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
