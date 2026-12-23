import { toCategory, type Spot } from "@/lib/course";
import { Icon } from "./Icon";
import { SpotDetails } from "./SpotDetails";
import { SpotPhoto } from "./SpotPhoto";
import { distanceToNext, mapUrl } from "@/lib/spotMap";
import { textButton } from "./ui";

/** 코스의 스팟을 번호 순서대로 자세히 */
export function SpotList({ spots }: { spots: Spot[] }) {
  return (
    <ol>
      {spots.map((s, i) => {
        const last = i === spots.length - 1;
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
              <SpotDetails spot={s} />
              {s.address && <p className="mt-3 text-meta text-text-mute">{s.address}</p>}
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
    </ol>
  );
}
