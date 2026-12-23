/** 두 좌표(x 경도, y 위도) 사이 대략적 직선거리(km) — 비교·안내용이라 equirectangular 근사로 충분 */
export function distanceKm(a: { x: number; y: number }, b: { x: number; y: number }): number {
  const toRad = Math.PI / 180;
  const dx = (a.x - b.x) * Math.cos(((a.y + b.y) / 2) * toRad);
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy) * toRad * 6371;
}

/** 0.346 → "350m", 1.24 → "1.2km" */
export function formatDistance(km: number): string {
  const m = Math.max(10, Math.round(km * 100) * 10);
  return m < 1000 ? `${m}m` : `${(m / 1000).toFixed(1).replace(/\.0$/, "")}km`;
}
