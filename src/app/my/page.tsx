"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SceneArt } from "@/components/CourseCard";
import { SiteHeader } from "@/components/SiteHeader";
import { StorageNotice } from "@/components/StorageNotice";
import { getOrCreateAnonymousId } from "@/lib/anonymousId";
import { toCardCourse } from "@/lib/course";
import { publishToGallery, syncPublicRoutes, unpublishFromGallery } from "@/lib/galleryClient";
import {
  filterRoutesByVisibility,
  loadSavedRoutes,
  persistSavedRoutes,
  setSavedRouteVisibility,
  sortRoutesByNewest,
  type SavedRoute,
  type Visibility,
  type VisibilityFilter,
} from "@/lib/savedRoutes";

function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

const FILTERS: { key: VisibilityFilter; label: string }[] = [
  { key: "all", label: "전체" },
  { key: "public", label: "공개" },
  { key: "private", label: "비공개" },
];

export default function MyPage() {
  const [routes, setRoutes] = useState<SavedRoute[] | null>(null);
  const [anonymousId, setAnonymousId] = useState("");
  const [filter, setFilter] = useState<VisibilityFilter>("all");
  const [toast, setToast] = useState("");

  useEffect(() => {
    const id = getOrCreateAnonymousId(localStorage);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnonymousId(id);
    const loaded = loadSavedRoutes(localStorage, id);
    setRoutes(loaded);
    // 저장 시 게시가 실패했던 공개 코스까지 서버 갤러리에 반영
    void syncPublicRoutes(loaded, id);
  }, []);

  function applyVisibility(id: string, visibility: Visibility) {
    setRoutes((current) => {
      if (!current) return current;
      const updated = setSavedRouteVisibility(current, id, visibility);
      persistSavedRoutes(localStorage, anonymousId, updated);
      return updated;
    });
  }

  /** 누르는 즉시 바꾸고, 서버 반영에 실패하면 되돌린 뒤 알려준다 (README 3장) */
  async function toggleVisibility(route: SavedRoute) {
    const next: Visibility = route.visibility === "public" ? "private" : "public";
    applyVisibility(route.id, next);
    setToast("");
    const ok =
      next === "public"
        ? await publishToGallery({ ...route, visibility: "public" }, anonymousId)
        : await unpublishFromGallery(route.id, anonymousId);
    if (!ok) {
      applyVisibility(route.id, route.visibility);
      setToast(
        next === "public"
          ? route.signature
            ? "갤러리에 올리지 못했어요. 잠시 후 다시 시도해 주세요."
            : "예전에 만든 코스라 갤러리에 올릴 수 없어요. 새로 만든 코스부터 공개할 수 있어요."
          : "비공개로 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.",
      );
    }
  }

  const visibleRoutes = routes ? sortRoutesByNewest(filterRoutesByVisibility(routes, filter)) : [];

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-[18px] px-4 pt-6 pb-9 lg:gap-7 lg:px-6 lg:pt-8">
        {routes === null ? null : routes.length === 0 ? (
          <>
            <h1 className="px-1 font-display text-title-1 font-normal tracking-[-0.01em] lg:text-title-1-lg">내 코스</h1>
            <div className="flex flex-col items-center gap-5 lg:mx-auto lg:max-w-[520px]">
              <img src="/empty.svg" alt="" width={350} height={220} className="w-full max-w-[350px]" />
              <div className="flex flex-col gap-2 py-1 text-center">
                <h2 className="font-display text-title-2 font-normal">아직 만든 코스가 없어요</h2>
                <p className="text-body text-ink-2">오늘 지나온 길 하나면 충분해요.</p>
              </div>
              <Link
                href="/"
                className="flex min-h-[54px] w-full items-center justify-center rounded-pill bg-route px-[22px] font-display text-button text-white no-underline hover:text-white"
              >
                코스 만들러 가기
              </Link>
              <StorageNotice />
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-[18px] lg:flex-row lg:items-center lg:justify-between">
              <h1 className="px-1 font-display text-title-1 font-normal tracking-[-0.01em] lg:text-title-1-lg">내 코스</h1>
              <div role="group" aria-label="공개 범위로 거르기" className="flex gap-2">
                {FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    aria-pressed={filter === f.key}
                    onClick={() => setFilter(f.key)}
                    className={`h-11 rounded-[22px] border-2 border-ink px-[18px] text-[15px] font-bold ${
                      filter === f.key ? "bg-ink text-white" : "text-ink"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {toast && (
              <p role="alert" className="rounded-[14px] bg-food-bg px-4 py-3 text-label font-medium text-danger">
                {toast}
              </p>
            )}

            {visibleRoutes.length === 0 ? (
              <p className="py-10 text-center text-body text-ink-2">
                {filter === "public" ? "공개한 코스가 없어요." : "비공개 코스가 없어요."}
              </p>
            ) : (
              <ul className="grid gap-3.5 lg:grid-cols-[repeat(auto-fill,minmax(320px,1fr))] lg:gap-6">
                {visibleRoutes.map((route) => (
                  <li key={route.id}>
                    <RouteCard route={route} onToggle={() => void toggleVisibility(route)} />
                  </li>
                ))}
              </ul>
            )}
            <StorageNotice />
          </>
        )}
      </main>
    </div>
  );
}

function RouteCard({ route, onToggle }: { route: SavedRoute; onToggle: () => void }) {
  const isPublic = route.visibility === "public";
  const { scene } = toCardCourse(route);
  return (
    <article className="overflow-hidden rounded-[20px] bg-surface">
      <Link href={`/my/${route.id}`} className="flex text-ink no-underline lg:flex-col">
        <SceneArt scene={scene} className="w-[120px] shrink-0 lg:aspect-[390/180] lg:w-full" />
        <span className="flex min-h-[112px] flex-col justify-center gap-2 px-4 py-3.5 lg:min-h-0 lg:px-5 lg:pt-5 lg:pb-4">
          <span className="font-display text-[21px] leading-[1.25] text-balance">{route.title}</span>
          <span className="text-label text-ink-3">
            스팟 {route.spots.length}곳, {formatDate(route.createdAt)}
          </span>
        </span>
      </Link>
      <div className="flex items-center justify-between border-t-[1.5px] border-line py-1 pr-2.5 pl-4">
        <span
          className={`inline-flex h-[26px] items-center rounded-[13px] px-2.5 text-caption font-bold ${
            isPublic ? "bg-badge-on text-badge-on-ink" : "bg-badge-off text-ink-2"
          }`}
        >
          {isPublic ? "공개" : "비공개"}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={isPublic}
          onClick={onToggle}
          className="flex min-h-12 items-center gap-2.5 text-label font-medium"
        >
          갤러리에 공개
          <span className={`relative block h-7 w-12 rounded-[14px] ${isPublic ? "bg-leaf" : "bg-control"}`}>
            <span
              className={`absolute top-[3px] size-[22px] rounded-pill bg-white transition-[left] ${
                isPublic ? "left-[23px]" : "left-[3px]"
              }`}
            />
          </span>
        </button>
      </div>
    </article>
  );
}
