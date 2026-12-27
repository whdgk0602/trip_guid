import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getStore } from "@/app/api/gallery/deps";
import { CourseBody } from "@/components/CourseBody";
import { CourseCover } from "@/components/CourseCover";
import { SavePackageButton } from "@/components/SavePackageButton";
import { ShareLinkButton } from "@/components/ShareLinkButton";
import { SiteHeader } from "@/components/SiteHeader";
import { outlineButton, primaryButton } from "@/components/ui";
import { coverPhoto, routeLabel, splitTitle, toCardCourse } from "@/lib/course";
import { findPackage, type TripPackage } from "@/lib/packages";
import { signCourse } from "@/lib/server/courseSignature";
import { getPublicCourse } from "@/lib/server/gallery";
import { tripQuery } from "@/lib/trip";

/** 비공개로 바꾸거나 지우면 링크도 바로 닫혀야 해서 미리 만들어 두지 않는다 */
export const dynamic = "force-dynamic";

const loadCourse = cache(async (id: string) => findPackage(id) ?? (await getPublicCourse(getStore(), id)));

export async function generateMetadata({ params }: PageProps<"/course/[id]">): Promise<Metadata> {
  const course = await loadCourse((await params).id);
  if (!course) return { title: "코스를 찾을 수 없어요 | 데일리루트", robots: { index: false } };

  // 메신저가 미리보기를 자르므로 변경해도 되는 사진(1유형)만 쓰고, 없으면 공용 이미지
  const photo = coverPhoto(course.spots);
  const usable = photo?.canExport ? photo : undefined;
  const description = usable ? `${course.intro} 사진 ${usable.credit}` : course.intro;
  const images = [usable?.url ?? "/images/spot-fallback.png"];
  return {
    title: `${course.title} | 데일리루트`,
    description,
    openGraph: { type: "article", siteName: "데일리루트", locale: "ko_KR", title: course.title, description, images },
    twitter: { card: "summary_large_image", title: course.title, description, images },
  };
}

/** 내 코스에 담을 내용. 나중에 공개할 수 있게 서명을 붙인다 */
function toSavable({ title, intro, spots, from, to, scene, trip }: TripPackage) {
  const course = { title, intro, spots, from, to, scene, trip };
  const secret = process.env.GALLERY_SIGNING_SECRET;
  return { ...course, signature: secret ? signCourse(course, secret) : undefined };
}

export default async function SharedCoursePage({ params }: PageProps<"/course/[id]">) {
  const course = await loadCourse((await params).id);
  if (!course) notFound();
  const { from, to } = toCardCourse(course);
  const pack = findPackage(course.id);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[688px] px-5 pt-5 pb-9 lg:px-6 lg:pt-11 lg:pb-[72px]">
        <CourseCover spots={course.spots} className="rounded-control" />
        <p className="mt-5 mb-1 text-meta font-semibold text-primary lg:text-[15px]">
          {routeLabel(from, to)}
        </p>
        <h1 className="font-title text-title font-normal break-words lg:text-[34px]">
          {splitTitle(course.title).map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </h1>
        <p className="mt-3 text-body text-text-sub">{course.intro}</p>
        {/* 긴 화면 맨 아래까지 내리지 않아도 보낼 수 있게 위에도 둔다 */}
        <ShareLinkButton id={course.id} title={course.title} className="mt-5 mb-8 w-full lg:w-auto" />
        <CourseBody spots={course.spots} trip={course.trip} />
        {pack && <SavePackageButton course={toSavable(pack)} className="mt-9" />}
        <div className={`${pack ? "mt-2" : "mt-9"} flex flex-col gap-2 lg:flex-row`}>
          <ShareLinkButton id={course.id} title={course.title} className="lg:flex-1" />
          <Link href={pack ? `/?${tripQuery(pack.text, pack.trip)}` : "/"} className={`${pack ? outlineButton : primaryButton} lg:flex-1`}>
            {pack ? "내 조건으로 바꿔 만들기" : "나도 여행 만들기"}
          </Link>
        </div>
      </main>
    </div>
  );
}
