import { CoverImage } from "./SpotPhoto";

/** 갤러리·첫 화면의 공개 코스 카드 내용. 누를 수 있는 요소(링크, 버튼)로 감싸 쓴다 */
export function CourseCard({ title, summary, imageClass }: { title: string; summary: string; imageClass: string }) {
  return (
    <>
      <CoverImage className={`rounded-control ${imageClass}`} />
      <span className="mt-2.5 block text-[15px] leading-[1.45] font-semibold break-words lg:text-body lg:leading-[1.45]">
        {title}
      </span>
      <span className="mt-[3px] block text-caption text-text-mute">{summary}</span>
    </>
  );
}
