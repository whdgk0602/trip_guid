"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { FilterTabs } from "./FilterTabs";
import { Icon } from "./Icon";
import { Modal, ModalHeader } from "./Modal";
import { ShareLinkButton } from "./ShareLinkButton";
import { CARD_SIZE, ShareCard, type Ratio } from "./ShareCard";
import { primaryButton } from "./ui";
import type { CardCourse } from "@/lib/course";
import { saveCard } from "@/lib/saveCard";
import { buildShareFileName } from "@/lib/shareFileName";
import type { Tier } from "@/lib/tier";

/** 미리보기 높이 (시안: 모바일 399px, 데스크톱 585px) */
const PREVIEW_H = { mobile: 399, desktop: 585 };
const RATIOS = [
  ["feed", "피드 4:5"],
  ["story", "스토리 9:16"],
] as const;
/** 이미지 변환이 멈추는 경우가 있어 안전장치 */
const SAVE_TIMEOUT_MS = 10_000;

export default function ShareModal({
  course,
  tier,
  linkId,
  linkHint,
  onClose,
}: {
  course: CardCourse;
  tier: Tier;
  /** 공개된 코스의 id. 있으면 링크도 보낼 수 있다 */
  linkId?: string | null;
  /** 아직 링크를 보낼 수 없을 때, 어떻게 하면 되는지 */
  linkHint?: string;
  onClose: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState<Ratio>("feed");
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle");
  const watermark = tier !== "premium";
  const { w, h } = CARD_SIZE[ratio];

  async function handleSave() {
    if (!cardRef.current || status === "saving") return;
    setStatus("saving");
    try {
      await Promise.race([
        saveCard(cardRef.current, buildShareFileName(course.title)),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timed out")), SAVE_TIMEOUT_MS)),
      ]);
      setStatus("idle");
    } catch (error) {
      console.error("이미지 저장에 실패했어요", error);
      setStatus("failed");
    }
  }

  return (
    <Modal title="공유하기" onClose={onClose} wide>
      <div className="flex flex-col lg:flex-row-reverse">
        <div className="contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-col lg:px-8 lg:pt-[18px] lg:pb-7">
          <div>
            <ModalHeader title="공유하기" onClose={onClose} />
            <FilterTabs label="카드 비율" options={RATIOS} value={ratio} onChange={setRatio} />
            <p className="mt-4 hidden text-[15px] leading-[1.65] text-text-sub lg:block">
              인스타그램에 바로 올릴 수 있는 크기로 저장해요.
            </p>
          </div>

          <div className="order-1 lg:mt-auto">
            {watermark && (
              <div className="mb-2 flex items-center justify-between gap-2 text-meta">
                <span className="text-text-sub">아래쪽 서비스 이름 없이 저장할까요?</span>
                <Link
                  href="/plan"
                  className="flex min-h-11 shrink-0 items-center font-semibold text-primary no-underline"
                >
                  프리미엄
                </Link>
              </div>
            )}
            {status === "failed" && (
              <p role="alert" className="mb-2 text-meta text-danger">
                이미지를 만들지 못했어요. 잠시 후 다시 시도해 주세요.
              </p>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={status === "saving"}
              className={`${primaryButton} w-full`}
            >
              <Icon name="down" />
              {status === "saving" ? "이미지 만드는 중…" : "이미지 저장"}
            </button>
            {linkId ? (
              <ShareLinkButton id={linkId} title={course.title} className="mt-2 w-full" />
            ) : (
              linkHint && <p className="mt-3 text-center text-meta text-text-sub">{linkHint}</p>
            )}
          </div>
        </div>

        <div className="-mx-5 mt-4 mb-2.5 flex items-center justify-center bg-surface py-5 lg:m-0 lg:h-[640px] lg:w-[500px] lg:shrink-0 lg:py-0">
          <div
            className="overflow-hidden border border-line [--s:var(--s-mobile)] lg:[--s:var(--s-desktop)]"
            style={
              {
                "--s-mobile": PREVIEW_H.mobile / h,
                "--s-desktop": PREVIEW_H.desktop / h,
                boxSizing: "content-box",
                width: `calc(${w}px * var(--s))`,
                height: `calc(${h}px * var(--s))`,
              } as React.CSSProperties
            }
          >
            {/* 축소는 바깥에만 — ShareCard 자체는 원본 크기로 그려야 저장 크기가 맞는다 */}
            <div style={{ width: w, transform: "scale(var(--s))", transformOrigin: "0 0" }}>
              <ShareCard ref={cardRef} course={course} ratio={ratio} watermark={watermark} />
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
