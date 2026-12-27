"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getGenerateErrorView, toGenerateErrorCode, type GenerateErrorCode } from "./generateError";
import { getLoadingArea, getLoadingStep, LOADING_STEPS, LOADING_TIPS } from "./loadingPhase";
import SaveModal from "./SaveModal";
import { Icon } from "@/components/Icon";
import { BusScene, SceneStrip } from "@/components/SceneStrip";
import { focusAfterClose } from "@/components/Modal";
import ShareModal from "@/components/ShareModal";
import { SiteHeader } from "@/components/SiteHeader";
import { CourseBody } from "@/components/CourseBody";
import { CourseCover } from "@/components/CourseCover";
import { container, noteBox, outlineButton, primaryButton, textButton } from "@/components/ui";
import { getOrCreateAnonymousId } from "@/lib/anonymousId";
import { routeLabel, splitTitle, toCardCourse, type CourseMeta, type Spot } from "@/lib/course";
import { publishToGallery } from "@/lib/galleryClient";
import { addSavedRoute, loadSavedRoutes, persistSavedRoutes, type Visibility } from "@/lib/savedRoutes";
import { getTier, type Tier } from "@/lib/tier";
import { tripQuery, type Trip } from "@/lib/trip";

type GenerateResponse = CourseMeta & {
  title: string;
  intro: string;
  spots: Spot[];
  /** 요청한 스팟 개수 — 주변 장소가 부족하면 spots가 이보다 적음 */
  requestedSpotCount?: number;
  /** 근처에 숙소가 없어 1박 2일 대신 당일로 만들었다 */
  dayTripOnly?: boolean;
  /** 갤러리 게시용 서버 서명 */
  signature?: string;
};

export default function GenerateClient({ text, trip }: { text: string; trip?: Trip }) {
  const [elapsed, setElapsed] = useState(0);
  const [course, setCourse] = useState<GenerateResponse | null>(null);
  const [modal, setModal] = useState<"save" | "share" | null>(null);
  const [saved, setSaved] = useState(false);
  /** 갤러리에 올라가 링크를 보낼 수 있게 된 코스 id */
  const [publicId, setPublicId] = useState<string | null>(null);
  const [tier, setTier] = useState<Tier>("free");
  const [errorCode, setErrorCode] = useState<GenerateErrorCode | null>(null);
  const [swapping, setSwapping] = useState<string | null>(null);
  const [swapFailed, setSwapFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  /** 이미 보여준 스팟 — "다시 만들기"에서 다른 곳을 고르게 서버에 알린다 */
  const seenRef = useRef<string[]>([]);
  /** 모달을 연 버튼 — 닫으면 여기로 초점을 돌려준다 */
  const openerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const anonymousId = getOrCreateAnonymousId(localStorage);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTier(getTier(localStorage, anonymousId));

    const startedAt = Date.now();
    const timer = setInterval(() => setElapsed(Date.now() - startedAt), 200);

    let cancelled = false;
    fetch("/api/routes/generate", {
      method: "POST",
      body: JSON.stringify({ text, trip, seen: seenRef.current }),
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
  }, [text, trip, attempt]);

  async function handleSwap(spotId: string) {
    if (!course) return;
    setSwapping(spotId);
    setSwapFailed(null);
    const { signature, requestedSpotCount, dayTripOnly, ...rest } = course;
    try {
      const response = await fetch("/api/routes/swap", {
        method: "POST",
        body: JSON.stringify({ course: rest, signature, spotId, seen: seenRef.current }),
      });
      if (!response.ok) throw new Error("swap failed");
      setCourse({ ...((await response.json()) as GenerateResponse), requestedSpotCount, dayTripOnly });
      seenRef.current = [...new Set([...seenRef.current, spotId])];
    } catch {
      setSwapFailed(spotId);
    }
    setSwapping(null);
  }

  function handleRetry() {
    if (course) seenRef.current = [...new Set([...seenRef.current, ...course.spots.map((s) => s.id)])];
    setErrorCode(null);
    setCourse(null);
    setSaved(false);
    setPublicId(null);
    setSwapFailed(null);
    setElapsed(0);
    setAttempt((n) => n + 1);
  }

  /** 공개로 저장해 갤러리에 올라갔으면 코스 id, 아니면 null */
  async function handleSave(visibility: Visibility): Promise<string | null> {
    if (!course) return null;
    const anonymousId = getOrCreateAnonymousId(localStorage);
    const existing = loadSavedRoutes(localStorage, anonymousId);
    // 보여줄 코스와 서명 대상만 저장한다
    const { title, intro, spots, signature, from, to, scene, trip: savedTrip } = course;
    const updated = addSavedRoute(existing, { title, intro, spots, signature, from, to, scene, trip: savedTrip }, visibility);
    persistSavedRoutes(localStorage, anonymousId, updated);
    setSaved(true);
    if (visibility !== "public") return null;
    // 실패해도 로컬 저장은 유지 — 마이페이지 방문 시 다시 동기화됨
    const route = updated[updated.length - 1];
    if (!(await publishToGallery(route, anonymousId))) return null;
    setPublicId(route.id);
    return route.id;
  }

  function openModal(kind: "save" | "share", opener: HTMLButtonElement) {
    openerRef.current = opener;
    setModal(kind);
  }

  function closeModal() {
    setModal(null);
    focusAfterClose(openerRef.current);
  }

  if (errorCode) {
    const view = getGenerateErrorView(errorCode);
    const fix = (
      <Link
        key="fix"
        href={`/?${tripQuery(text, trip)}`}
        className={`${view.retryFirst ? outlineButton : primaryButton} lg:flex-1`}
      >
        고쳐 적기
      </Link>
    );
    const retry = (
      <button
        key="retry"
        type="button"
        onClick={handleRetry}
        className={`${view.retryFirst ? primaryButton : outlineButton} lg:flex-1`}
      >
        다시 시도
      </button>
    );

    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main role="alert" className="mx-auto w-full max-w-[560px] px-5 pt-[72px] pb-12 lg:px-6 lg:pt-24">
          <h1 className="font-title text-[25px] leading-[1.4] font-normal tracking-[-0.03em] lg:text-[34px]">
            {view.title}
          </h1>
          <p className="mt-2.5 text-[15px] leading-[1.65] text-text-sub lg:text-body">{view.description}</p>
          <div className="my-7 rounded-control bg-surface px-4 py-3.5">
            <p className="text-caption text-text-mute">적어주신 내용</p>
            <p className="text-[15px] leading-[1.65] break-words lg:text-body">{text}</p>
          </div>
          <div className="flex flex-col gap-2 lg:flex-row">{view.retryFirst ? [retry, fix] : [fix, retry]}</div>
        </main>
        <SceneStrip src="/scenes/strip-error.svg" className="mt-auto" />
      </div>
    );
  }

  if (!course) return <LoadingView elapsed={elapsed} text={text} overnight={trip?.nights === 1} />;

  const card = toCardCourse(course);
  const requested = course.requestedSpotCount;
  const isFew = requested !== undefined && course.spots.length < requested;
  const saveButton = (className: string) => (
    <button
      type="button"
      onClick={(e) => openModal("save", e.currentTarget)}
      disabled={saved || swapping !== null}
      className={`${primaryButton} ${className}`}
    >
      <Icon name={saved ? "check" : "save"} />
      {saved ? "저장했어요" : "저장하기"}
    </button>
  );
  const shareButton = (className: string) => (
    <button
      type="button"
      onClick={(e) => openModal("share", e.currentTarget)}
      className={`${outlineButton} ${className}`}
    >
      <Icon name="share" />
      공유하기
    </button>
  );
  const retryButton = (
    <button type="button" onClick={handleRetry} disabled={swapping !== null} className={textButton}>
      <Icon name="again" size={16} />
      다시 만들기
    </button>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      {modal === "save" && <SaveModal title={course.title} onSave={handleSave} onClose={closeModal} />}
      {modal === "share" && (
        <ShareModal
          course={card}
          tier={tier}
          linkId={publicId}
          linkHint={
            saved
              ? "링크로 보내려면 내 코스에서 공개로 바꿔 주세요."
              : "링크로 보내려면 먼저 공개로 저장해 주세요."
          }
          onClose={closeModal}
        />
      )}

      <main className="mx-auto w-full max-w-[1168px] flex-1 lg:px-6 lg:pt-9 lg:pb-[72px]">
        <CourseCover spots={course.spots} className="lg:rounded-panel" />
        <div className="px-5 pt-5 lg:p-0 lg:pt-7">
          <p className="mb-1 text-meta font-semibold text-primary lg:text-[15px]">
            {routeLabel(card.from, card.to)}
          </p>
          <h1 className="font-title text-title font-normal break-words lg:text-[clamp(27px,2.6vw,38px)]">
            {splitTitle(course.title).map((line) => (
              <span key={line} className="block lg:inline">
                {line}{" "}
              </span>
            ))}
          </h1>
          <p className="mt-3 text-body text-text-sub lg:mt-2 lg:text-[17px]">{course.intro}</p>
        </div>

        <div className="px-5 pt-7 lg:mt-11 lg:flex lg:items-start lg:justify-between lg:gap-20 lg:p-0">
          <div className="min-w-0 lg:max-w-[640px] lg:flex-1">
            {course.dayTripOnly && (
              <p className={`${noteBox} mb-[22px]`}>근처에 묵을 곳이나 둘러볼 곳이 모자라 당일 여행으로 만들었어요</p>
            )}
            {isFew && <p className={`${noteBox} mb-[22px]`}>주변 장소가 적어 {course.spots.length}개만 담았어요</p>}
            <CourseBody
              spots={course.spots}
              trip={course.trip}
              // 저장한 뒤에는 저장본과 달라지지 않게 바꾸기를 숨긴다
              swap={saved ? undefined : { busyId: swapping, failedId: swapFailed, onSwap: handleSwap }}
            />
          </div>

          <aside className="sticky top-6 hidden w-[320px] shrink-0 rounded-panel border border-line px-[22px] pt-[22px] pb-3 lg:block">
            <p className="text-meta text-text-mute">적어주신 내용</p>
            <p className="mb-[18px] text-[15px] leading-[1.65] break-words">{text}</p>
            <div className="flex flex-col gap-2">
              {saveButton("")}
              {shareButton("")}
            </div>
            <div className="flex justify-center">{retryButton}</div>
          </aside>
        </div>
        <div className="flex justify-center pt-3.5 pb-3 lg:hidden">{retryButton}</div>
      </main>

      <div className="sticky bottom-0 z-10 flex gap-2 border-t border-line bg-white px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] lg:hidden">
        {shareButton("flex-1 px-2!")}
        {saveButton("flex-[1.5] px-2!")}
      </div>
    </div>
  );
}

function LoadingView({ elapsed, text, overnight }: { elapsed: number; text: string; overnight: boolean }) {
  const step = getLoadingStep(elapsed);
  const tip = LOADING_TIPS[Math.floor(elapsed / 4000) % LOADING_TIPS.length];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 flex-col pt-11 lg:pt-[88px]">
        <div className={`${container} contents lg:flex lg:justify-between lg:gap-20`}>
          <div className="px-5 lg:p-0">
            <h1 className="font-title text-[26px] leading-[1.4] font-normal tracking-[-0.03em] break-words lg:text-[40px]">
              {getLoadingArea(text)}
              <br />
              둘러보고 있어요
            </h1>
            <p className="mt-1.5 text-[15px] leading-[1.65] text-text-mute lg:mt-2 lg:text-body">
              {overnight ? "이틀 여행이라 20초쯤 걸려요" : "보통 10초 안에 완성돼요"}
            </p>
          </div>

          <div className="order-1 px-5 pb-8 lg:order-none lg:w-[380px] lg:shrink-0 lg:p-0">
            <ol>
              {LOADING_STEPS.map((s, i) => (
                <li
                  key={s.done}
                  className={`flex min-h-[34px] items-center gap-2.5 text-[15px] ${
                    i === step ? "font-semibold" : i > step ? "text-text-mute" : ""
                  }`}
                >
                  {i < step ? (
                    <Icon name="check" strokeWidth={2} className="text-primary" />
                  ) : (
                    <span
                      aria-hidden
                      className={`mx-[5px] size-2 rounded-full ${i === step ? "animate-skeleton bg-primary" : "bg-[#CFCFCF]"}`}
                    />
                  )}
                  {i < step ? s.done : i === step ? s.current : s.pending}
                </li>
              ))}
            </ol>
            <p role="status" className="sr-only">
              {LOADING_STEPS[step].current}
            </p>
            <div className="mt-7 border-t border-line pt-5 lg:mt-5 lg:pt-[18px]">
              <p className="text-caption text-text-mute">알고 있었나요?</p>
              <p className="text-[15px] leading-[1.65]">{tip}</p>
            </div>
          </div>
        </div>
        <BusScene className="mt-9 mb-7 lg:mt-auto lg:mb-[60px]" />
      </main>
    </div>
  );
}
