import { toCategory, type LockedSpot, type Spot } from "@/lib/course";
import { Icon } from "./Icon";
import { SpotPhoto } from "./SpotPhoto";
import { distanceToNext, mapUrl } from "@/lib/spotMap";
import { textButton } from "./ui";

/** 코스의 스팟을 번호 순서대로. 잠긴 칸은 카테고리만 보여준다 */
export function SpotList({ spots, locked = [] }: { spots: Spot[]; locked?: LockedSpot[] }) {
  return (
    <ol>
      {spots.map((s, i) => {
        const last = i === spots.length - 1 && locked.length === 0;
        const map = mapUrl(s);
        const distance = distanceToNext(s, spots[i + 1]);
        return (
          <li key={s.id} className={`relative flex gap-3.5 ${last ? "" : "pb-9"}`}>
            {!last && <span aria-hidden className="absolute top-[26px] -bottom-0.5 left-[11px] w-px bg-route" />}
            <span className="mt-0.5 size-[23px] shrink-0 rounded-full bg-primary text-center text-[13px] leading-[23px] font-semibold text-white">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-name font-semibold break-words">
                {s.name} <span className="ml-0.5 text-meta font-normal text-text-mute">{toCategory(s.category)}</span>
              </h3>
              <div className="mt-2.5">
                <SpotPhoto spot={s} />
              </div>
              {s.description && <p className="mt-1.5 text-body">{s.description}</p>}
              {s.address && <p className="mt-0.5 text-meta text-text-mute">{s.address}</p>}
              {(map || distance) && (
                <div className="flex min-h-11 flex-wrap items-center gap-x-4">
                  {map && (
                    <a
                      href={map}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${s.name} 지도에서 보기 (새 창)`}
                      className={textButton}
                    >
                      <Icon name="pin" size={16} />
                      지도에서 보기
                    </a>
                  )}
                  {distance && <span className="text-meta text-text-mute">다음 장소까지 직선 {distance}</span>}
                </div>
              )}
            </div>
          </li>
        );
      })}
      {locked.map((s, i) => {
        const last = i === locked.length - 1;
        return (
          <li key={`locked-${i}`} className={`relative flex gap-3.5 ${last ? "" : "pb-[22px]"}`}>
            {!last && (
              <span
                aria-hidden
                className="absolute top-[26px] -bottom-0.5 left-[11px] border-l border-dashed border-line-strong"
              />
            )}
            <span className="flex size-[23px] shrink-0 items-center justify-center rounded-full border border-line-strong text-text-mute">
              <Icon name="lock" size={13} />
            </span>
            <span className="text-[15px] leading-[1.6] text-text-mute">
              {toCategory(s.category)} 스팟은 프리미엄에서 볼 수 있어요
            </span>
          </li>
        );
      })}
    </ol>
  );
}
