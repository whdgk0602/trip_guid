import { describe, expect, test, vi } from "vitest";
import { UpstreamError } from "./llm";
import { classify, createTourSearch, toPhoto } from "./tourapi";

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
