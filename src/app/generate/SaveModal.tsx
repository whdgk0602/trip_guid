"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { Modal, ModalHeader } from "@/components/Modal";
import type { Visibility } from "@/lib/savedRoutes";

const OPTIONS: { value: Visibility; title: string; desc: string; icon: IconName; iconBg: string }[] = [
  { value: "public", title: "공개", desc: "갤러리에 올라가 누구나 볼 수 있어요", icon: "globe", iconBg: "bg-sun" },
  { value: "private", title: "비공개", desc: "내 코스에서 나만 볼 수 있어요", icon: "lock", iconBg: "bg-mute" },
];

/**
 * 저장 모달. 기본 선택은 "비공개" — 출퇴근길은 생활 동선이 드러날 수 있어서
 * (디자인 시안은 공개였으나 2026-12-23 결정으로 변경).
 */
export default function SaveModal({
  onSave,
  onClose,
}: {
  onSave: (visibility: Visibility) => void;
  onClose: () => void;
}) {
  const [visibility, setVisibility] = useState<Visibility>("private");
  const [saved, setSaved] = useState(false);

  return (
    <Modal title="코스 저장" onClose={onClose}>
      {saved ? (
        <div className="flex flex-col gap-5">
          <ModalHeader title="저장했어요" onClose={onClose} />
          <p className="text-body text-ink-2">
            {visibility === "public"
              ? "내 코스에 담고 갤러리에도 올렸어요. 공개 여부는 내 코스에서 언제든 바꿀 수 있어요."
              : "내 코스에 담았어요. 공개 여부는 내 코스에서 언제든 바꿀 수 있어요."}
          </p>
          <Link
            href="/my"
            className="flex min-h-[54px] items-center justify-center rounded-pill bg-route font-display text-button text-white no-underline hover:text-white"
          >
            내 코스 보기
          </Link>
        </div>
      ) : (
        <form
          className="flex flex-col gap-[18px] lg:gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            onSave(visibility);
            setSaved(true);
          }}
        >
          <ModalHeader title="이 코스를 저장할까요?" onClose={onClose} />
          <fieldset className="flex flex-col gap-2.5">
            <legend className="sr-only">공개 범위</legend>
            {OPTIONS.map((o) => {
              const checked = visibility === o.value;
              return (
                <label
                  key={o.value}
                  className={`flex cursor-pointer items-center gap-3.5 rounded-card border-[2.5px] bg-surface p-4 ${
                    checked ? "border-ink" : "border-line"
                  }`}
                >
                  <span className={`flex size-12 shrink-0 items-center justify-center rounded-[14px] ${o.iconBg}`}>
                    <Icon name={o.icon} size={24} />
                  </span>
                  <span className="flex flex-1 flex-col gap-0.5">
                    <span className="font-display text-[20px]">{o.title}</span>
                    <span className="text-label leading-[1.5] text-ink-2">{o.desc}</span>
                  </span>
                  <input
                    type="radio"
                    name="visibility"
                    value={o.value}
                    checked={checked}
                    onChange={() => setVisibility(o.value)}
                    className="m-0 size-[22px] shrink-0 accent-route"
                  />
                </label>
              );
            })}
          </fieldset>
          <div className="flex gap-2 rounded-[14px] bg-mute px-4 py-3.5 text-label leading-[1.55] text-ink-2">
            <Icon name="info" size={18} className="mt-0.5" />
            <span>로그인 없이 이 브라우저에 저장돼요. 브라우저 데이터를 지우면 사라질 수 있어요</span>
          </div>
          <button
            type="submit"
            className="flex min-h-[54px] items-center justify-center rounded-pill bg-route font-display text-button text-white"
          >
            저장하기
          </button>
        </form>
      )}
    </Modal>
  );
}
