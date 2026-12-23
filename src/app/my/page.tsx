"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FilterTabs } from "@/components/FilterTabs";
import { EmptyState } from "@/components/SceneStrip";
import { SiteHeader } from "@/components/SiteHeader";
import { CoverImage } from "@/components/SpotPhoto";
import { StorageNotice } from "@/components/StorageNotice";
import { container, pageTitle, primaryButton } from "@/components/ui";
import { getOrCreateAnonymousId } from "@/lib/anonymousId";
import { loadCheckins } from "@/lib/checkins";
import { coverPhoto } from "@/lib/course";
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

const FILTERS: readonly (readonly [VisibilityFilter, string])[] = [
  ["all", "전체"],
  ["public", "공개"],
  ["private", "비공개"],
];

export default function MyPage() {
  const [routes, setRoutes] = useState<SavedRoute[] | null>(null);
  const [anonymousId, setAnonymousId] = useState("");
  const [filter, setFilter] = useState<VisibilityFilter>("all");
  const [toast, setToast] = useState("");
  /** 코스 id → 체크인에 올린 첫 사진. 없으면 공용 이미지 */
  const [covers, setCovers] = useState<Record<string, string | undefined>>({});

  useEffect(() => {
    const id = getOrCreateAnonymousId(localStorage);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnonymousId(id);
    const loaded = loadSavedRoutes(localStorage, id);
    setRoutes(loaded);
    setCovers(
      Object.fromEntries(loaded.map((r) => [r.id, loadCheckins(localStorage, id, r.id).find((c) => c.photo)?.photo])),
    );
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

  /** 누르는 즉시 바꾸고, 서버 반영에 실패하면 되돌린 뒤 알려준다 (전달 문서 6장) */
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
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className={`${container} pt-5 pb-8 lg:pt-11 lg:pb-16`}>
        <h1 className={pageTitle}>내 코스</h1>
        {routes === null ? null : routes.length === 0 ? (
          <EmptyState
            title="아직 만든 코스가 없어요"
            description="오늘 지나온 길 하나면 충분해요"
            action={
              <Link href="/" className={`${primaryButton} px-7`}>
                코스 만들러 가기
              </Link>
            }
          />
        ) : (
          <>
            <div className="mt-2 lg:mt-3 lg:mb-7">
              <FilterTabs label="공개 범위로 거르기" options={FILTERS} value={filter} onChange={setFilter} />
            </div>

            {toast && (
              <p role="alert" className="mt-4 rounded-control bg-surface px-3.5 py-3 text-meta text-danger lg:mb-6">
                {toast}
              </p>
            )}

            {visibleRoutes.length === 0 ? (
              <p className="py-12 text-center text-[15px] text-text-mute">
                {filter === "public" ? "공개한 코스가 없어요" : "비공개 코스가 없어요"}
              </p>
            ) : (
              <ul className="lg:grid lg:grid-cols-[repeat(auto-fill,minmax(320px,1fr))] lg:gap-x-5 lg:gap-y-9">
                {visibleRoutes.map((route) => (
                  <li key={route.id} className="min-w-0">
                    <RouteCard route={route} cover={covers[route.id]} onToggle={() => void toggleVisibility(route)} />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        {routes !== null && (
          <div className="pt-[18px] lg:pt-10">
            <StorageNotice />
          </div>
        )}
      </main>
    </div>
  );
}

/** 모바일은 사진 왼쪽·글 오른쪽 한 줄, 데스크톱은 사진 아래 글 */
function RouteCard({ route, cover, onToggle }: { route: SavedRoute; cover?: string; onToggle: () => void }) {
  const isPublic = route.visibility === "public";
  const photo = coverPhoto(route.spots);
  return (
    <article className="flex gap-3.5 border-b border-line py-[18px] lg:block lg:border-0 lg:py-0">
      <Link href={`/my/${route.id}`} tabIndex={-1} aria-hidden className="block w-24 shrink-0 lg:w-auto">
        <CoverImage
          src={cover ?? photo?.url}
          contain={!cover && !photo?.canExport}
          className="h-24 rounded-control lg:h-[230px]" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          href={`/my/${route.id}`}
          className="text-body leading-[1.45] font-semibold break-words no-underline lg:mt-3 lg:text-[17px]"
        >
          {route.title}
        </Link>
        <div className="mt-auto -mb-2.5 flex items-center justify-between gap-2 lg:mb-0">
          <span className="text-caption text-text-mute lg:text-meta">
            {route.spots.length}곳, {formatDate(route.createdAt)}
            {!cover && photo && <span className="block text-[12px]">사진 {photo.credit}</span>}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={isPublic}
            aria-label={`${route.title} 갤러리에 공개`}
            onClick={onToggle}
            className="flex min-h-11 shrink-0 items-center gap-2 text-meta text-text-sub"
          >
            {isPublic ? "공개" : "비공개"}
            <span className={`relative block h-6 w-[42px] rounded-full ${isPublic ? "bg-primary" : "bg-[#8A8A8A]"}`}>
              <span
                className={`absolute top-[3px] size-[18px] rounded-full bg-white transition-[left] ${
                  isPublic ? "left-[21px]" : "left-[3px]"
                }`}
              />
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}
