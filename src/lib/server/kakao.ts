import { UpstreamError, type FetchFn } from "./llm";

const KAKAO_LOCAL_BASE = "https://dapi.kakao.com/v2/local/search";
const TIMEOUT_MS = 8_000;

/**
 * 카카오는 지명 → 좌표 변환에만 쓴다. 카카오가 준 값(이름·주소·좌표)은 저장, 캐시, LLM 입력이
 * 모두 허용되지 않으므로(2026-12-23 확인) 요청을 처리하는 동안만 들고 있는다.
 * 밖으로 나가도 되는 것은 사용자가 적은 지명인 `query`뿐이다.
 */
export type GeoPlace = {
  /** LLM이 추출한 원래 지명 */
  query: string;
  /** 카카오가 돌려준 장소명(키워드 검색) 또는 주소(주소 검색) */
  name: string;
  address: string;
  /** 경도 */
  x: number;
  /** 위도 */
  y: number;
};

type KakaoOptions = { apiKey: string; fetchFn?: FetchFn };

type KakaoDocument = {
  place_name?: string;
  address_name?: string;
  road_address_name?: string;
  x: string;
  y: string;
};

/** 두 좌표 사이 대략적 거리(km) — 후보 비교용이라 equirectangular 근사로 충분 */
export function distanceKm(a: { x: number; y: number }, b: { x: number; y: number }): number {
  const toRad = Math.PI / 180;
  const dx = (a.x - b.x) * Math.cos(((a.y + b.y) / 2) * toRad);
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy) * toRad * 6371;
}

const GEOCODE_CANDIDATES = "5";
/** 이름이 똑같아도 이보다 멀면 다른 지역의 같은 이름일 수 있어 우선하지 않는다 */
const SAME_NAME_KM = 10;

/**
 * 상위 후보 중 하나를 고른다. `near`(앞서 찾은 경로 지점)가 있으면 그와 가장 가까운 후보 —
 * "원대리"(인제/제천), "한강공원"(망원/여의도/뚝섬…)처럼 같은 이름이 여러 곳일 때
 * 경로에서 동떨어진 곳이 잡히지 않게. 단, 이름이 똑같은 곳이 근처에 있으면 그중에서 고른다
 * ("세미원"이 더 가까운 "두물머리 세미원 무료주차장"으로 잡히지 않게). `near`가 없으면 카카오 정확도 1순위.
 */
async function searchKakao(
  kind: "keyword" | "address",
  query: string,
  options: KakaoOptions,
  near?: { x: number; y: number },
): Promise<KakaoDocument | null> {
  const docs = (
    await kakaoGet(kind, { query, size: near ? GEOCODE_CANDIDATES : "1" }, options)
  ).filter((doc) => Number.isFinite(Number(doc.x)) && Number.isFinite(Number(doc.y)));
  if (docs.length === 0) return null;
  if (!near) return docs[0];

  const distance = (doc: KakaoDocument) => distanceKm(near, { x: Number(doc.x), y: Number(doc.y) });
  const sameName = docs.filter((doc) => doc.place_name === query && distance(doc) <= SAME_NAME_KM);
  return (sameName.length > 0 ? sameName : docs).reduce((best, doc) => (distance(doc) < distance(best) ? doc : best));
}

async function kakaoGet(
  kind: "keyword" | "address",
  params: Record<string, string>,
  { apiKey, fetchFn = fetch }: KakaoOptions,
): Promise<KakaoDocument[]> {
  const url = new URL(`${KAKAO_LOCAL_BASE}/${kind}.json`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  let response: Response;
  try {
    response = await fetchFn(url, {
      headers: { Authorization: `KakaoAK ${apiKey}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new UpstreamError(`kakao ${kind} request failed: ${String(error)}`);
  }

  if (!response.ok) {
    throw new UpstreamError(`kakao ${kind} responded ${response.status}`);
  }

  const data = await response.json().catch(() => null);
  return Array.isArray(data?.documents) ? data.documents : [];
}

/** "연남동", "성수동1가", "마포구" 같은 행정구역명인지 */
export function isAdministrativeArea(query: string): boolean {
  return /(동|동\d+가|구|읍|면|리)$/.test(query.trim()) && !/\s/.test(query.trim());
}

/**
 * 지명 → 좌표. 역·가게·랜드마크는 키워드 검색이 잘 잡고, 행정구역은 키워드 검색이
 * 엉뚱한 길 이름을 돌려주는 경우가 있어("연남동" → "끼리끼리5길") 주소 검색을 먼저 쓴다.
 * 둘 다 못 찾으면 null (호출 측에서 GEOCODE_FAILED 판단).
 */
export async function geocodePlace(
  query: string,
  options: KakaoOptions,
  near?: { x: number; y: number },
): Promise<GeoPlace | null> {
  const order: Array<"keyword" | "address"> = isAdministrativeArea(query)
    ? ["address", "keyword"]
    : ["keyword", "address"];
  const first = await searchKakao(order[0], query, options, near);
  // "애월"처럼 동네 이름만 적으면 키워드 검색은 이름이 전혀 다른 관광지(새별오름)를 준다 → 주소를 믿는다
  const word = query.trim().split(/\s+/).at(-1) ?? query;
  const unrelated = order[0] === "keyword" && first && !first.place_name?.replace(/\s/g, "").includes(word);
  const doc = first && !unrelated ? first : ((await searchKakao(order[1], query, options, near)) ?? first);
  if (!doc) return null;

  const x = Number(doc.x);
  const y = Number(doc.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;

  return {
    query,
    name: doc.place_name || doc.address_name || query,
    address: doc.address_name ?? "",
    x,
    y,
  };
}
