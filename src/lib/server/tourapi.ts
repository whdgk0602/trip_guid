import type { SpotPhoto } from "@/lib/course";
import { TOUR_ID_PREFIX } from "@/lib/course";
import type { SpotDetail } from "@/lib/spotDetail";
import type { Candidate } from "./curateSpots";
import type { Festival } from "./events";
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

async function callTour<T>(
  operation: string,
  query: Record<string, string>,
  { apiKey, fetchFn = fetch }: TourOptions,
): Promise<T[]> {
  const params = new URLSearchParams({
    serviceKey: apiKey,
    MobileOS: "WEB",
    MobileApp: "dailyroute",
    _type: "json",
    pageNo: "1",
    ...query,
  });
  let response: Response;
  try {
    response = await fetchFn(`${TOUR_BASE}/${operation}?${params}`, {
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

function fetchNearby({ x, y }: Point, options: TourOptions): Promise<TourItem[]> {
  return callTour(
    "locationBasedList2",
    {
      mapX: String(x),
      mapY: String(y),
      radius: String(MAX_RADIUS_M),
      numOfRows: MAX_ROWS,
      arrange: "E", // 가까운 순
    },
    options,
  );
}

/** 태그와 군더더기를 걷어낸다. "-"로 시작하는 줄은 쉼표로 잇는다 */
export function cleanTourText(value: string | undefined): string {
  return (value ?? "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

/** 관광 타입마다 필드 이름이 달라서 앞에서부터 처음 있는 값을 쓴다 */
const FACTS: [label: string, fields: string[]][] = [
  ["이용시간", ["opentimefood", "usetime", "usetimeculture", "usetimeleports", "opentime"]],
  ["쉬는 날", ["restdatefood", "restdate", "restdateculture", "restdateleports", "restdateshopping"]],
  ["체크인", ["checkintime"]],
  ["체크아웃", ["checkouttime"]],
  ["대표 메뉴", ["firstmenu"]],
  ["다른 메뉴", ["treatmenu"]],
  ["이용요금", ["usefee", "usefeeleports"]],
  ["주차", ["parkingfood", "parking", "parkingculture", "parkingleports", "parkingshopping", "parkinglodging"]],
];

/** 줄바꿈 없이 붙어 오는 이용시간을 요일·항목마다 나눈다. "10:30~22:00- 마지막 주문"처럼 온다 */
export function splitFactLines(value: string): string {
  return value
    .replace(/\s*(\[[^\]]+\])\s*/g, "\n$1\n")
    .replace(/\s*-(?:\s+(?=\S)|(?=[가-힣]))/g, "\n")
    .replace(/(^|\s)-(?=\d)/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n");
}

const MAX_PHOTOS = 6;

/** 장소 하나의 소개글·이용 정보·사진. 없는 장소면 null */
export async function fetchSpotDetail(contentId: string, options: TourOptions): Promise<SpotDetail | null> {
  const [common] = await callTour<TourItem & { contenttypeid?: string; overview?: string }>(
    "detailCommon2",
    { contentId },
    options,
  );
  if (!common?.contenttypeid) return null;

  const [[intro = {}], images] = await Promise.all([
    callTour<Record<string, string>>("detailIntro2", { contentId, contentTypeId: common.contenttypeid }, options),
    callTour<{ originimgurl?: string; cpyrhtDivCd?: string }>(
      "detailImage2",
      { contentId, imageYN: "Y", numOfRows: "20" },
      options,
    ),
  ]);
  return {
    overview: cleanTourText(common.overview),
    facts: FACTS.flatMap(([label, fields]) => {
      const value = fields.map((f) => splitFactLines(cleanTourText(intro[f]))).find(Boolean);
      return value ? [{ label, value }] : [];
    }),
    photos: images
      .flatMap((i) => toPhoto({ firstimage: i.originimgurl, cpyrhtDivCd: i.cpyrhtDivCd }) ?? [])
      .slice(0, MAX_PHOTOS),
  };
}

const toIsoDate = (value = "") => value.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3");

/** 오늘 이후에 끝나는 전국 축제·행사 */
export async function fetchFestivals(today: string, options: TourOptions): Promise<Festival[]> {
  const items = await callTour<TourItem & { eventstartdate?: string; eventenddate?: string }>(
    "searchFestival2",
    { eventStartDate: today.replace(/-/g, ""), numOfRows: MAX_ROWS },
    options,
  );
  return items.flatMap((item) => {
    const { lat, lng } = toCoordinates(item);
    const start = toIsoDate(item.eventstartdate);
    const end = toIsoDate(item.eventenddate);
    if (!item.contentid || !item.title || lat === undefined || lng === undefined || !start || !end) return [];
    const photo = toPhoto(item);
    return [
      {
        id: `${TOUR_ID_PREFIX}${item.contentid}`,
        title: item.title.trim(),
        address: item.addr1?.trim() ?? "",
        start,
        end,
        lat,
        lng,
        isFestival: (item.lclsSystm3 ?? "").startsWith("EV01"),
        ...(photo && { photo }),
      },
    ];
  });
}

function toCoordinates({ mapx, mapy }: TourItem): { lat?: number; lng?: number } {
  const lng = Number(mapx);
  const lat = Number(mapy);
  return lng && lat ? { lat, lng } : {};
}

function toCandidates(items: TourItem[], anchorIndex: number, kindOf = classify): (Candidate & { distance: number })[] {
  return items
    .flatMap((item) => {
      const kind = kindOf(item.lclsSystm3 ?? "");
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

const LODGING_TYPE = "32";
/** 숙소는 차로 옮겨 가도 되므로 장소보다 넓게 찾는다 */
const LODGING_RADIUS_M = "10000";

/** 숙박 분류(AC) 가운데 모텔(AC04)은 추천하지 않는다 */
function classifyLodging(code: string): [string, string] | null {
  return code.startsWith("AC") && !code.startsWith("AC04") ? ["lodging", "숙소"] : null;
}

/** 근처 숙소. 사진이 있는 곳을 앞에, 그 안에서는 가까운 순 */
export async function searchLodging({ x, y }: Point, options: TourOptions): Promise<Candidate[]> {
  const items = await callTour<TourItem>(
    "locationBasedList2",
    {
      mapX: String(x),
      mapY: String(y),
      radius: LODGING_RADIUS_M,
      contentTypeId: LODGING_TYPE,
      numOfRows: "100",
      arrange: "E",
    },
    options,
  );
  return toCandidates(items, 0, classifyLodging).map(({ distance: _distance, ...candidate }) => {
    void _distance;
    return candidate;
  });
}
