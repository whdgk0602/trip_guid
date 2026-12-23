"use client";

import { useState } from "react";
import { Icon } from "./Icon";
import { outlineButton } from "./ui";

/** 공개 코스의 링크를 보낸다. 휴대폰은 공유 창, 데스크톱은 클립보드 복사 */
export function ShareLinkButton({ id, title, className = "" }: { id: string; title: string; className?: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function share() {
    const url = `${window.location.origin}/course/${id}`;
    if (navigator.maxTouchPoints > 0 && navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    setTimeout(() => setStatus("idle"), 2500);
  }

  return (
    <button type="button" onClick={() => void share()} className={`${outlineButton} ${className}`}>
      <Icon name={status === "copied" ? "check" : "link"} />
      <span aria-live="polite">
        {status === "copied" ? "복사했어요" : status === "failed" ? "복사하지 못했어요" : "링크 보내기"}
      </span>
    </button>
  );
}
