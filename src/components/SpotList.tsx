import { Fragment } from "react";
import { LODGING, toCategory, type Spot } from "@/lib/course";
import { Icon } from "./Icon";
import { SpotDetails } from "./SpotDetails";
import { SpotPhoto } from "./SpotPhoto";
import { distanceToNext, mapUrl } from "@/lib/spotMap";
import { textButton } from "./ui";

/** "다른 곳으로 바꾸기". 만들기 결과에서만 넘긴다 */
export type SpotSwap = {
  /** 바꾸는 중인 스팟 id */
  busyId: string | null;
  failedId: string | null;
  onSwap: (id: string) => void;
};

/** 코스의 스팟을 번호 순서대로 자세히 */
export function SpotList({ spots, swap }: { spots: Spot[]; swap?: SpotSwap }) {
  // 숙소가 있으면 거기까지가 첫째 날
  const stay = spots.findIndex((s) => s.category === LODGING);
  const dayTitle = (i: number) => (stay < 0 ? null : i === 0 ? "첫째 날" : i === stay + 1 ? "둘째 날" : null);

  return (
    <ol>
      {spots.map((s, i) => {
        const last = i === spots.length - 1 || i === stay;
        const map = mapUrl(s);
        const distance = distanceToNext(s, spots[i + 1]);
        return (
          // 바꾼 뒤에도 버튼의 초점이 남도록 자리 번호를 키로 쓴다
          <Fragment key={i}>
            {dayTitle(i) && (
              <li className={`pb-5 ${i > 0 ? "mt-11 border-t border-line pt-7" : ""}`}>
                <h2 className="text-section font-semibold tracking-[-0.02em]">{dayTitle(i)}</h2>
              </li>
            )}
            <li className={`relative flex gap-3.5 ${last ? "" : "pb-9"}`}>
              {!last && <span aria-hidden className="absolute top-[26px] -bottom-0.5 left-[11px] w-px bg-route" />}
              <span className="mt-0.5 size-[23px] shrink-0 rounded-full bg-primary text-center text-[13px] leading-[23px] font-semibold text-white">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-name font-semibold break-words">
                  {s.name} <span className="ml-0.5 text-meta font-normal text-text-mute">{toCategory(s.category)}</span>
                </h3>
                <div className="mt-2.5">
                  <SpotPhoto key={s.id} spot={s} />
                </div>
                <SpotDetails key={s.id} spot={s} />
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
                {swap && s.lat !== undefined && (
                  <button
                    type="button"
                    aria-disabled={swap.busyId !== null}
                    aria-label={`${s.name} 다른 곳으로 바꾸기`}
                    onClick={() => swap.busyId === null && swap.onSwap(s.id)}
                    className={`${textButton} aria-disabled:opacity-60`}
                  >
                    <Icon name="again" size={16} />
                    {swap.busyId === s.id ? "근처에서 찾고 있어요" : "다른 곳으로 바꾸기"}
                  </button>
                )}
                {swap?.failedId === s.id && (
                  <p role="alert" className="text-meta text-text-sub">
                    바꿀 만한 다른 곳을 찾지 못했어요. 잠시 뒤 다시 하거나 다른 장소를 바꿔 보세요.
                  </p>
                )}
              </div>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
