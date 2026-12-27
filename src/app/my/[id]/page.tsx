"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import { CourseBody } from "@/components/CourseBody";
import { ConfirmModal } from "@/components/ConfirmModal";
import { FilterTabs } from "@/components/FilterTabs";
import { Icon } from "@/components/Icon";
import { focusAfterClose } from "@/components/Modal";
import { ShareLinkButton } from "@/components/ShareLinkButton";
import ShareModal from "@/components/ShareModal";
import { SiteHeader } from "@/components/SiteHeader";
import { noteBox, outlineButton, primaryButton, textButton } from "@/components/ui";
import { getOrCreateAnonymousId } from "@/lib/anonymousId";
import { compressPhoto } from "@/lib/checkinPhoto";
import {
  addCheckin,
  buildTravelogue,
  deleteRouteRecords,
  isRouteComplete,
  loadCheckins,
  loadTravelogue,
  persistCheckins,
  persistCheckinsWithPhotoFallback,
  persistTravelogue,
  removeCheckin,
  type Checkin,
} from "@/lib/checkins";
import { isTourSpot, splitTitle, toCardCourse, toCategory, type Spot } from "@/lib/course";
import { unpublishFromGallery } from "@/lib/galleryClient";
import { koreanCount } from "@/lib/korean";
import { loadSavedRoutes, persistSavedRoutes, removeSavedRoute, type SavedRoute } from "@/lib/savedRoutes";
import { splitStory, storyTitle } from "@/lib/story";
import { getTier, type Tier } from "@/lib/tier";
import { koreanDate } from "@/lib/trip";
import { requestAiTravelogue } from "@/lib/travelogueClient";

/** 한 칸 배치, 내용 폭 최대 640px (시안 DCheckin, DStory) */
const column = "mx-auto w-full max-w-[688px] px-5 lg:px-6";
const storyHeading = "font-title text-[26px] leading-[1.4] font-normal tracking-[-0.03em] break-words";

function shortDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}.${d.getDate()}`;
}

function longDate(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
}

const TABS = [
  ["checkin", "체크인"],
  ["course", "코스"],
] as const;

type TravelogueStatus = "idle" | "generating" | "fallback";

export default function CourseDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [anonymousId, setAnonymousId] = useState("");
  const [tier, setTier] = useState<Tier | null>(null);
  const [route, setRoute] = useState<SavedRoute | null | undefined>(undefined);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [travelogue, setTravelogue] = useState<string | null>(null);
  /** generating: AI 요청 중 / fallback: AI 실패로 기본 문장을 보여주는 중 (저장 안 함 → 다시 시도 가능) */
  const [travelogueStatus, setTravelogueStatus] = useState<TravelogueStatus>("idle");
  const [view, setView] = useState<"checkin" | "course" | "story">("checkin");
  const [selected, setSelected] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoNotice, setPhotoNotice] = useState<string | null>(null);
  /** 이미 다녀온 스팟의 기록을 고치는 중 */
  const [editing, setEditing] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<"course" | "checkin" | null>(null);
  const [sharing, setSharing] = useState(false);
  const confirmOpenerRef = useRef<HTMLButtonElement | null>(null);
  const shareButtonRef = useRef<HTMLButtonElement>(null);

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

  if (route === undefined || tier === null) return <div className="min-h-screen" />;

  if (route === null) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
          <h1 className="font-title text-title font-normal">코스를 찾을 수 없어요</h1>
          <p className="text-[15px] text-text-sub">이 브라우저에 저장된 코스가 아니거나 지워졌어요.</p>
          <Link href="/my" className={`${primaryButton} mt-4 px-7`}>
            내 코스로 돌아가기
          </Link>
        </main>
      </div>
    );
  }

  const card = toCardCourse(route);
  const checkedIds = new Set(checkins.map((c) => c.spotId));
  const checkedCount = route.spots.filter((s) => checkedIds.has(s.id)).length;
  const complete = isRouteComplete(route.spots, checkins);
  const firstOpen = route.spots.find((s) => !checkedIds.has(s.id))?.id ?? null;
  const current = editing ?? (selected && !checkedIds.has(selected) ? selected : firstOpen);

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

  /** 기록 칸을 비우고 다른 스팟으로 옮긴다. 다녀온 스팟이면 남긴 내용을 채운다 */
  function openForm(spotId: string | null) {
    const saved = checkins.find((c) => c.spotId === spotId);
    setEditing(saved ? spotId : null);
    setSelected(spotId);
    setNote(saved?.note ?? "");
    setPhoto(saved?.photo ?? null);
    setPhotoNotice(null);
  }

  function handleRemoveCheckin(): boolean {
    if (!route || !editing) return false;
    const updated = removeCheckin(checkins, editing);
    persistCheckins(localStorage, anonymousId, route.id, updated);
    setCheckins(updated);
    setConfirming(null);
    openForm(null);
    return true;
  }

  /** 공개 코스는 갤러리에서 먼저 내린다 — 실패한 채 지우면 내릴 방법이 없어진다 */
  async function handleDeleteCourse(): Promise<boolean> {
    if (!route) return false;
    if (route.visibility === "public" && !(await unpublishFromGallery(route.id, anonymousId))) return false;
    persistSavedRoutes(
      localStorage,
      anonymousId,
      removeSavedRoute(loadSavedRoutes(localStorage, anonymousId), route.id),
    );
    deleteRouteRecords(localStorage, anonymousId, route.id);
    router.replace("/my");
    return true;
  }

  function closeConfirm() {
    setConfirming(null);
    focusAfterClose(confirmOpenerRef.current);
  }

  /** "다녀왔어요"만 눌러도 완료 — 메모·사진은 선택 (전달 문서 6장) */
  function handleCheckin(spotId: string) {
    if (!route) return;
    // 고칠 때는 다녀온 날짜를 그대로 둔다
    const before = checkins.find((c) => c.spotId === spotId);
    const updated = addCheckin(checkins, spotId, note.trim(), photo ?? undefined, before ? before.at : new Date().toISOString());
    const { saved, photoDropped } = persistCheckinsWithPhotoFallback(
      localStorage,
      anonymousId,
      route.id,
      updated,
      spotId,
    );
    setCheckins(saved);
    openForm(null);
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

  const heading = (
    <>
      <Link href="/my" className={`${textButton} -ml-1.5`}>
        <Icon name="back" />내 코스
      </Link>
      <h1 className="font-title text-[25px] leading-[1.4] font-normal tracking-[-0.03em] break-words">
        {splitTitle(route.title).map((l) => (
          <span key={l} className="block">
            {l}
          </span>
        ))}
      </h1>
    </>
  );

  const isPublic = route.visibility === "public";
  const actions = (
    <div className="mt-5 flex gap-2">
      <button
        ref={shareButtonRef}
        type="button"
        onClick={() => setSharing(true)}
        className={`${outlineButton} flex-1 px-2!`}
      >
        <Icon name="share" />
        공유하기
      </button>
      {isPublic && <ShareLinkButton id={route.id} title={route.title} className="flex-1 px-2!" />}
    </div>
  );
  const deleteButton = (
    <div className="mt-6 flex justify-center">
      <button
        type="button"
        onClick={(e) => {
          confirmOpenerRef.current = e.currentTarget;
          setConfirming("course");
        }}
        className={textButton}
      >
        코스 지우기
      </button>
    </div>
  );
  const modals = (
    <>
      {sharing && (
        <ShareModal
          course={card}
          tier={tier}
          linkId={isPublic ? route.id : null}
          linkHint="링크로 보내려면 내 코스 목록에서 공개로 바꿔 주세요."
          onClose={() => {
            setSharing(false);
            focusAfterClose(shareButtonRef.current);
          }}
        />
      )}
      {confirming === "course" && (
        <ConfirmModal
          title="코스를 지울까요?"
          description={[
            checkins.length > 0 && "체크인 기록과 여행기도 함께 지워져요.",
            isPublic && "갤러리에서 내려가고, 보낸 링크도 열리지 않아요.",
            "지우면 되돌릴 수 없어요.",
          ]
            .filter(Boolean)
            .join(" ")}
          confirmLabel="지우기"
          failure="갤러리에서 내리지 못해 지우지 않았어요. 잠시 후 다시 시도해 주세요."
          onConfirm={handleDeleteCourse}
          onClose={closeConfirm}
        />
      )}
      {confirming === "checkin" && (
        <ConfirmModal
          title="이 기록을 지울까요?"
          description="메모와 사진이 지워지고, 다녀오지 않은 곳으로 돌아가요."
          confirmLabel="지우기"
          onConfirm={handleRemoveCheckin}
          onClose={closeConfirm}
        />
      )}
    </>
  );

  // ── 무료: 코스를 보여주고, 기록 기능은 아래에서 안내 ─────────────
  if (tier !== "premium") {
    // 다녀올 날짜가 지났으면 기록 안내를 먼저 보여준다
    const isPast = Boolean(route.trip?.end && route.trip.end < koreanDate());
    const invite = (
      <section className="mt-9 rounded-[10px] bg-surface p-[18px]">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em]">
          {isPast ? "잘 다녀오셨나요? 여행기로 남겨 보세요" : "다녀오면 여행기로 남겨 보세요"}
        </h2>
        <p className="mt-1 mb-4 text-meta leading-[1.65] text-text-sub">
          메모 한 줄과 사진을 남기면 AI가 한 편의 글로 엮어 드려요. 프리미엄에서 쓸 수 있고, 체험용이라 실제로 결제되지 않아요.
        </p>
        <Link href="/plan" className={primaryButton}>
          예시 여행기 보기
        </Link>
      </section>
    );
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        {modals}
        <main className={`${column} pb-8 lg:pt-8 lg:pb-[72px]`}>
          {heading}
          <p className="mt-3 text-body text-text-sub">{route.intro}</p>
          {actions}
          {isPast && invite}
          <div className="mt-8">
            <CourseBody spots={route.spots} trip={route.trip} />
          </div>
          {!isPast && invite}
          {deleteButton}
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
    const photoOf = (spot: Spot) => checkins.find((c) => c.spotId === spot.id)?.photo;
    const photos = route.spots
      .flatMap((s) => {
        const url = photoOf(s);
        return url ? [{ url, name: s.name }] : [];
      })
      .slice(0, 3);

    if (travelogueStatus === "generating") {
      return (
        <div className="flex min-h-screen flex-col">
          <SiteHeader />
          <main role="status" className={`${column} pt-11 lg:pt-[88px]`}>
            <h1 className={`${storyHeading} lg:text-[38px]`}>
              메모를 모아
              <br />
              여행기를 쓰고 있어요
            </h1>
            <p className="mt-1.5 text-[15px] leading-[1.65] text-text-mute">
              다녀온 {koreanCount(route.spots.length)} 곳을 순서대로 떠올리는 중이에요
            </p>
            {photos.length > 0 && (
              <div className="mt-8 grid grid-cols-3 gap-1.5">
                {photos.map((p) => (
                  <img key={p.name} src={p.url} alt="" className="h-28 w-full rounded-md object-cover lg:h-[180px]" />
                ))}
              </div>
            )}
            <div aria-hidden className="mt-[26px] flex animate-skeleton flex-col gap-3.5">
              {[100, 94, 98, 60, 100, 88, 42].map((w, i) => (
                <div key={i} className="h-3.5 rounded bg-skeleton" style={{ width: `${w}%` }} />
              ))}
            </div>
          </main>
        </div>
      );
    }

    const paragraphs = splitStory(travelogue ?? "", photos.length);
    // 여행기 공유 카드에는 본인이 체크인에 올린 사진을 넣는다
    const shareCourse = {
      ...card,
      spots: card.spots.map((s) => {
        const url = photoOf(s);
        return url ? { ...s, photo: { url, source: "user" as const, credit: "", canExport: true } } : s;
      }),
    };
    const rewrite = (label: string, className: string) => (
      <button type="button" onClick={handleGenerateTravelogue} className={className}>
        <Icon name="again" size={16} />
        {label}
      </button>
    );

    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        {sharing && (
          <ShareModal
            course={shareCourse}
            tier={tier}
            onClose={() => {
              setSharing(false);
              focusAfterClose(shareButtonRef.current);
            }}
          />
        )}
        <main className={`${column} pb-8 lg:pt-8 lg:pb-[72px]`}>
          <button type="button" onClick={() => setView("checkin")} className={`${textButton} -ml-1.5`}>
            <Icon name="back" />
            체크인 기록
          </button>
          <article className="pt-3 pb-9 lg:pt-4 lg:pb-11">
            <h1 className={`${storyHeading} lg:text-[38px]`}>{storyTitle(card.from, card.to)}</h1>
            <p className="mt-2 text-meta text-text-mute">
              {longDate(lastAt)}, {card.from}
            </p>
            <div className="mt-[26px] flex flex-col gap-[26px]">
              {Array.from({ length: Math.max(paragraphs.length, photos.length) }, (_, i) => (
                <Fragment key={i}>
                  {paragraphs[i] && <p className="text-story break-words">{paragraphs[i]}</p>}
                  {photos[i] && (
                    <img
                      src={photos[i].url}
                      alt={`${photos[i].name}에서 찍은 사진`}
                      className="block h-[230px] w-full rounded object-cover lg:h-[420px]"
                    />
                  )}
                </Fragment>
              ))}
            </div>
          </article>
          {travelogueStatus === "fallback" ? (
            <>
              <p className={`${noteBox} mb-3.5`}>지금은 AI가 여행기를 쓰지 못해서 기본 문장으로 채워 두었어요.</p>
              {rewrite("AI로 다시 만들기", `${primaryButton} w-full`)}
            </>
          ) : (
            <div className="flex gap-2">
              {rewrite("다시 쓰기", `${outlineButton} flex-1 px-2!`)}
              <button
                ref={shareButtonRef}
                type="button"
                onClick={() => setSharing(true)}
                className={`${primaryButton} flex-[1.5] px-2! lg:flex-1`}
              >
                <Icon name="share" />
                공유하기
              </button>
            </div>
          )}
        </main>
      </div>
    );
  }

  // ── 코스 ─────────────────────────────────────────────────
  if (view === "course") {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        {modals}
        <main className={`${column} pb-8 lg:pt-8 lg:pb-[72px]`}>
          {heading}
          <div className="mt-3">
            <FilterTabs label="코스 화면" options={TABS} value="course" onChange={setView} />
          </div>
          <p className="mt-5 text-body text-text-sub">{route.intro}</p>
          {actions}
          <div className="mt-8">
            <CourseBody spots={route.spots} trip={route.trip} />
          </div>
          {deleteButton}
        </main>
      </div>
    );
  }

  // ── 체크인 ────────────────────────────────────────────────
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      {modals}
      <main className={`${column} pb-8 lg:pt-8 lg:pb-[72px]`}>
        {heading}
        <div className="mt-3">
          <FilterTabs label="코스 화면" options={TABS} value="checkin" onChange={setView} />
        </div>
        <div
          role="progressbar"
          aria-label="다녀온 스팟"
          aria-valuemin={0}
          aria-valuemax={route.spots.length}
          aria-valuenow={checkedCount}
          className="mt-4 h-1 overflow-hidden rounded-full bg-line"
        >
          <div className="h-full bg-primary" style={{ width: `${(checkedCount / route.spots.length) * 100}%` }} />
        </div>
        <p className="mt-2 text-meta text-text-sub">
          {complete
            ? `${route.spots.length}곳을 모두 다녀왔어요`
            : `${route.spots.length}곳 중 ${checkedCount}곳 다녀왔어요`}
        </p>

        {!route.spots.every(isTourSpot) && <p className={`${noteBox} mt-4`}>{route.intro}</p>}

        {complete && (
          <button
            type="button"
            onClick={travelogue ? () => setView("story") : handleGenerateTravelogue}
            className={`${primaryButton} mt-[18px] w-full`}
          >
            {travelogue ? "여행기 다시 보기" : "AI 여행기 만들기"}
          </button>
        )}
        {photoNotice && (
          <p role="alert" className="mt-4 rounded-control bg-surface px-3.5 py-3 text-meta text-danger">
            {photoNotice}
          </p>
        )}

        <ol className="mt-2.5">
          {route.spots.map((spot) => {
            const checkin = checkins.find((c) => c.spotId === spot.id);
            return (
              <li key={spot.id} className="border-b border-line py-5">
                {checkin && editing !== spot.id ? (
                  <>
                    <SpotHead spot={spot} done date={checkin.at && shortDate(checkin.at)} />
                    {(checkin.photo || checkin.note) && (
                      <div className="flex flex-col gap-2.5 pt-2.5 pl-[38px]">
                        {checkin.photo && (
                          <img
                            src={checkin.photo}
                            alt={`${spot.name} 사진`}
                            className="block h-[168px] w-full rounded-control object-cover lg:h-[320px]"
                          />
                        )}
                        {checkin.note && (
                          <p className="font-title text-body leading-[1.6] break-words">{checkin.note}</p>
                        )}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => openForm(spot.id)}
                      aria-label={`${spot.name} 기록 고치기`}
                      className={`${textButton} -mb-3 ml-[38px]`}
                    >
                      고치기
                    </button>
                  </>
                ) : current === spot.id ? (
                  <>
                    <SpotHead spot={spot} done={editing === spot.id} />
                    <form
                      className="flex flex-col gap-2 pt-3 pl-[38px]"
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleCheckin(spot.id);
                      }}
                    >
                      <label className="text-caption text-text-mute">
                        한 줄 메모
                        <input
                          value={note}
                          maxLength={200}
                          onChange={(e) => setNote(e.target.value)}
                          placeholder="어떤 순간이 기억에 남았나요?"
                          className="mt-1 block h-[46px] w-full rounded-control border border-line-strong px-3 text-body text-text"
                        />
                      </label>
                      {photo && (
                        <div className="flex items-center gap-3">
                          <img src={photo} alt="고른 사진" className="size-20 rounded-control object-cover" />
                          <button type="button" onClick={() => setPhoto(null)} className={textButton}>
                            사진 빼기
                          </button>
                        </div>
                      )}
                      <div className="flex gap-2">
                        {!photo && (
                          <label
                            className={`${outlineButton} min-h-[46px]! flex-1 px-2! text-[15px]! focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary`}
                          >
                            <Icon name="cam" />
                            사진
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={(e) => void handlePhotoChange(e.target.files?.[0] ?? null)}
                            />
                          </label>
                        )}
                        <button type="submit" className={`${primaryButton} min-h-[46px]! flex-2 px-2! text-[15px]!`}>
                          {editing === spot.id ? "저장" : "다녀왔어요"}
                        </button>
                      </div>
                      {editing === spot.id && (
                        <div className="flex justify-between">
                          <button
                            type="button"
                            onClick={(e) => {
                              confirmOpenerRef.current = e.currentTarget;
                              setConfirming("checkin");
                            }}
                            className={`${textButton} text-danger!`}
                          >
                            기록 지우기
                          </button>
                          <button type="button" onClick={() => openForm(null)} className={textButton}>
                            취소
                          </button>
                        </div>
                      )}
                    </form>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => openForm(spot.id)}
                    className="-my-2 block w-full py-2 text-left"
                    aria-label={`${spot.name} 기록하기`}
                  >
                    <SpotHead spot={spot} />
                  </button>
                )}
              </li>
            );
          })}
        </ol>
        {!complete && (
          <p className="mt-[18px] text-caption text-text-mute">모두 다녀오면 AI가 메모를 모아 여행기를 써 드려요.</p>
        )}
      </main>
    </div>
  );
}

function CheckMark({ done = false }: { done?: boolean }) {
  return (
    <span
      className={`flex size-[26px] shrink-0 items-center justify-center rounded-full ${
        done ? "bg-primary text-white" : "border-[1.5px] border-line-strong"
      }`}
    >
      {done && <Icon name="check" size={16} strokeWidth={2} label="다녀옴" />}
    </span>
  );
}

function SpotHead({ spot, done, date }: { spot: Spot; done?: boolean; date?: string }) {
  return (
    <div className="flex min-h-[30px] items-center gap-3">
      <CheckMark done={done} />
      <h3 className="min-w-0 flex-1 text-[17px] leading-[1.6] font-semibold break-words">
        {spot.name} <span className="text-meta font-normal text-text-mute">{toCategory(spot.category)}</span>
      </h3>
      {date && <span className="text-caption text-text-mute">{date}</span>}
    </div>
  );
}
