import { isTourSpot, type Spot } from "./course";
import { distanceKm, formatDistance } from "./distance";

/** 카카오맵 바로가기 주소. 좌표를 저장하기 전에 만든 코스는 이름과 주소로 검색한다 */
export function mapUrl(spot: Spot): string | null {
  if (!isTourSpot(spot)) return null;
  if (spot.lat !== undefined && spot.lng !== undefined) {
    // 쉼표는 주소 형식의 구분자라 이름에서 뺀다
    return `https://map.kakao.com/link/map/${encodeURIComponent(spot.name.replace(/,/g, " "))},${spot.lat},${spot.lng}`;
  }
  return `https://map.kakao.com/link/search/${encodeURIComponent(`${spot.address} ${spot.name}`.trim())}`;
}

/** 다음 스팟까지 직선거리. 좌표가 없는 예전 코스는 null */
export function distanceToNext(spot: Spot, next?: Spot): string | null {
  if (spot.lat === undefined || spot.lng === undefined || next?.lat === undefined || next.lng === undefined) return null;
  return formatDistance(distanceKm({ x: spot.lng, y: spot.lat }, { x: next.lng, y: next.lat }));
}
