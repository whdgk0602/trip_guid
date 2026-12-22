import Link from "next/link";

/**
 * 공통 헤더 (시안: 모바일 로고 22px·메뉴 14px, 데스크톱 로고 26px·메뉴 16px, 내용 최대 폭 1200px).
 * premium이면 프리미엄 버튼이 짙은 색(이미 쓰는 중)으로 바뀐다 (시안 Checkin).
 * 배경은 투명 — 화면마다 감싼 영역의 배경색을 따른다.
 */
export function SiteHeader({ nav = true, premium = false }: { nav?: boolean; premium?: boolean }) {
  return (
    <header className="mx-auto flex w-full max-w-[1200px] items-center justify-between py-3 pr-3 pl-5 lg:px-6 lg:py-[18px]">
      <Link
        href="/"
        className="flex min-h-11 items-center gap-[7px] font-display text-[22px] text-ink no-underline lg:gap-[9px] lg:text-[26px]"
      >
        <img src="/logo.svg" alt="" width={26} height={26} />
        데일리루트
      </Link>
      {nav && (
        <nav aria-label="주요 메뉴" className="flex items-center gap-0.5 text-label font-medium lg:gap-0 lg:text-body">
          <Link href="/gallery" className="flex h-11 items-center px-2 lg:px-4">
            갤러리
          </Link>
          <Link href="/my" className="flex h-11 items-center px-2 lg:px-4">
            내 코스
          </Link>
          <Link
            href="/plan"
            className={`ml-1 flex h-11 items-center rounded-pill px-3.5 font-bold ${
              premium ? "bg-ink text-sun hover:text-sun" : "bg-sun"
            }`}
          >
            프리미엄
          </Link>
        </nav>
      )}
    </header>
  );
}
