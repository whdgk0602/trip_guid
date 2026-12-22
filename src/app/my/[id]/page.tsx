"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { splitTitle } from "@/components/ShareCard";
import { SiteHeader } from "@/components/SiteHeader";
import { SpotRoute } from "@/components/SpotRoute";
import { Stamp } from "@/components/Stamp";
import { getOrCreateAnonymousId } from "@/lib/anonymousId";
import { compressPhoto } from "@/lib/checkinPhoto";
import {
  addCheckin,
  buildTravelogue,
  isRouteComplete,
  loadCheckins,
  loadTravelogue,
  persistCheckinsWithPhotoFallback,
  persistTravelogue,
  type Checkin,
} from "@/lib/checkins";
import { CATEGORY_FILE, toCardCourse, toCategory, type Spot } from "@/lib/course";
import { loadSavedRoutes, type SavedRoute } from "@/lib/savedRoutes";
import { SCENES } from "@/lib/scenes";
import { getTier, type Tier } from "@/lib/tier";
import { requestAiTravelogue } from "@/lib/travelogueClient";

const KOREAN_COUNT = ["영", "한", "두", "세", "네", "다섯"];
const CATEGORY_TEXT: Record<string, string> = {
  카페: "text-cafe",
  식당: "text-food",
  공원: "text-park",
  명소: "text-landmark",
  문화: "text-culture",
};

/** 모눈 점 종이 (체크인한 카드) */
const DOT_PAPER = {
  backgroundImage: "radial-gradient(circle, #C9D3CC 1.2px, transparent 1.3px)",
  backgroundSize: "16px 16px",
};

function stampDate(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  return `${d.getMonth() + 1}.${d.getDate()}`;
}

function longDate(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
}

function InfoNote({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex gap-2 rounded-[14px] px-4 py-3.5 text-label leading-[1.55] text-ink-2 ${className}`}>
      <Icon name="info" size={18} className="mt-0.5" />
      <span>{children}</span>
    </div>
  );
}

type TravelogueStatus = "idle" | "generating" | "fallback";

export default function CourseDetailPage() {
  const params = useParams<{ id: string }>();
  const [anonymousId, setAnonymousId] = useState("");
  const [tier, setTier] = useState<Tier | null>(null);
  const [route, setRoute] = useState<SavedRoute | null | undefined>(undefined);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [travelogue, setTravelogue] = useState<string | null>(null);
  /** generating: AI 요청 중 / fallback: AI 실패로 기본 문장을 보여주는 중 (저장 안 함 → 다시 시도 가능) */
  const [travelogueStatus, setTravelogueStatus] = useState<TravelogueStatus>("idle");
  const [view, setView] = useState<"checkin" | "story">("checkin");
  const [selected, setSelected] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoNotice, setPhotoNotice] = useState<string | null>(null);
  const [justStamped, setJustStamped] = useState<string | null>(null);
  const [showCourse, setShowCourse] = useState(false);
  const courseRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = getOrCreateAnonymousId(localStorage);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnonymousId(id);
    setTier(getTier(localStorage, id));
    const found = loadSavedRoutes(localStorage, id).find((r) => r.id === params.id) ?? null;
    setRoute(found);
    if (found) {
      setCheckins(loadCheckins(localStorage, id, found.id));
      const saved = loadTravelogue(localStorage, id, found.id);
      setTravelogue(saved);
      if (saved) setView("story");
    }
  }, [params.id]);

  if (route === undefined || tier === null) return <div className="min-h-screen bg-paper" />;

  if (route === null) {
    return (
      <div className="flex min-h-screen flex-col bg-paper text-ink">
        <SiteHeader />
        <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
          <h1 className="font-display text-title-2 font-normal">코스를 찾을 수 없어요</h1>
          <p className="text-body text-ink-2">이 브라우저에 저장된 코스가 아니거나 지워졌어요.</p>
          <Link href="/my" className="font-bold underline underline-offset-4">
            내 코스로 돌아가기
          </Link>
        </main>
      </div>
    );
  }

  const card = toCardCourse(route);
  const sky = SCENES[card.scene].sky;
  const titleLines = splitTitle(route.title, 2);
  const isPremium = tier === "premium";
  const checkedIds = new Set(checkins.map((c) => c.spotId));
  const checkedCount = route.spots.filter((s) => checkedIds.has(s.id)).length;
  const complete = isRouteComplete(route.spots, checkins);
  const firstOpen = route.spots.find((s) => !checkedIds.has(s.id))?.id ?? null;
  const current = selected && !checkedIds.has(selected) ? selected : firstOpen;

  async function handlePhotoChange(file: File | null) {
    if (!file) return;
    const dataUrl = await compressPhoto(file);
    if (!dataUrl) {
      setPhotoNotice("이 사진은 읽을 수 없어요. 다른 사진을 골라주세요.");
      return;
    }
    setPhotoNotice(null);
    setPhoto(dataUrl);
  }

  /** "다녀왔어요"만 눌러도 완료 — 메모·사진은 선택 (README 3장) */
  function handleCheckin(spotId: string) {
    if (!route) return;
    const updated = addCheckin(checkins, spotId, note.trim(), photo ?? undefined, new Date().toISOString());
    const { saved, photoDropped } = persistCheckinsWithPhotoFallback(
      localStorage,
      anonymousId,
      route.id,
      updated,
      spotId,
    );
    setCheckins(saved);
    setJustStamped(spotId);
    setSelected(null);
    setNote("");
    setPhoto(null);
    setPhotoNotice(
      photoDropped ? "브라우저 저장 공간이 부족해 이 사진은 저장하지 못했어요. 기록은 저장됐어요." : null,
    );
  }

  async function handleGenerateTravelogue() {
    if (!route || travelogueStatus === "generating") return;
    setView("story");
    setTravelogueStatus("generating");
    const aiText = await requestAiTravelogue(route, checkins);
    if (aiText) {
      setTravelogue(aiText);
      persistTravelogue(localStorage, anonymousId, route.id, aiText);
      setTravelogueStatus("idle");
    } else {
      // AI를 쓸 수 없을 때는 기록을 엮은 기본 여행기를 보여주되 저장하지 않아, 나중에 다시 시도할 수 있게
      setTravelogue(buildTravelogue(route.title, route.spots, checkins));
      setTravelogueStatus("fallback");
    }
  }

  const backLink = (
    <Link
      href="/my"
      className="-ml-1 inline-flex min-h-11 items-center gap-2 text-body font-medium lg:text-label lg:font-bold"
    >
      <Icon name="back" size={22} />
      내 코스
    </Link>
  );

  const title = (
    <h1 className="mt-5 font-display text-title-1 font-normal tracking-[-0.01em] lg:text-[44px] lg:leading-[1.16]">
      {titleLines.map((l) => (
        <span key={l} className="block">
          {l}
        </span>
      ))}
    </h1>
  );

  // ── 무료: 잠김 ──────────────────────────────────────────────
  if (!isPremium) {
    return (
      <div className="flex min-h-screen flex-col bg-paper text-ink" style={{ "--sky": sky } as React.CSSProperties}>
        <div className="bg-(--sky)">
          <SiteHeader />
          <div className="mx-auto max-w-[1200px] px-5 pb-8 lg:px-6">
            {backLink}
            {title}
          </div>
        </div>
        <main className="mx-auto flex w-full max-w-[640px] flex-col gap-5 px-4 pt-6 pb-10">
          <div aria-hidden className="rounded-[24px] bg-surface p-6" style={DOT_PAPER}>
            <div className="flex items-center gap-3">
              {(["seongsu", "yeonnam"] as const).map((s, i) => (
                <div
                  key={s}
                  className="w-[38%] bg-white p-1.5 pb-5 shadow-photo"
                  style={{ rotate: i === 0 ? "-4deg" : "3deg" }}
                >
                  <div className="aspect-square overflow-hidden" style={{ background: SCENES[s].sky }}>
                    <img src={`/scenes/${s}.svg`} alt="" className="h-full w-full object-cover object-bottom" />
                  </div>
                </div>
              ))}
              <Stamp date={stampDate()} size={84} />
            </div>
            <p className="mt-6 font-memo text-memo">“오늘 지나온 길에 한 줄씩 남겨 보세요.”</p>
          </div>
          <div className="flex flex-col gap-2 px-1">
            <h2 className="font-display text-title-2 font-normal">다녀온 길을 기록으로 남겨 보세요</h2>
            <p className="text-body text-ink-2">
              스팟마다 도장을 찍고 메모와 사진을 남길 수 있어요. 모두 다녀오면 AI가 여행기도 써 드려요.
            </p>
          </div>
          <Link
            href="/plan"
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-pill bg-route font-display text-button text-white no-underline hover:text-white"
          >
            <Icon name="lock" />
            프리미엄 살펴보기
          </Link>
          <button
            type="button"
            onClick={() => {
              setShowCourse(true);
              requestAnimationFrame(() => courseRef.current?.scrollIntoView({ behavior: "smooth" }));
            }}
            className="mx-auto min-h-11 px-3 font-display text-[18px] underline underline-offset-4"
          >
            코스만 볼게요
          </button>
          {showCourse && (
            <div ref={courseRef} className="flex flex-col gap-4 pt-2">
              <p className="px-1 text-body text-ink-2">{route.intro}</p>
              <SpotRoute spots={route.spots} />
            </div>
          )}
        </main>
      </div>
    );
  }

  // ── 여행기 ────────────────────────────────────────────────
  if (view === "story") {
    const lastAt = checkins
      .map((c) => c.at)
      .filter((at): at is string => Boolean(at))
      .sort()
      .pop();
    const photos = route.spots
      .map((s) => checkins.find((c) => c.spotId === s.id)?.photo)
      .filter((p): p is string => Boolean(p))
      .slice(0, 3);

    if (travelogueStatus === "generating") {
      return (
        <div className="flex min-h-screen flex-col bg-sky-park text-ink">
          <SiteHeader premium />
          <main
            role="status"
            className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col items-center justify-center gap-6 px-6 pb-20 text-center"
          >
            <Stamp date={stampDate(lastAt)} size={120} animate />
            <h1 className="font-display text-title-1 font-normal lg:text-title-1-lg">
              메모를 모아
              <br />
              여행기를 쓰고 있어요
            </h1>
            <p className="text-body text-[#35544A]">
              다녀온 {KOREAN_COUNT[route.spots.length] ?? route.spots.length} 곳을 순서대로 떠올리는 중이에요
            </p>
          </main>
        </div>
      );
    }

    return (
      <div className="flex min-h-screen flex-col bg-sky-park text-ink">
        <SiteHeader premium />
        <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-4 px-4 pb-10 lg:px-6">
          <button
            type="button"
            onClick={() => setView("checkin")}
            className="-ml-1 inline-flex min-h-11 items-center gap-2 self-start text-label font-bold"
          >
            <Icon name="back" size={22} />
            체크인 기록
          </button>
          <article className="flex flex-col gap-8 rounded-sheet bg-surface px-6 py-8 lg:flex-row lg:items-center lg:gap-16 lg:px-16 lg:py-16">
            <div className="flex flex-1 flex-col gap-5">
              <p className="text-label font-bold text-route">
                {longDate(lastAt)}, {card.from}
              </p>
              <h1 className="font-display text-title-1 font-normal lg:text-[56px] lg:leading-[1.16]">
                {card.from}에서 {card.to}까지
                <br />
                걸은 날
              </h1>
              <p className="text-story whitespace-pre-line">{travelogue}</p>
              {travelogueStatus === "fallback" && (
                <InfoNote className="bg-mute">지금은 AI가 여행기를 쓰지 못해서 기본 문장으로 채워 두었어요.</InfoNote>
              )}
            </div>
            <div
              aria-hidden
              className="relative flex min-h-[200px] flex-wrap items-center justify-center gap-3 lg:w-[420px] lg:shrink-0"
            >
              {photos.map((p, i) => (
                <div
                  key={i}
                  className="w-[46%] bg-white p-1.5 pb-5 shadow-photo lg:w-[48%]"
                  style={{ rotate: `${[-3, 4, -2][i]}deg` }}
                >
                  <img src={p} alt="" className="aspect-square w-full object-cover" />
                </div>
              ))}
              <Stamp date={stampDate(lastAt)} size={116} rotate={-12} />
            </div>
          </article>
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={handleGenerateTravelogue}
              className={
                travelogueStatus === "fallback"
                  ? "flex min-h-[54px] w-full items-center justify-center gap-2 rounded-pill bg-route px-8 font-display text-button text-white lg:w-auto"
                  : "inline-flex min-h-11 items-center gap-1.5 px-3 text-[15px] font-bold underline underline-offset-4"
              }
            >
              <Icon name="again" size={18} />
              AI로 다시 만들기
            </button>
          </div>
        </main>
      </div>
    );
  }

  // ── 체크인 ────────────────────────────────────────────────
  const remaining = route.spots.length - checkedCount;

  const hero = (
    <div className={`overflow-hidden lg:rounded-[32px] ${complete ? "bg-sun" : "bg-(--sky)"}`}>
      <div className="px-5 pt-2 pb-8 lg:px-9 lg:pt-9">
        {backLink}
        {title}
        <Progress spots={route.spots} checked={checkedIds} />
        {complete ? (
          <div className="mt-5 flex flex-col gap-4">
            <p className="font-display text-title-3">
              {KOREAN_COUNT[route.spots.length] ?? route.spots.length} 정거장 모두 다녀왔어요!
            </p>
            <button
              type="button"
              onClick={handleGenerateTravelogue}
              className="flex min-h-[54px] items-center justify-center gap-2 rounded-pill bg-ink px-6 font-display text-button text-white"
            >
              <Icon name="pen" />
              AI 여행기 만들기
            </button>
          </div>
        ) : (
          <>
            <p className="mt-4 text-body">
              {route.spots.length}곳 중 {checkedCount}곳을 다녀왔어요. {KOREAN_COUNT[remaining] ?? remaining} 정거장
              남았어요.
            </p>
            <InfoNote className="mt-5 hidden bg-surface/80 lg:flex">
              모두 다녀오면 AI가 오늘의 메모로 여행기를 써 드려요.
            </InfoNote>
          </>
        )}
      </div>
      <img src={`/scenes/${card.scene}.svg`} alt="" className="hidden w-full lg:block" />
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink" style={{ "--sky": sky } as React.CSSProperties}>
      <div className={complete ? "bg-sun lg:bg-transparent" : "bg-(--sky) lg:bg-transparent"}>
        <SiteHeader premium />
      </div>
      <main className="mx-auto flex w-full max-w-[1200px] flex-col lg:flex-row lg:items-start lg:gap-14 lg:px-6 lg:pt-4 lg:pb-16">
        <div className="lg:sticky lg:top-4 lg:w-[488px] lg:shrink-0">{hero}</div>

        <div className="flex min-w-0 flex-1 flex-col gap-4 px-4 pt-5 pb-10 lg:p-0">
          {photoNotice && (
            <p role="alert" className="rounded-[14px] bg-food-bg px-4 py-3 text-label font-medium text-danger">
              {photoNotice}
            </p>
          )}
          <ol>
            {route.spots.map((spot, i) => {
              const checkin = checkins.find((c) => c.spotId === spot.id);
              const prevDone = i > 0 && checkedIds.has(route.spots[i - 1].id);
              return (
                <li key={spot.id} className="relative flex gap-3.5 pb-3.5">
                  {i > 0 && (
                    <span
                      aria-hidden
                      className={`absolute top-0 left-3 h-[37px] w-2.5 ${prevDone ? "bg-route-bright" : "bg-route-off"}`}
                    />
                  )}
                  {i < route.spots.length - 1 && (
                    <span
                      aria-hidden
                      className={`absolute top-[37px] bottom-0 left-3 w-2.5 ${checkin ? "bg-route-bright" : "bg-route-off"}`}
                    />
                  )}
                  {checkin ? (
                    <span className="relative mt-5 flex size-[34px] shrink-0 items-center justify-center rounded-pill bg-ink text-sun">
                      <Icon name="check" size={18} label="다녀옴" />
                    </span>
                  ) : (
                    <span className="relative mt-5 flex size-[34px] shrink-0 items-center justify-center rounded-pill border-4 border-ink bg-surface font-display text-[17px]">
                      {i + 1}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    {checkin ? (
                      <DoneCard spot={spot} checkin={checkin} animate={justStamped === spot.id} />
                    ) : current === spot.id ? (
                      <form
                        className="flex flex-col gap-3 rounded-card bg-surface p-4"
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleCheckin(spot.id);
                        }}
                      >
                        <SpotHead spot={spot} />
                        <label htmlFor={`note-${spot.id}`} className="mt-1 text-label font-bold">
                          한 줄 메모
                        </label>
                        <input
                          id={`note-${spot.id}`}
                          value={note}
                          maxLength={200}
                          onChange={(e) => setNote(e.target.value)}
                          placeholder="어떤 순간이 기억에 남았나요?"
                          className="h-12 rounded-field border-[1.5px] border-control bg-surface px-4 text-body placeholder:text-ink-3"
                        />
                        {photo ? (
                          <div className="flex items-center gap-3">
                            <img src={photo} alt="고른 사진" className="size-20 rounded-field object-cover" />
                            <button
                              type="button"
                              onClick={() => setPhoto(null)}
                              className="min-h-11 px-2 text-label font-bold underline underline-offset-4"
                            >
                              사진 빼기
                            </button>
                          </div>
                        ) : (
                          <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-field border-2 border-dashed border-ink-3 font-display text-[18px] focus-within:outline-3 focus-within:outline-ink">
                            <Icon name="cam" />
                            사진 1장 넣기
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={(e) => void handlePhotoChange(e.target.files?.[0] ?? null)}
                            />
                          </label>
                        )}
                        <button
                          type="submit"
                          className="flex min-h-[54px] items-center justify-center rounded-pill bg-route font-display text-button text-white"
                        >
                          다녀왔어요
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(spot.id);
                          setNote("");
                          setPhoto(null);
                        }}
                        className="block w-full rounded-card bg-surface p-4 text-left"
                        aria-label={`${spot.name} 기록하기`}
                      >
                        <SpotHead spot={spot} />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          {!complete && (
            <InfoNote className="bg-mute lg:hidden">모두 다녀오면 AI가 오늘의 메모로 여행기를 써 드려요.</InfoNote>
          )}
          {travelogue && (
            <button
              type="button"
              onClick={() => setView("story")}
              className="min-h-11 self-start px-1 font-bold underline underline-offset-4"
            >
              여행기 다시 보기
            </button>
          )}
        </div>
      </main>
    </div>
  );
}

function SpotHead({ spot }: { spot: Spot }) {
  const category = toCategory(spot.category);
  return (
    <div className="flex items-start gap-3.5">
      <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
        <span className={`text-label font-bold ${CATEGORY_TEXT[category]}`}>{category}</span>
        <h3 className="font-display text-title-3">{spot.name}</h3>
      </div>
      <img src={`/categories/${CATEGORY_FILE[category]}.svg`} alt="" className="size-12 shrink-0 rounded-[14px]" />
    </div>
  );
}

function DoneCard({ spot, checkin, animate }: { spot: Spot; checkin: Checkin; animate: boolean }) {
  const category = toCategory(spot.category);
  return (
    <article className="flex gap-3 rounded-card bg-surface p-4" style={DOT_PAPER}>
      <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
        <span className={`text-label font-bold ${CATEGORY_TEXT[category]}`}>{category}</span>
        <h3 className="font-display text-title-3">{spot.name}</h3>
        {checkin.note && <p className="mt-1 font-memo text-memo break-words">{checkin.note}</p>}
        <div className="mt-2">
          <Stamp date={stampDate(checkin.at)} animate={animate} />
        </div>
      </div>
      {checkin.photo && (
        <div
          className="w-[42%] max-w-[200px] shrink-0 self-start bg-white p-1.5 pb-5 shadow-photo"
          style={{ rotate: "2deg" }}
        >
          <img src={checkin.photo} alt={`${spot.name}에서 찍은 사진`} className="aspect-square w-full object-cover" />
        </div>
      )}
    </article>
  );
}

function Progress({ spots, checked }: { spots: Spot[]; checked: Set<string> }) {
  return (
    <ol aria-label="다녀온 정거장" className="mt-5 flex items-center">
      {spots.map((s, i) => {
        const done = checked.has(s.id);
        const nextDone = i < spots.length - 1 && done && checked.has(spots[i + 1].id);
        return (
          <li key={s.id} className={`flex items-center ${i < spots.length - 1 ? "flex-1" : ""}`}>
            <span
              role="img"
              aria-label={`${s.name} ${done ? "다녀옴" : "아직"}`}
              className={`block size-[22px] shrink-0 rounded-pill border-4 ${done ? "border-ink bg-sun" : "border-control bg-white"}`}
            />
            {i < spots.length - 1 && (
              <span aria-hidden className={`h-2 flex-1 ${nextDone ? "bg-route-bright" : "bg-route-off"}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
