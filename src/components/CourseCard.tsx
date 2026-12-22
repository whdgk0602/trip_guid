import Link from "next/link";
import type { SceneKey, Spot } from "@/lib/course";
import { SCENES } from "@/lib/scenes";

/** 노선 위 정거장 최대 3개: 3곳 이하면 전부, 많으면 처음·가운데·끝 */
export function pickStops<T>(spots: T[]): T[] {
  if (spots.length <= 3) return spots;
  return [spots[0], spots[Math.floor(spots.length / 2)], spots[spots.length - 1]];
}

/** 가로 미니 노선 (갤러리·랜딩 카드) */
export function MiniRoute({ spots }: { spots: Pick<Spot, "id" | "name">[] }) {
  const stops = pickStops(spots);
  return (
    <ol className="flex">
      {stops.map((s, i) => (
        <li
          key={s.id}
          className="relative flex-1 px-1 pt-6 text-center text-caption leading-[1.35] font-medium text-ink-2"
        >
          {i < stops.length - 1 && (
            <span aria-hidden className="absolute top-1.5 right-[-50%] left-1/2 h-[5px] bg-route-bright" />
          )}
          <span
            aria-hidden
            className="absolute top-0 left-1/2 z-[1] -ml-2 size-4 rounded-pill border-[3px] border-ink bg-white"
          />
          <span className="line-clamp-2 break-all">{s.name}</span>
        </li>
      ))}
    </ol>
  );
}

/** 동네 풍경 그림 (하늘색 바탕 + 풍경 SVG를 아래에 붙여 자름) */
export function SceneArt({ scene, className = "" }: { scene: SceneKey; className?: string }) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: SCENES[scene].sky }}>
      <img
        src={`/scenes/${scene}.svg`}
        alt=""
        className="absolute inset-x-0 bottom-0 h-full w-full object-cover object-bottom"
      />
    </div>
  );
}

type CardProps = {
  href?: string;
  title: string;
  scene: SceneKey;
  spots: Pick<Spot, "id" | "name">[];
};

/** 공개 코스 카드: 풍경 + 제목 + 미니 노선 */
export function CourseCard({ href, title, scene, spots }: CardProps) {
  const body = (
    <>
      <SceneArt scene={scene} className="aspect-[390/163]" />
      <div className="flex flex-col gap-4 px-4 pt-[18px] pb-5">
        <h3 className="font-display text-title-3 leading-[1.25] font-normal text-balance">{title}</h3>
        <MiniRoute spots={spots} />
      </div>
    </>
  );
  return (
    <article className="overflow-hidden rounded-[20px] bg-surface">
      {href ? (
        <Link href={href} className="block text-ink no-underline">
          {body}
        </Link>
      ) : (
        body
      )}
    </article>
  );
}
