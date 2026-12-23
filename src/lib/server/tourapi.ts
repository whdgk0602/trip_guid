import type { SpotPhoto } from "@/lib/course";
import { TOUR_ID_PREFIX } from "@/lib/course";
import type { Candidate } from "./curateSpots";
import { UpstreamError, type FetchFn } from "./llm";

const TOUR_BASE = "https://apis.data.go.kr/B551011/KorService2";
const TIMEOUT_MS = 8_000;
/** 한 번에 이 반경까지 받아 두고, 더 좁은 반경은 거리로 거른다 (호출 수 절약: 개발계정 하루 1,000건) */
const MAX_RADIUS_M = 2000;
const MAX_ROWS = "1000";

type TourItem = {
  contentid?: string;
  title?: string;
  addr1?: string;
  dist?: string;
  mapx?: string;
  mapy?: string;
  firstimage?: string;
  cpyrhtDivCd?: string;
  lclsSystm3?: string;
};

/**
 * 분류체계 코드(앞부분) → [스팟 종류, 설명에 쓰는 이름]. 긴 코드가 우선이고 null은 추천하지 않는 곳.
 * 표에 없는 분류(숙박, 쇼핑몰, 술집, 찜질방, 비석 등)도 추천하지 않는다.
 */
const KINDS: Record<string, [sourceKey: string, detail: string] | null> = {
  FD05: ["cafe", "카페"],
  FD050200: ["cafe", "찻집"],
  FD030100: ["cafe", "베이커리"],
  FD01: ["food", "한식집"],
  FD020100: ["food", "중식당"],
  FD020200: ["food", "일식당"],
  FD020300: ["food", "양식당"],
  FD02: ["food", "식당"],
  FD030400: ["food", "분식집"],
  FD03: ["food", "식당"],
  VE03: ["park", "공원"],
  NA010200: ["park", "숲"],
  NA040700: ["park", "수목원·정원"],
  HS01: ["attraction", "역사 유적"],
  HS03: ["attraction", "종교 유적"],
  NA: ["attraction", "자연 명소"],
  VE01: ["attraction", "랜드마크"],
  VE010500: null,
  VE010600: null,
  VE010700: null,
  VE02: ["attraction", "테마 공간"],
  VE04: ["attraction", "거리"],
  EX01: ["attraction", "전통문화 체험 공간"],
  EX060100: ["attraction", "근대 산업 유산"],
  SH06: ["attraction", "시장"],
  VE060100: ["culture", "공연장"],
  VE060200: ["culture", "영화관"],
  VE070100: ["culture", "박물관"],
  VE070200: ["culture", "기념관"],
  VE070300: ["culture", "전시관"],
  VE070500: ["culture", "과학관"],
  VE070600: ["culture", "미술관"],
  VE090300: ["culture", "도서관"],
  VE120100: ["culture", "서점"],
};

export function classify(code: string): [sourceKey: string, detail: string] | null {
  for (let length = code.length; length >= 2; length -= 2) {
    const kind = KINDS[code.slice(0, length)];
    if (kind !== undefined) return kind;
  }
  return null;
}

/** 공공누리 1유형은 변형 가능, 3유형은 변경 금지. 유형을 모르는 사진은 쓰지 않는다 */
const LICENSES: Record<string, { type: number; canExport: boolean }> = {
  Type1: { type: 1, canExport: true },
  Type3: { type: 3, canExport: false },
};

export function toPhoto(item: Pick<TourItem, "firstimage" | "cpyrhtDivCd">): SpotPhoto | undefined {
  const license = LICENSES[item.cpyrhtDivCd ?? ""];
  if (!item.firstimage || !license) return undefined;
  return {
    url: item.firstimage.replace(/^http:/, "https:"),
    source: "tourapi",
    credit: `한국관광공사 (공공누리 ${license.type}유형)`,
    canExport: license.canExport,
  };
}

type TourOptions = { apiKey: string; fetchFn?: FetchFn };
type Point = { x: number; y: number };

async function fetchNearby({ x, y }: Point, { apiKey, fetchFn = fetch }: TourOptions): Promise<TourItem[]> {
  const params = new URLSearchParams({
    serviceKey: apiKey,
    MobileOS: "WEB",
    MobileApp: "dailyroute",
    _type: "json",
    mapX: String(x),
    mapY: String(y),
    radius: String(MAX_RADIUS_M),
    numOfRows: MAX_ROWS,
    pageNo: "1",
    arrange: "E", // 가까운 순
  });
  let response: Response;
  try {
    response = await fetchFn(`${TOUR_BASE}/locationBasedList2?${params}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    // 오류 메시지에 URL(인증키 포함)이 섞이지 않게 이름만 남긴다
    throw new UpstreamError(`tourapi request failed: ${error instanceof Error ? error.name : "unknown"}`);
  }
  const data = await response.json().catch(() => null);
  const code = data?.response?.header?.resultCode;
  if (!response.ok || code !== "0000") {
    const reason = data?.OpenAPI_ServiceResponse?.cmmMsgHeader?.errMsg ?? code ?? "";
    throw new UpstreamError(`tourapi responded ${response.status} ${reason}`.trim());
  }
  // 결과가 없으면 items가 빈 문자열, 하나면 item이 객체로 온다
  return [data.response.body?.items?.item ?? []].flat();
}

function toCoordinates({ mapx, mapy }: TourItem): { lat?: number; lng?: number } {
  const lng = Number(mapx);
  const lat = Number(mapy);
  return lng && lat ? { lat, lng } : {};
}

function toCandidates(items: TourItem[], anchorIndex: number): (Candidate & { distance: number })[] {
  return items
    .flatMap((item) => {
      const kind = classify(item.lclsSystm3 ?? "");
      if (!kind || !item.contentid || !item.title) return [];
      return [
        {
          id: `${TOUR_ID_PREFIX}${item.contentid}`,
          // "화랑공원(성남)"처럼 끝에 붙은 지역 표시는 뺀다
          name: item.title.replace(/\s*\([^()]*\)\s*$/, "").trim() || item.title.trim(),
          sourceKey: kind[0],
          categoryDetail: kind[1],
          address: item.addr1?.trim() ?? "",
          ...toCoordinates(item),
          photo: toPhoto(item),
          anchorIndex,
          distance: Number(item.dist),
        },
      ];
    })
    // 사진이 있는 곳을 앞에. 정렬이 안정적이라 그 안에서는 가까운 순이 유지된다
    .sort((a, b) => Number(Boolean(b.photo)) - Number(Boolean(a.photo)));
}

/**
 * 경로 지점 주변의 장소 검색 (FR-3). 요청 하나마다 새로 만들어 쓴다 —
 * 반경을 넓혀 다시 물어도 지점마다 API는 한 번만 부른다.
 */
export function createTourSearch(options: TourOptions) {
  const loaded = new Map<string, Promise<TourItem[]>>();

  return async (anchors: Point[], radiusM: number): Promise<Candidate[]> => {
    const lists = await Promise.all(
      anchors.map(async (anchor, index) => {
        const key = `${anchor.x},${anchor.y}`;
        if (!loaded.has(key)) loaded.set(key, fetchNearby(anchor, options));
        return toCandidates((await loaded.get(key))!, index)
          .filter((c) => c.distance <= radiusM)
          .map(({ distance: _distance, ...candidate }) => {
            void _distance;
            return candidate;
          });
      }),
    );
    return lists.flat();
  };
}
