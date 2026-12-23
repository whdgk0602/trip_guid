"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CourseBody } from "@/components/CourseBody";
import { CourseCard } from "@/components/CourseCard";
import { focusAfterClose, Modal, ModalHeader } from "@/components/Modal";
import { EmptyState } from "@/components/SceneStrip";
import { ShareLinkButton } from "@/components/ShareLinkButton";
import { SiteHeader } from "@/components/SiteHeader";
import { container, pageTitle, primaryButton } from "@/components/ui";
import { courseSummary } from "@/lib/course";
import { fetchGallery, type PublicCourse } from "@/lib/galleryClient";

const grid =
  "grid grid-cols-2 gap-x-3 gap-y-6 lg:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] lg:gap-x-5 lg:gap-y-9";

export default function GalleryPage() {
  const [courses, setCourses] = useState<PublicCourse[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [opened, setOpened] = useState<PublicCourse | null>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchGallery()
      .then((list) => {
        if (cancelled) return;
        setCourses(list);
        setStatus("ready");
        // 첫 화면의 카드에서 넘어온 경우 그 코스를 바로 연다
        const wanted = new URLSearchParams(window.location.search).get("course");
        const found = wanted && list.find((c) => c.id === wanted);
        if (found) setOpened(found);
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  function close() {
    setOpened(null);
    focusAfterClose(openerRef.current);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className={`${container} pt-5 pb-9 lg:pt-11 lg:pb-[72px]`}>
        <h1 className={pageTitle}>갤러리</h1>
        <p className="mt-0.5 mb-[18px] text-[15px] leading-[1.65] text-text-mute lg:mb-7 lg:text-body">
          다른 사람이 만든 하루 여행을 구경해 보세요.
        </p>

        {status === "loading" && (
          <div role="status" aria-label="코스를 불러오는 중" className={`${grid} animate-skeleton`}>
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className={i > 5 ? "hidden lg:block" : ""}>
                <div className="h-[176px] rounded-control bg-skeleton lg:h-[200px]" />
                <div className="mt-3 h-3.5 rounded bg-skeleton" />
                <div className="mt-2 h-3 w-[55%] rounded bg-skeleton" />
              </div>
            ))}
          </div>
        )}

        {status === "error" && (
          <EmptyState
            role="alert"
            title="코스를 불러오지 못했어요"
            description="인터넷 연결을 확인하고 다시 시도해 주세요"
            action={
              <button
                type="button"
                className={`${primaryButton} px-7`}
                onClick={() => {
                  setStatus("loading");
                  setAttempt((n) => n + 1);
                }}
              >
                다시 시도
              </button>
            }
          />
        )}

        {status === "ready" && courses.length === 0 && (
          <EmptyState
            title="아직 공개된 코스가 없어요"
            description="첫 코스를 올려 보세요"
            action={
              <Link href="/" className={`${primaryButton} px-7`}>
                코스 만들러 가기
              </Link>
            }
          />
        )}

        {status === "ready" && courses.length > 0 && (
          <ul className={grid}>
            {courses.map((c) => (
              <li key={c.id} className="min-w-0">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={(e) => {
                    openerRef.current = e.currentTarget;
                    setOpened(c);
                  }}
                  className="block w-full text-left"
                >
                  <CourseCard title={c.title} summary={courseSummary(c)} spots={c.spots} imageClass="h-[176px] lg:h-[200px]" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>

      {opened && (
        <Modal title={opened.title} onClose={close}>
          <ModalHeader title={opened.title} onClose={close} />
          <p className="mt-1 mb-6 text-[15px] leading-[1.65] text-text-sub">{opened.intro}</p>
          <CourseBody spots={opened.spots} trip={opened.trip} />
          <ShareLinkButton id={opened.id} title={opened.title} className="mt-6 w-full" />
        </Modal>
      )}
    </div>
  );
}
