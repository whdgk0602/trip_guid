"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getGenerateErrorView, toGenerateErrorCode, type GenerateErrorCode } from "./generateError";
import { getLoadingStep, LOADING_STEPS, LOADING_TIPS } from "./loadingPhase";
import SaveModal from "./SaveModal";
import ShareModal from "./ShareModal";
import { Icon } from "@/components/Icon";
import { splitTitle } from "@/components/ShareCard";
import { SiteHeader } from "@/components/SiteHeader";
import { SpotRoute } from "@/components/SpotRoute";
import { StationSign } from "@/components/StationSign";
import { getOrCreateAnonymousId } from "@/lib/anonymousId";
import { toCardCourse, toCategory, type CourseMeta, type LockedSpot, type Spot } from "@/lib/course";
import { publishToGallery } from "@/lib/galleryClient";
import { addSavedRoute, loadSavedRoutes, persistSavedRoutes, type Visibility } from "@/lib/savedRoutes";
import { SCENES } from "@/lib/scenes";
import { getTier, type Tier } from "@/lib/tier";

type GenerateResponse = CourseMeta & {
  title: string;
  intro: string;
  spots: Spot[];
  /** 등급 기준 요청 개수 — 주변 장소가 부족하면 spots가 이보다 적음 */
  requestedSpotCount?: number;
  /** 무료 등급에서 잠긴 칸 (카테고리만) */
  locked?: LockedSpot[];
  /** 갤러리 게시용 서버 서명 */
  signature?: string;
};


const primaryButton =
  "flex min-h-[54px] items-center justify-center gap-2 rounded-pill bg-route px-[22px] font-display text-button text-white no-underline hover:text-white";
const secondaryButton =
  "flex min-h-[54px] items-center justify-center gap-2 rounded-pill border-2 border-ink px-[22px] font-display text-button text-ink no-underline";

const KOREAN_COUNT = ["", "한", "두", "세", "네", "다섯"];

export default function GenerateClient({ text }: { text: string }) {
  const [elapsed, setElapsed] = useState(0);
  const [course, setCourse] = useState<GenerateResponse | null>(null);
  const [modal, setModal] = useState<"save" | "share" | null>(null);
  const [saved, setSaved] = useState(false);
  const [tier, setTier] = useState<Tier>("free");
  const [errorCode, setErrorCode] = useState<GenerateErrorCode | null>(null);
  const [attempt, setAttempt] = useState(0);
  const saveButtonRef = useRef<HTMLButtonElement>(null);
  const shareButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const anonymousId = getOrCreateAnonymousId(localStorage);
    const currentTier = getTier(localStorage, anonymousId);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTier(currentTier);

    const startedAt = Date.now();
    const timer = setInterval(() => setElapsed(Date.now() - startedAt), 200);

    let cancelled = false;
    fetch("/api/routes/generate", {
      method: "POST",
      body: JSON.stringify({ text, tier: currentTier }),
    })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (cancelled) return;
        clearInterval(timer);
        if (response.ok) setCourse(data as GenerateResponse);
        else setErrorCode(toGenerateErrorCode(data));
      })
      .catch(() => {
        if (cancelled) return;
        clearInterval(timer);
        setErrorCode("UPSTREAM_ERROR");
      });

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [text, attempt]);

  function handleRetry() {
    setErrorCode(null);
    setCourse(null);
    setSaved(false);
    setElapsed(0);
    setAttempt((n) => n + 1);
  }

  function handleSave(visibility: Visibility) {
    if (!course) return;
    const anonymousId = getOrCreateAnonymousId(localStorage);
    const existing = loadSavedRoutes(localStorage, anonymousId);
    // 응답의 places·locked 등은 저장하지 않는다 — 보여줄 코스와 서명 대상만
    const { title, intro, spots, signature, from, to, scene } = course;
    const updated = addSavedRoute(existing, { title, intro, spots, signature, from, to, scene }, visibility);
    persistSavedRoutes(localStorage, anonymousId, updated);
    setSaved(true);
    if (visibility === "public") {
      // 실패해도 로컬 저장은 유지 — 마이페이지 방문 시 다시 동기화됨
      void publishToGallery(updated[updated.length - 1], anonymousId);
    }
  }

  if (errorCode) {
    const view = getGenerateErrorView(errorCode);
    const fix = (
      <Link key="fix" href={`/?text=${encodeURIComponent(text)}`} className={primaryButton}>
        문장 고치기
      </Link>
    );
    const retry = (
      <button key="retry" type="button" onClick={handleRetry} className={secondaryButton}>
        다시 시도
      </button>
    );
    const buttons = view.retryFirst
      ? [
          <button key="retry" type="button" onClick={handleRetry} className={primaryButton}>
            다시 시도
          </button>,
          <Link key="fix" href={`/?text=${encodeURIComponent(text)}`} className={secondaryButton}>
            문장 고치기
          </Link>,
        ]
      : [fix, retry];

    return (
      <div className="flex min-h-screen flex-col bg-paper text-ink">
        <SiteHeader />
        <main
          role="alert"
          className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-5 pt-7 pb-8 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-[72px] lg:gap-y-10 lg:px-6 lg:pt-14"
        >
          <div className="lg:flex-[1_1_420px]">
            <img src={view.art} alt="" width={350} height={190} className="w-full max-w-[350px] lg:max-w-none" />
          </div>
          <div className="flex flex-col gap-6 lg:flex-[1_1_420px] lg:gap-[18px]">
            <div className="flex flex-col gap-2.5 lg:gap-[18px]">
              <h1 className="font-display text-[32px] leading-[1.16] font-normal tracking-[-0.01em] lg:text-[48px]">
                {view.title}
              </h1>
              <p className="text-body text-ink-2 lg:text-[18px]">{view.description}</p>
            </div>
            <div className="rounded-[14px] border-[1.5px] border-line bg-surface px-4 py-3.5">
              <div className="mb-1 text-caption font-bold text-ink-3">적어주신 문장</div>
              <p className="text-body break-words">{text}</p>
            </div>
            <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap [&>*]:lg:px-8">{buttons}</div>
          </div>
        </main>
      </div>
    );
  }

  if (!course) return <LoadingView elapsed={elapsed} />;

  const card = toCardCourse(course);
  const sky = SCENES[card.scene].sky;
  const locked = course.locked ?? [];
  const requested = course.requestedSpotCount;
  const isFew = requested !== undefined && course.spots.length < requested;
  const titleLines = splitTitle(course.title, 2);

  const heroText = (
    <div className="flex flex-col gap-3.5 px-5 pt-5 lg:gap-[18px] lg:px-9 lg:pt-9 lg:pb-2">
      <StationSign from={card.from} to={card.to} />
      <h1 className="font-display text-title-1 font-normal tracking-[-0.01em] break-words lg:text-[50px] lg:leading-[1.16]">
        {titleLines.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </h1>
      <p className="text-body font-medium lg:text-[18px]">{course.intro}</p>
    </div>
  );

  const actions = (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap">
        <button
          ref={saveButtonRef}
          type="button"
          onClick={() => setModal("save")}
          disabled={saved}
          className={`${primaryButton} lg:flex-[1_1_160px] disabled:opacity-70`}
        >
          <Icon name={saved ? "check" : "save"} />
          {saved ? "저장했어요" : "저장하기"}
        </button>
        <button
          ref={shareButtonRef}
          type="button"
          onClick={() => setModal("share")}
          className={`${secondaryButton} lg:flex-[1_1_200px]`}
        >
          <Icon name="share" />
          공유 카드 만들기
        </button>
      </div>
      <div className="flex justify-center lg:justify-start">
        <button
          type="button"
          onClick={handleRetry}
          className="inline-flex min-h-11 items-center gap-1.5 px-3 text-[15px] font-bold underline underline-offset-4 lg:pl-1"
        >
          <Icon name="again" size={18} />
          다시 만들기
        </button>
      </div>
    </div>
  );

  const upsell = locked.length > 0 && (
    <aside className="flex flex-col gap-3.5 rounded-[20px] bg-sun p-5">
      <div>
        <h2 className="font-display text-[23px] leading-[1.22] font-normal">
          이 길엔 {KOREAN_COUNT[locked.length] ?? locked.length} 정거장이 더 있어요
        </h2>
        <p className="mt-1.5 text-[15px] leading-[1.6]">
          프리미엄이면 {[...new Set(locked.map((s) => toCategory(s.category)))].join("·")}까지,{" "}
          {course.spots.length + locked.length}곳을 모두 볼 수 있어요.
        </p>
      </div>
      <Link
        href="/plan"
        className="flex min-h-11 items-center self-start rounded-[22px] bg-ink px-5 font-display text-[17px] text-white no-underline hover:text-white"
      >
        프리미엄 살펴보기
      </Link>
    </aside>
  );

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink" style={{ "--sky": sky } as React.CSSProperties}>
      <div className="bg-(--sky) lg:bg-transparent">
        <SiteHeader premium={tier === "premium"} />
      </div>

      {modal === "save" && (
        <SaveModal
          onSave={handleSave}
          onClose={() => {
            setModal(null);
            saveButtonRef.current?.focus();
          }}
        />
      )}
      {modal === "share" && (
        <ShareModal
          course={card}
          tier={tier}
          onClose={() => {
            setModal(null);
            shareButtonRef.current?.focus();
          }}
        />
      )}

      <main className="mx-auto flex w-full max-w-[1200px] flex-col lg:flex-row lg:flex-wrap lg:items-start lg:gap-x-14 lg:gap-y-10 lg:px-6 lg:pt-4 lg:pb-16">
        <div className="min-w-0 lg:flex-[1_1_440px]">
          <div className="overflow-hidden bg-(--sky) lg:rounded-[32px]">
            {heroText}
            <img src={`/scenes/${card.scene}.svg`} alt="" className="mt-2 block w-full" />
          </div>
          <div className="hidden pt-6 lg:block">{actions}</div>
        </div>

        <div className="flex min-w-0 flex-col gap-4 px-4 pt-[18px] pb-9 lg:flex-[1_1_440px] lg:px-0 lg:pt-0 lg:pb-0">
          <p className="hidden pl-12 text-body leading-[1.5] text-ink-2 lg:block">“{text}”</p>
          {isFew && (
            <div className="flex gap-2 rounded-[14px] bg-mute px-4 py-3.5 text-label leading-[1.55] text-ink-2">
              <Icon name="info" size={18} />
              <span>주변 장소가 적어 {course.spots.length}개만 담았어요</span>
            </div>
          )}
          <SpotRoute spots={course.spots} locked={locked} />
          {upsell}
          <div className="pt-2 lg:hidden">{actions}</div>
        </div>
      </main>
    </div>
  );
}

function LoadingView({ elapsed }: { elapsed: number }) {
  const step = getLoadingStep(elapsed);
  const tip = LOADING_TIPS[Math.floor(elapsed / 4000) % LOADING_TIPS.length];

  const steps = (
    <ol>
      {LOADING_STEPS.map((s, i) => {
        const done = i < step;
        const current = i === step;
        return (
          <li key={s.title} className={`relative flex gap-4 ${i < LOADING_STEPS.length - 1 ? "pb-[22px]" : ""}`}>
            {i < LOADING_STEPS.length - 1 && (
              <div
                aria-hidden
                className={`absolute top-5 -bottom-5 left-3 w-2.5 ${done ? "bg-route-bright" : "bg-route-off"}`}
              />
            )}
            <div className="relative size-[34px] shrink-0">
              {done ? (
                <div className="flex size-full items-center justify-center rounded-pill bg-ink text-white">
                  <Icon name="check" size={20} />
                </div>
              ) : current ? (
                <>
                  <div className="absolute inset-0 animate-ping rounded-pill bg-route-bright opacity-30" />
                  <div className="absolute inset-0 rounded-pill border-[9px] border-route bg-white" />
                </>
              ) : (
                <div className="size-full rounded-pill border-[3px] border-line-strong bg-white" />
              )}
            </div>
            <div className="pt-1">
              <div className={`font-display text-title-3 lg:text-[26px] ${done || current ? "text-ink" : "text-ink-3"}`}>
                {s.title}
              </div>
              {current && s.detail && <p className="text-label leading-[1.6] text-ink-2">{s.detail}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );

  const tipBox = (
    <div className="rounded-card bg-sun px-[18px] py-4 lg:mt-8 lg:max-w-[440px] lg:rounded-[20px] lg:px-[22px] lg:py-5">
      <div className="mb-1 text-caption font-bold lg:text-label">기다리는 동안, 알아 두면 좋은 것</div>
      <p className="text-body lg:text-[18px]">{tip}</p>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-sky-park text-ink">
      <div className="hidden lg:block">
        <SiteHeader />
      </div>
      <div
        role="status"
        aria-live="polite"
        className="mx-auto flex w-full max-w-[1200px] flex-col lg:flex-row lg:flex-wrap lg:items-start lg:justify-between lg:gap-x-20 lg:gap-y-8 lg:px-6 lg:pt-6 lg:pb-10"
      >
        <div className="px-6 pt-11 pb-5 lg:flex-[1_1_420px] lg:p-0">
          <h1 className="font-display text-title-1 font-normal tracking-[-0.01em] lg:text-[68px]">
            동네를 한 바퀴
            <br />
            돌아보고 있어요
          </h1>
          <p className="mt-2.5 text-body text-[#35544A] lg:mt-3.5 lg:text-[19px]">보통 10초 안에 완성돼요</p>
          <div className="hidden lg:block">{tipBox}</div>
          <span className="sr-only">{LOADING_STEPS[step].title}</span>
        </div>
        <div className="hidden rounded-sheet bg-paper p-8 lg:block lg:flex-[0_1_420px]">{steps}</div>
      </div>

      <BusScene />

      <div className="flex flex-1 flex-col justify-between gap-6 bg-paper px-6 py-7 lg:hidden">
        {steps}
        {tipBox}
      </div>
    </div>
  );
}

/** 버스는 제자리, 풍경 두 벌을 이은 띠가 흐른다 (README 3장 "생성 중") */
function BusScene() {
  return (
    <div aria-hidden className="relative mt-auto h-[182px] overflow-hidden lg:h-[230px]">
      <div className="absolute inset-y-0 left-0 flex w-max animate-scenery">
        {[0, 1, 2, 3].map((i) => (
          <img key={i} src="/scenes/yeonnam.svg" alt="" className="h-full w-auto max-w-none" />
        ))}
      </div>
      <img
        src="/bus.svg"
        alt=""
        className="absolute bottom-[6%] left-[38%] h-[24%] w-auto animate-bus lg:left-[45%]"
      />
    </div>
  );
}
