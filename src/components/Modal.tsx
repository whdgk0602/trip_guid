"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";

/**
 * <dialog> 기반 모달 — 열릴 때 초점을 안으로, Esc로 닫기, 바깥(배경) 클릭으로 닫기.
 * 닫힌 뒤 원래 버튼으로 초점을 돌려주는 건 부모가 onClose에서 처리한다.
 * 모바일은 아래에서 올라오는 시트, 1024px 이상은 가운데 창 (시안 SaveModal / DSaveModal).
 */
export function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** 공유 카드처럼 두 칸 배치가 필요한 창 */
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-sheet bg-paper px-5 pt-3 pb-7 text-ink backdrop:bg-[rgba(20,38,33,0.62)] lg:m-auto lg:rounded-sheet lg:px-8 lg:pt-7 lg:pb-8 ${
        wide ? "lg:max-w-[940px] lg:p-9" : "lg:max-w-[520px]"
      }`}
    >
      {children}
    </dialog>
  );
}

export function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="-mr-2.5 flex items-center justify-between">
      <h2 className="font-display text-title-2 font-normal">{title}</h2>
      <button
        type="button"
        onClick={onClose}
        aria-label="닫기"
        className="flex size-11 shrink-0 items-center justify-center rounded-pill text-ink"
      >
        <Icon name="close" size={24} />
      </button>
    </div>
  );
}
