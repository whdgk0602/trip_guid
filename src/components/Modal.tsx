"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";

/**
 * <dialog> 기반 모달 — 열릴 때 초점을 안으로, Esc로 닫기, 바깥(배경) 클릭으로 닫기.
 * 닫힌 뒤 원래 버튼으로 초점을 돌려주는 건 부모가 onClose에서 처리한다.
 * 모바일은 아래에서 올라오는 시트, 1024px 이상은 가운데 창 (시안 SaveModal, DSaveModal).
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
      className={`m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-sheet bg-white px-5 pt-2.5 pb-6 text-text backdrop:bg-black/48 lg:m-auto lg:rounded-[14px] ${
        wide ? "lg:max-w-[900px] lg:p-0" : "lg:max-w-[460px] lg:px-7 lg:pt-[18px] lg:pb-7"
      }`}
    >
      {children}
    </dialog>
  );
}

/** 모달이 떠 있는 동안에는 뒤쪽 버튼에 초점을 줄 수 없어서, 닫힌 다음 프레임에 돌려준다 */
export function focusAfterClose(element: HTMLElement | null) {
  requestAnimationFrame(() => element?.focus());
}

export function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="-mr-2.5 flex items-center justify-between gap-2">
      <h2 className="text-section font-semibold tracking-[-0.02em]">{title}</h2>
      <button
        type="button"
        onClick={onClose}
        aria-label="닫기"
        className="flex size-11 shrink-0 items-center justify-center"
      >
        <Icon name="close" size={24} />
      </button>
    </div>
  );
}
