/* 기능 아이콘을 인라인으로 — currentColor로 글자색을 따라가게 */

const PATHS = {
  again: "<path d=\"M20 11a8 8 0 1 0-2.3 6M20 5v6h-6\"></path>",
  back: "<path d=\"M15 5l-7 7 7 7\"></path>",
  cam: "<path d=\"M4 8h4l1.5-2.5h5L16 8h4v11H4z\"></path><circle cx=\"12\" cy=\"13\" r=\"3.4\"></circle>",
  check: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>",
  close: "<path d=\"M6 6l12 12M18 6L6 18\"></path>",
  down: "<path d=\"M12 4v11M8 11l4 4 4-4M5 20h14\"></path>",
  link: "<path d=\"M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1\"></path>",
  lock: "<rect x=\"5\" y=\"11\" width=\"14\" height=\"9\" rx=\"2\"></rect><path d=\"M8 11V8a4 4 0 0 1 8 0v3\"></path>",
  next: "<path d=\"M9 5l7 7-7 7\"></path>",
  pin: "<path d=\"M12 21s6.5-5.7 6.5-11a6.5 6.5 0 0 0-13 0c0 5.3 6.5 11 6.5 11z\"></path><circle cx=\"12\" cy=\"10\" r=\"2.4\"></circle>",
  save: "<path d=\"M6 4h12v16l-6-4-6 4z\"></path>",
  share: "<path d=\"M12 15V4M8 8l4-4 4 4M5 13v6h14v-6\"></path>",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 18, strokeWidth = 1.6, label, className = "" }: { name: IconName; size?: number; strokeWidth?: number; label?: string; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      dangerouslySetInnerHTML={{ __html: PATHS[name] }}
    />
  );
}
