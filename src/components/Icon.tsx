/* public/icons/*.svg를 인라인으로 — currentColor로 글자색을 따라가게 (자동 생성) */

const PATHS = {
  again: "<path d=\"M20 11a8 8 0 1 0-2.3 6M20 5v6h-6\"></path>",
  back: "<path d=\"M15 5l-7 7 7 7\"></path>",
  cam: "<path d=\"M4 8h4l1.5-2.5h5L16 8h4v11H4z\"></path><circle cx=\"12\" cy=\"13\" r=\"3.4\"></circle>",
  card: "<rect x=\"3\" y=\"6\" width=\"18\" height=\"12\" rx=\"2\"></rect><path d=\"M3 10h18\"></path>",
  check: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>",
  close: "<path d=\"M6 6l12 12M18 6L6 18\"></path>",
  down: "<path d=\"M12 4v11M8 11l4 4 4-4M5 20h14\"></path>",
  easy: "<path d=\"M13 3L5 13h6l-1 8 8-10h-6z\"></path>",
  globe: "<circle cx=\"12\" cy=\"12\" r=\"8.5\"></circle><path d=\"M3.5 12h17M12 3.5c5 5 5 12 0 17c-5-5-5-12 0-17\"></path>",
  info: "<circle cx=\"12\" cy=\"12\" r=\"8.5\"></circle><path d=\"M12 11v5M12 8v.2\"></path>",
  lock: "<rect x=\"5\" y=\"11\" width=\"14\" height=\"9\" rx=\"2\"></rect><path d=\"M8 11V8a4 4 0 0 1 8 0v3\"></path>",
  pen: "<path d=\"M5 19l1-4L16 5l3 3L9 18z\"></path>",
  phone: "<rect x=\"7\" y=\"3\" width=\"10\" height=\"18\" rx=\"2\"></rect><path d=\"M11 18h2\"></path>",
  pin: "<path d=\"M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z\"></path><circle cx=\"12\" cy=\"10\" r=\"2.4\"></circle>",
  save: "<path d=\"M6 4h12v16l-6-4-6 4z\"></path>",
  share: "<path d=\"M12 15V4M8 8l4-4 4 4M5 13v6h14v-6\"></path>",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, label, className = "" }: { name: IconName; size?: number; label?: string; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      dangerouslySetInnerHTML={{ __html: PATHS[name] }}
    />
  );
}
