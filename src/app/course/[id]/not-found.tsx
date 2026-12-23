import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { primaryButton } from "@/components/ui";

export default function CourseNotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
        <h1 className="font-title text-title font-normal">코스를 찾을 수 없어요</h1>
        <p className="text-[15px] text-text-sub">만든 사람이 비공개로 바꿨거나 지운 코스예요.</p>
        <Link href="/gallery" className={`${primaryButton} mt-4 px-7`}>
          다른 코스 구경하기
        </Link>
      </main>
    </div>
  );
}
