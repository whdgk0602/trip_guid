"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Modal, ModalHeader } from "@/components/Modal";
import { CARD, ShareCard, type Ratio } from "@/components/ShareCard";
import type { CardCourse } from "@/lib/course";
import { saveCard } from "@/lib/saveCard";
import { buildShareFileName } from "@/lib/shareFileName";
import type { Tier } from "@/lib/tier";

const PREVIEW_H = 400;
/** 이미지 변환이 멈추는 경우가 있어 안전장치 */
const SAVE_TIMEOUT_MS = 10_000;

export default function ShareModal({
  course,
  tier,
  onClose,
}: {
  course: CardCourse;
  tier: Tier;
  onClose: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState<Ratio>("feed");
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle");
  const watermark = tier !== "premium";
  const scale = PREVIEW_H / CARD[ratio].h;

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
    <Modal title="공유 카드 만들기" onClose={onClose} wide>
      <div className="flex flex-col gap-[18px] lg:flex-row lg:gap-11">
        <div className="lg:hidden">
          <ModalHeader title="공유 카드" onClose={onClose} />
        </div>

        <div className="flex h-[400px] items-center justify-center lg:order-first lg:h-auto lg:items-start">
          <div
            className="relative overflow-hidden rounded-[10px]"
            style={{ width: CARD[ratio].w * scale, height: PREVIEW_H }}
          >
            {/* 축소는 바깥에만 — ShareCard 자체는 원본 크기로 그려야 저장 크기가 맞는다 */}
            <div style={{ transform: `scale(${scale})`, transformOrigin: "0 0" }}>
              <ShareCard ref={cardRef} course={course} ratio={ratio} watermark={watermark} />
            </div>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-[18px]">
          <div className="hidden flex-col gap-4 lg:flex">
            <ModalHeader title="공유 카드" onClose={onClose} />
            <p className="text-body text-ink-2">인스타그램에 바로 올릴 수 있는 이미지로 저장해요.</p>
          </div>
          <div role="group" aria-label="카드 비율" className="grid grid-cols-2 rounded-[26px] bg-segment p-1">
            {(
              [
                ["feed", "피드 4:5"],
                ["story", "스토리 9:16"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={ratio === value}
                onClick={() => setRatio(value)}
                className={`h-11 rounded-[22px] text-[15px] font-bold ${ratio === value ? "bg-surface" : ""}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-[18px] lg:mt-auto">
            {watermark && (
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-sun py-1.5 pr-1.5 pl-4 text-label font-medium">
                <span>아래쪽 워터마크 없이 저장하고 싶다면</span>
                <Link href="/plan" className="flex min-h-11 items-center px-2.5 font-bold underline underline-offset-4">
                  프리미엄
                </Link>
              </div>
            )}
            {status === "failed" && (
              <p role="alert" className="text-label font-medium text-danger">
                이미지를 만들지 못했어요. 잠시 후 다시 시도해 주세요.
              </p>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={status === "saving"}
              className="flex min-h-[54px] items-center justify-center gap-2 rounded-pill bg-route font-display text-button text-white disabled:opacity-70"
            >
              <Icon name="down" />
              {status === "saving" ? "이미지 만드는 중…" : "이미지로 저장하기"}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
