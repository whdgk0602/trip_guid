import { Icon } from './Icon';
import { toCategory, type Category, type LockedSpot, type Spot } from '@/lib/course';

const CATEGORY: Record<Category, { file: string; text: string }> = {
  카페: { file: 'cafe', text: 'text-cafe' },
  식당: { file: 'food', text: 'text-food' },
  공원: { file: 'park', text: 'text-park' },
  명소: { file: 'landmark', text: 'text-landmark' },
  문화: { file: 'culture', text: 'text-culture' },
};

type Line = 'solid' | 'dotted' | 'none';

/** 정거장 하나의 위쪽(0~37px) 또는 아래쪽(37px~끝) 노선 */
function Segment({ kind, half }: { kind: Line; half: 'top' | 'bottom' }) {
  if (kind === 'none') return null;
  const pos = half === 'top' ? 'top-0 h-[37px]' : 'top-[37px] bottom-0';
  const look = kind === 'solid' ? 'left-3 w-2.5 bg-route-bright' : 'left-[14px] border-l-[6px] border-dotted border-line-strong';
  return <span aria-hidden className={`absolute ${pos} ${look}`} />;
}

const dot = 'relative mt-5 flex size-[34px] shrink-0 items-center justify-center rounded-pill font-display text-[17px] leading-none';

/** 결과 화면의 세로 노선. 잠긴 칸이 있으면 점선으로 이어져요. */
export function SpotRoute({ spots, locked = [] }: { spots: Spot[]; locked?: LockedSpot[] }) {
  return (
    <ol>
      {spots.map((s, i) => {
        const last = i === spots.length - 1;
        return (
          <li key={s.id} className="relative flex gap-3.5 pb-3.5">
            <Segment kind="solid" half="top" />
            <Segment kind={!last ? 'solid' : locked.length ? 'dotted' : 'none'} half="bottom" />
            <span className={`${dot} border-4 border-ink bg-surface text-ink`}>{i + 1}</span>
            <article className="flex min-w-0 flex-1 gap-3.5 rounded-card bg-surface p-4">
              <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
                <span className={`text-label font-bold ${CATEGORY[toCategory(s.category)].text}`}>{toCategory(s.category)}</span>
                <h3 className="font-display text-title-3 lg:text-[26px]">{s.name}</h3>
                <p className="text-[15px] leading-[1.6] lg:text-body">{s.description}</p>
                {s.address && (
                  <p className="mt-[3px] flex items-center gap-1 text-caption text-ink-3">
                    <Icon name="pin" size={14} />
                    {s.address}
                  </p>
                )}
              </div>
              <img src={`/categories/${CATEGORY[toCategory(s.category)].file}.svg`} alt="" className="size-[60px] shrink-0 rounded-[14px] lg:size-[76px]" />
            </article>
          </li>
        );
      })}
      {locked.map((s, i) => (
        <li key={`locked-${i}`} className="relative flex gap-3.5 pb-3.5">
          <Segment kind="dotted" half="top" />
          <Segment kind={i === locked.length - 1 ? 'none' : 'dotted'} half="bottom" />
          <span className={`${dot} border-[3px] border-line-strong bg-paper text-ink-3`}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="잠김">
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
          </span>
          <div className="flex flex-1 items-center gap-3.5 rounded-card border-2 border-dashed border-line-strong px-4 py-3">
            <div className="flex flex-1 flex-col gap-[3px]">
              <span className={`text-label font-bold ${CATEGORY[toCategory(s.category)].text}`}>{toCategory(s.category)}</span>
              <span className="text-[15px] font-medium leading-[1.45] text-ink-2">프리미엄에서 열리는 스팟</span>
            </div>
            <img src={`/categories/${CATEGORY[toCategory(s.category)].file}.svg`} alt="" className="size-12 rounded-field opacity-45" />
          </div>
        </li>
      ))}
    </ol>
  );
}
