import { describe, expect, test, vi } from "vitest";
import { UpstreamError } from "./llm";
import { classify, cleanTourText, createTourSearch, fetchFestivals, fetchSpotDetail, searchLodging, splitFactLines, toPhoto } from "./tourapi";

const anchor = { x: 127.05, y: 37.54 };

function item(id: string, dist: number, over: object = {}) {
  return {
    contentid: id,
    title: `장소${id}`,
    addr1: "서울 성동구",
    dist: String(dist),
    firstimage: "",
    cpyrhtDivCd: "",
    lclsSystm3: "FD050100",
    ...over,
  };
}

function tourResponse(items: unknown) {
  return new Response(
    JSON.stringify({ response: { header: { resultCode: "0000" }, body: { items: items === "" ? "" : { item: items } } } }),
  );
}

describe("classify", () => {
  test("uses the most specific code", () => {
    expect(classify("FD050100")).toEqual(["cafe", "카페"]);
    expect(classify("FD030100")).toEqual(["cafe", "베이커리"]);
    expect(classify("FD030300")?.[0]).toBe("food");
    expect(classify("VE030100")?.[0]).toBe("park");
    expect(classify("NA020100")?.[0]).toBe("attraction");
  });

  test("leaves out bars, lodging, statues and unknown codes", () => {
    for (const code of ["FD040100", "AC010100", "VE010500", "HS020100", "", "ZZ"]) {
      expect(classify(code)).toBeNull();
    }
  });
});

describe("toPhoto", () => {
  test("only type 1 photos may go into share cards", () => {
    expect(toPhoto({ firstimage: "http://tong.visitkorea.or.kr/a.jpg", cpyrhtDivCd: "Type1" })).toEqual({
      url: "https://tong.visitkorea.or.kr/a.jpg",
      source: "tourapi",
      credit: "한국관광공사 (공공누리 1유형)",
      canExport: true,
    });
    expect(toPhoto({ firstimage: "https://a/b.jpg", cpyrhtDivCd: "Type3" })?.canExport).toBe(false);
  });

  test("skips photos without a known license", () => {
    expect(toPhoto({ firstimage: "https://a/b.jpg", cpyrhtDivCd: "" })).toBeUndefined();
    expect(toPhoto({ firstimage: "", cpyrhtDivCd: "Type1" })).toBeUndefined();
  });
});

describe("createTourSearch", () => {
  test("widening the radius does not call the API again", async () => {
    const fetchFn = vi.fn(async () => tourResponse([item("1", 300), item("2", 900)]));
    const search = createTourSearch({ apiKey: "k", fetchFn });

    expect((await search([anchor], 500)).map((c) => c.id)).toEqual(["tour-1"]);
    expect((await search([anchor], 1000)).map((c) => c.id)).toEqual(["tour-1", "tour-2"]);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  test("puts places with a photo first, then nearest", async () => {
    const photo = { firstimage: "https://a/b.jpg", cpyrhtDivCd: "Type3" };
    const fetchFn = vi.fn(async () => tourResponse([item("1", 10), item("2", 20, photo), item("3", 30, photo)]));

    const result = await createTourSearch({ apiKey: "k", fetchFn })([anchor], 500);

    expect(result.map((c) => c.id)).toEqual(["tour-2", "tour-3", "tour-1"]);
  });

  test("handles empty and single-item results", async () => {
    const empty = createTourSearch({ apiKey: "k", fetchFn: vi.fn(async () => tourResponse("")) });
    expect(await empty([anchor], 500)).toEqual([]);
    const single = createTourSearch({ apiKey: "k", fetchFn: vi.fn(async () => tourResponse(item("1", 1))) });
    expect(await single([anchor], 500)).toHaveLength(1);
  });

  test("reports API errors without leaking the key", async () => {
    const denied = createTourSearch({
      apiKey: "secret-key",
      fetchFn: vi.fn(async () =>
        Response.json(
          { OpenAPI_ServiceResponse: { cmmMsgHeader: { errMsg: "SERVICE_KEY_IS_NOT_REGISTERED_ERROR" } } },
          { status: 403 },
        ),
      ),
    });
    await expect(denied([anchor], 500)).rejects.toThrow("SERVICE_KEY_IS_NOT_REGISTERED_ERROR");

    const broken = createTourSearch({
      apiKey: "secret-key",
      fetchFn: vi.fn(async () => {
        throw new TypeError("fetch failed: https://x?serviceKey=secret-key");
      }),
    });
    const error = await broken([anchor], 500).catch((e) => e);
    expect(error).toBeInstanceOf(UpstreamError);
    expect(error.message).not.toContain("secret-key");
  });
});

describe("fetchSpotDetail", () => {
  const replies: Record<string, unknown> = {
    detailCommon2: { contentid: "1", contenttypeid: "39", overview: "빵집이다.<br>2층도 있다." },
    detailIntro2: { opentimefood: "- 10:00~20:00<br />- 마지막 주문 19:30", restdatefood: "", firstmenu: "소금빵" },
    detailImage2: [
      { originimgurl: "http://tong.visitkorea.or.kr/1.jpg", cpyrhtDivCd: "Type1" },
      { originimgurl: "http://tong.visitkorea.or.kr/2.jpg", cpyrhtDivCd: "Type9" },
    ],
  };
  const fetchFn = vi.fn(async (url: URL | RequestInfo) =>
    tourResponse(replies[String(url).match(/KorService2\/(\w+)/)![1]]),
  );

  test("collects the overview, only the facts that exist, and usable photos", async () => {
    const detail = await fetchSpotDetail("1", { apiKey: "k", fetchFn });
    expect(detail?.overview).toBe("빵집이다.\n2층도 있다.");
    expect(detail?.facts).toEqual([
      { label: "이용시간", value: "10:00~20:00\n마지막 주문 19:30" },
      { label: "대표 메뉴", value: "소금빵" },
    ]);
    expect(detail?.photos.map((p) => p.url)).toEqual(["https://tong.visitkorea.or.kr/1.jpg"]);
  });

  test("is null for an unknown place", async () => {
    expect(await fetchSpotDetail("9", { apiKey: "k", fetchFn: vi.fn(async () => tourResponse("")) })).toBeNull();
  });
});

test("splitFactLines breaks up run-together opening hours but keeps ranges and phone numbers", () => {
  expect(splitFactLines("[평일]- 11:00~21:00- 준비시간 15:00~17:00[주말]- 12:00~20:00")).toBe(
    "[평일]\n11:00~21:00\n준비시간 15:00~17:00\n[주말]\n12:00~20:00",
  );
  expect(splitFactLines("-11:00~20:30 -준비 시간 15:30~16:00-마지막 주문 20:00")).toBe(
    "11:00~20:30\n준비 시간 15:30~16:00\n마지막 주문 20:00",
  );
  expect(splitFactLines("문의 02-123-4567, 10-12월 휴무")).toBe("문의 02-123-4567, 10-12월 휴무");
});

test("cleanTourText strips tags and entities", () => {
  expect(cleanTourText('<a href="x">누리집</a>&nbsp; A&amp;B')).toBe("누리집 A&B");
  expect(cleanTourText(undefined)).toBe("");
});

test("fetchFestivals reads dates and skips events without a location", async () => {
  const event = { ...item("5", 0, { lclsSystm3: "EV010200", mapx: "127.0", mapy: "37.5" }), eventstartdate: "20261231", eventenddate: "20270101" };
  const list = await fetchFestivals("2026-12-23", {
    apiKey: "k",
    fetchFn: vi.fn(async () => tourResponse([event, { ...event, mapx: "" }])),
  });
  expect(list).toMatchObject([{ id: "tour-5", start: "2026-12-31", end: "2027-01-01", isFestival: true }]);
});

test("searchLodging leaves out motels and puts stays with a photo first", async () => {
  const photo = { firstimage: "http://tong.visitkorea.or.kr/a.jpg", cpyrhtDivCd: "Type3" };
  const fetchFn = vi.fn(async () =>
    tourResponse([
      item("1", 100, { lclsSystm3: "AC010100" }),
      item("2", 200, { lclsSystm3: "AC040100", ...photo }),
      item("3", 300, { lclsSystm3: "AC030200", ...photo }),
    ]),
  );
  expect((await searchLodging(anchor, { apiKey: "k", fetchFn })).map((c) => c.id)).toEqual(["tour-3", "tour-1"]);
});
