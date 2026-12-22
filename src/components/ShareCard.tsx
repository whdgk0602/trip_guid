'use client';

import { useLayoutEffect, useRef, useState, type Ref } from 'react';
import { SCENES } from '@/lib/scenes';
import { toCategory, type CardCourse } from '@/lib/course';

export type Ratio = 'feed' | 'story';

/** 모든 좌표는 1080px 폭 기준이에요. 화면에는 scale로 줄여서 보여주고, 저장은 원본 크기로 해요. */
export const CARD = {
  feed: { w: 1080, h: 1350, top: 64, horizon: 835, rows: [905, 1028, 1151], title: 130, lines: 2, mark: 1278 },
  story: { w: 1080, h: 1920, top: 250, horizon: 1180, rows: [1264, 1402, 1540], title: 142, lines: 3, mark: 1674 },
} as const;

const ART_H = 504; // 풍경 그림 높이 (1080px 폭일 때)
const MAX_TITLE_W = 956; // 좌우 여백 62px

/** 스팟 개수별 정거장 위치: [x, 몇 번째 줄]. 둘째 줄은 노선이 오른쪽에서 왼쪽으로 가요. */
const STOPS: Record<number, [number, 0 | 1 | 2][]> = {
  1: [[110, 0]],
  2: [[110, 0], [560, 1]],
  3: [[110, 0], [560, 1], [250, 2]],
  4: [[90, 0], [560, 0], [600, 1], [150, 1]],
  5: [[90, 0], [560, 0], [600, 1], [150, 1], [330, 2]],
};

function routePath([a, b, c]: readonly [number, number, number]) {
  return `M-20 ${a}H960Q1010 ${a} 1010 ${a + 50}V${b - 50}Q1010 ${b} 960 ${b}H120Q70 ${b} 70 ${b + 50}V${c - 50}Q70 ${c} 120 ${c}H1100`;
}

/** 쉼표에서 먼저 나누고, 스토리는 앞부분을 한 번 더 나눠요. */
export function splitTitle(title: string, lines: number): string[] {
  const m = title.match(/^(.+?,)\s*(.+)$/);
  const parts = m ? [m[1]!, m[2]!] : [title];
  while (parts.length < lines) {
    const i = parts.reduce((best, p, j) => (p.includes(' ') && (best < 0 || p.length > parts[best]!.length) ? j : best), -1);
    if (i < 0) break;
    const p = parts[i]!;
    const mid = p.length / 2;
    const cut = [...p.matchAll(/ /g)].map((x) => x.index!).sort((x, y) => Math.abs(x - mid) - Math.abs(y - mid))[0]!;
    parts.splice(i, 1, p.slice(0, cut), p.slice(cut + 1));
  }
  return parts;
}

interface Fit { lines: string[]; size: number }

/** 긴 제목은 글자를 줄이거나 줄을 늘려요. 어느 쪽이든 원래 제목 영역의 높이와 폭을 넘지 않아요. */
export function fitTitle(title: string, base: number, baseLines: number, fontFamily: string): Fit {
  const ctx = document.createElement('canvas').getContext('2d')!;
  ctx.font = `100px ${fontFamily}`;
  let best: Fit = { lines: [title], size: 0 };
  for (let n = baseLines; n <= baseLines + 2; n++) {
    const lines = splitTitle(title, n);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width - 2 * l.length)) / 100;
    const size = Math.floor(Math.min(base, (base * baseLines) / lines.length, MAX_TITLE_W / widest));
    if (size > best.size) best = { lines, size };
  }
  return best;
}

/** 스팟 이름이 옆 정거장이나 오른쪽 끝을 침범하지 않는 폭 */
function labelWidth(stops: [number, number][], i: number) {
  const [x, row] = stops[i]!;
  const next = Math.min(1000, ...stops.filter(([sx, r]) => r === row && sx > x).map(([sx]) => sx - 40));
  return next - (x - 28);
}

interface Props {
  course: CardCourse;
  ratio: Ratio;
  /** 무료 등급이면 true */
  watermark: boolean;
  ref?: Ref<HTMLDivElement>;
}

export function ShareCard({ course, ratio, watermark, ref }: Props) {
  const c = CARD[ratio];
  const scene = SCENES[course.scene];
  const spots = course.spots.slice(0, 5);
  const stops = STOPS[spots.length] ?? [];
  // 글꼴이 준비되면 실제 폭을 재서 줄 수와 글자 크기를 정해요.
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [title, setTitle] = useState<Fit>({ lines: splitTitle(course.title, c.lines), size: c.title });
  useLayoutEffect(() => {
    let alive = true;
    const fit = () => {
      if (alive && titleRef.current) setTitle(fitTitle(course.title, c.title, c.lines, getComputedStyle(titleRef.current).fontFamily));
    };
    fit();
    document.fonts.ready.then(fit);
    return () => { alive = false; };
  }, [course.title, c.title, c.lines]);

  return (
    <div ref={ref} className="relative overflow-hidden" style={{ width: c.w, height: c.h, background: scene.sky }}>
      <img src={`/scenes/card/${course.scene}.svg`} alt="" width={c.w} height={ART_H} className="absolute left-0 max-w-none" style={{ top: c.horizon - ART_H }} />
      <svg width={c.w} height={c.h} viewBox={`0 0 ${c.w} ${c.h}`} className="absolute inset-0" aria-hidden>
        <rect y={c.horizon - 8} width={c.w} height={c.h - c.horizon + 8} fill="#1F3A32" />
        <path d={routePath(c.rows)} fill="none" stroke="#F0643A" strokeWidth="26" />
        {stops.map(([x, r], i) => <circle key={i} cx={x} cy={c.rows[r]} r="25" fill="#fff" stroke="#1F3A32" strokeWidth="10" />)}
      </svg>

      <div className={`absolute flex flex-col gap-[30px] ${scene.dark ? 'text-white' : 'text-ink'}`} style={{ left: 62, top: c.top, width: MAX_TITLE_W }}>
        <div className="flex items-center gap-2.5 self-start whitespace-nowrap rounded-pill border-[6px] border-route bg-surface px-9 py-[17px] font-display text-[38px] leading-[1.1] text-ink">
          {course.from}
          <svg width="61" height="27" viewBox="0 0 32 14" fill="none" stroke="#C4401B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 7h25M22 2l6 5-6 5" /></svg>
          {course.to}
        </div>
        <h2 ref={titleRef} className="self-start whitespace-nowrap font-display font-normal leading-[1.04] tracking-[-0.02em]" style={{ fontSize: title.size }}>
          {title.lines.map((l) => <span key={l} className="block">{l}</span>)}
        </h2>
      </div>

      {spots.map((s, i) => {
        const [x, r] = stops[i]!;
        return (
          <div key={s.id} className="absolute flex items-baseline gap-3.5 whitespace-nowrap" style={{ left: x - 28, top: c.rows[r] + 36, maxWidth: labelWidth(stops, i) }}>
            <span className="truncate font-display text-[48px] leading-[1.1] text-white">{s.name}</span>
            <span className="shrink-0 text-[28px] font-bold text-sun">{toCategory(s.category)}</span>
          </div>
        );
      })}

      {watermark && (
        <div className="absolute flex items-center justify-between text-white" style={{ left: 62, right: 62, top: c.mark }}>
          <span className="flex items-center gap-3.5 font-display text-[36px] leading-none"><img src="/logo.svg" alt="" width={44} height={44} />데일리루트로 만든 코스</span>
          <span className="text-[26px] font-medium">trip-guid.vercel.app</span>
        </div>
      )}
    </div>
  );
}
