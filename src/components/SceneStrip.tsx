/**
 * 첫 화면 아래와 에러에 쓰는 동네 풍경. public/scenes/strip*.svg는 풍경 6종을 390px 간격으로 이어 붙인 그림이라
 * 화면이 넓으면 다음 풍경이 이어진다 (낱장 img를 나란히 두면 이음새에서 나무가 잘린다).
 */
export function SceneStrip({ src = "/scenes/strip.svg", className = "" }: { src?: string; className?: string }) {
  return (
    <div role="img" aria-label="동네 풍경 그림" className={`flex h-[150px] items-end overflow-hidden lg:h-[210px] ${className}`}>
      <img src={src} alt="" className="h-[182px] w-auto max-w-none shrink-0 lg:h-[236px]" />
    </div>
  );
}

/** 빈 상태·에러 블록 (내 코스, 갤러리) */
export function EmptyState({
  title,
  description,
  action,
  role,
}: {
  title: string;
  description: string;
  action: React.ReactNode;
  role?: "alert";
}) {
  return (
    <div role={role} className="mx-auto max-w-[420px] py-12 text-center lg:py-[72px]">
      <img src="/scenes/yeonnam.svg" alt="" className="block h-[170px] w-full object-cover object-bottom" />
      <div className="pt-6 pb-[22px]">
        <h2 className="text-section font-semibold tracking-[-0.02em]">{title}</h2>
        <p className="mt-1 text-[15px] leading-[1.65] text-text-mute">{description}</p>
      </div>
      <div className="flex justify-center">{action}</div>
    </div>
  );
}

/** 버스는 제자리에서 흔들리고, 풍경 띠가 흐른다. --s는 그림 배율 (모바일 1.1, 데스크톱 1.85) */
export function BusScene({ className = "" }: { className?: string }) {
  return (
    <div
      role="img"
      aria-label="버스가 동네를 지나는 그림"
      className={`relative h-[220px] overflow-hidden [--s:1.1] lg:h-[340px] lg:[--s:1.85] ${className}`}
    >
      <img
        src="/scenes/strip-loop.svg"
        alt=""
        className="absolute bottom-[5px] left-0 block h-[calc(182px*var(--s))] w-[calc(3120px*var(--s))] max-w-none animate-scenery"
      />
      <img
        src="/bus.svg"
        alt=""
        className="absolute bottom-0 left-[calc(148px*var(--s))] h-[calc(44px*var(--s))] w-auto animate-bus"
      />
    </div>
  );
}
