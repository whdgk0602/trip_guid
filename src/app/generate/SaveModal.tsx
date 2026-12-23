"use client";

import Link from "next/link";
import { useState } from "react";
import { Modal, ModalHeader } from "@/components/Modal";
import { OptionRow } from "@/components/OptionRow";
import { primaryButton } from "@/components/ui";
import type { Visibility } from "@/lib/savedRoutes";

/** 비공개가 먼저이자 기본값 — 출퇴근길은 생활 동선이 드러날 수 있어서 (2026-12-23 결정) */
const OPTIONS: { value: Visibility; title: string; desc: string }[] = [
  { value: "private", title: "비공개", desc: "내 코스에서 나만 볼 수 있어요" },
  { value: "public", title: "공개", desc: "갤러리에 올라가 누구나 볼 수 있어요" },
];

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
        <>
          <ModalHeader title="저장했어요" onClose={onClose} />
          <p className="mt-1 mb-6 text-[15px] leading-[1.65] text-text-sub">
            {visibility === "public" ? "내 코스에 담고 갤러리에도 올렸어요." : "내 코스에 담았어요."} 공개 여부는 내
            코스에서 언제든 바꿀 수 있어요.
          </p>
          <Link href="/my" className={primaryButton}>
            내 코스 보기
          </Link>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave(visibility);
            setSaved(true);
          }}
        >
          <ModalHeader title="코스 저장" onClose={onClose} />
          <fieldset>
            <legend className="sr-only">공개 범위</legend>
            {OPTIONS.map((o) => (
              <OptionRow
                key={o.value}
                name="visibility"
                value={o.value}
                title={o.title}
                description={o.desc}
                checked={visibility === o.value}
                onSelect={() => setVisibility(o.value)}
              />
            ))}
          </fieldset>
          <p className="mt-3.5 mb-5 text-caption text-text-mute">
            로그인 없이 이 브라우저에 저장돼요. 브라우저 데이터를 지우면 사라질 수 있어요
          </p>
          <button type="submit" className={`${primaryButton} w-full`}>
            저장하기
          </button>
        </form>
      )}
    </Modal>
  );
}
