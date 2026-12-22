interface Props {
  /** "12.22" */
  date: string;
  /** 체크인은 "다녀옴", 결제 완료 승차권은 "탑승" */
  label?: string;
  size?: number;
  rotate?: number;
  /** 방금 찍은 도장일 때만 true */
  animate?: boolean;
}

export function Stamp({ date, label = '다녀옴', size = 66, rotate = -10, animate = false }: Props) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} style={{ rotate: `${rotate}deg` }} className={`shrink-0 text-route ${animate ? 'animate-stamp' : ''}`} role="img" aria-label={`${label} 도장 ${date}`}>
      <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="4" />
      <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M24 62H42L50 55H76" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="33" cy="62" r="4" className="fill-paper" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="66" cy="55" r="4" className="fill-paper" stroke="currentColor" strokeWidth="2.5" />
      <text x="50" y="44" textAnchor="middle" fontSize="21" fill="currentColor" className="font-display">{label}</text>
      <text x="50" y="79" textAnchor="middle" fontSize="13" fill="currentColor" className="font-display">{date}</text>
    </svg>
  );
}
