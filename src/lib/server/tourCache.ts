import { unstable_cache } from "next/cache";
import { TOUR_ID_PREFIX, type Spot } from "@/lib/course";
import { firstSentence, type SpotDetail } from "@/lib/spotDetail";
import { UpstreamError } from "./llm";
import { fetchFestivals, fetchSpotDetail } from "./tourapi";

const DAY = 60 * 60 * 24;

function apiKey(): string {
  const key = process.env.TOURAPI_KEY;
  if (!key) throw new UpstreamError("missing env TOURAPI_KEY");
  return key;
}

/** 장소 상세는 장소마다 3번 불러야 해서 일주일 보관한다 (기능별 하루 1,000건 한도) */
const cachedDetail = unstable_cache((contentId: string) => fetchSpotDetail(contentId, { apiKey: apiKey() }), ["spot-detail-v3"], {
  revalidate: 7 * DAY,
});

export async function loadSpotDetail(spotId: string): Promise<SpotDetail | null> {
  const contentId = spotId.startsWith(TOUR_ID_PREFIX) ? spotId.slice(TOUR_ID_PREFIX.length) : "";
  return /^\d{1,10}$/.test(contentId) ? cachedDetail(contentId) : null;
}

/** 전국 축제 목록은 하루에 한 번만 받는다 */
export const loadFestivals = unstable_cache((today: string) => fetchFestivals(today, { apiKey: apiKey() }), ["festivals-v1"], {
  revalidate: DAY,
});

/** 장소 설명의 바탕을 관광공사 소개글 첫 문장으로 채우고, 없는 사진을 보탠다. 늦거나 실패하면 기본 문장 그대로 */
const DETAIL_BUDGET_MS = 4_000;

export async function describeSpot(spot: Spot): Promise<Spot> {
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), DETAIL_BUDGET_MS));
  const detail = await Promise.race([loadSpotDetail(spot.id), timeout]).catch(() => null);
  const lead = detail && firstSentence(detail.overview);
  // 목록에 대표 사진이 없는 곳도 상세에는 사진이 있을 수 있다. 자를 수 있는 사진을 먼저 쓴다
  const photo = spot.photo ?? detail?.photos.find((p) => p.canExport) ?? detail?.photos[0];
  return { ...spot, ...(lead && { description: lead }), ...(photo && { photo }) };
}
