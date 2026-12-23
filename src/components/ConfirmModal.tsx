"use client";

import { useState } from "react";
import { Modal, ModalHeader } from "./Modal";
import { outlineButton, primaryButton } from "./ui";

/** 되돌릴 수 없는 일을 하기 전에 한 번 더 묻는다. onConfirm이 false를 돌려주면 창을 두고 안내한다 */
export function ConfirmModal({
  title,
  description,
  confirmLabel,
  failure = "",
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  failure?: string;
  onConfirm: () => Promise<boolean> | boolean;
  onClose: () => void;
}) {
  const [status, setStatus] = useState<"idle" | "busy" | "failed">("idle");

  async function confirm() {
    setStatus("busy");
    if (!(await onConfirm())) setStatus("failed");
  }

  return (
    <Modal title={title} onClose={onClose}>
      <ModalHeader title={title} onClose={onClose} />
      <p className="mt-1 mb-6 text-[15px] leading-[1.65] text-text-sub">{description}</p>
      {status === "failed" && (
        <p role="alert" className="mb-3 text-meta text-danger">
          {failure}
        </p>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={onClose} className={`${outlineButton} flex-1`}>
          그대로 두기
        </button>
        <button
          type="button"
          onClick={() => void confirm()}
          disabled={status === "busy"}
          className={`${primaryButton} flex-1 bg-danger!`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
