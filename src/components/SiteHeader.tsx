"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { getTier } from "@/lib/tier";

const noSubscription = () => () => {};

function readPremium(): boolean {
  const id = localStorage.getItem("anonymousId");
  return id !== null && getTier(localStorage, id) === "premium";
}

/** 공통 헤더. 지금 보는 메뉴는 초록색, 프리미엄 등급이면 "프리미엄 이용 중"으로 바뀐다 */
export function SiteHeader() {
  const pathname = usePathname();
  const premium = useSyncExternalStore(noSubscription, readPremium, () => false);

  const items = [
    { href: "/gallery", label: "갤러리", active: pathname.startsWith("/gallery") },
    { href: "/my", label: "내 코스", active: pathname.startsWith("/my") },
    { href: "/plan", label: premium ? "프리미엄 이용 중" : "프리미엄", active: premium || pathname === "/plan" },
  ];

  return (
    <header className="lg:border-b lg:border-line">
      <div className="mx-auto flex w-full max-w-[1168px] items-center justify-between py-1.5 pr-[13px] pl-5 whitespace-nowrap max-[379px]:pl-3 lg:px-6 lg:py-2.5">
        <Link href="/" className="flex min-h-11 items-center gap-1.5 text-[17px] font-semibold no-underline lg:text-[20px]">
          <img src="/logo.svg" alt="" width={22} height={22} />
          데일리루트
        </Link>
        <nav aria-label="주요 메뉴" className="flex text-[14px] lg:-mr-3.5 lg:text-[15px]">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className={`flex h-11 items-center px-[7px] no-underline max-[379px]:px-[5px] lg:px-3.5 ${
                item.active ? "font-semibold text-primary" : "font-medium"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
