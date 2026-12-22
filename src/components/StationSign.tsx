/** 역명판: 출발지 → 도착지 */
export function StationSign({ from, to }: { from: string; to: string }) {
  return (
    <div className="inline-flex items-center gap-2.5 self-start whitespace-nowrap rounded-pill border-[3px] border-route bg-surface px-4 py-2 font-display text-[18px] leading-[1.1] text-ink">
      <span>{from}</span>
      <svg width="29" height="13" viewBox="0 0 32 14" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="text-route" role="img" aria-label="에서">
        <path d="M3 7h25M22 2l6 5-6 5" />
      </svg>
      <span>{to}</span>
    </div>
  );
}
