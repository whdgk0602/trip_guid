import { describe, expect, test, vi } from "vitest";
import { geocodePlace, isAdministrativeArea } from "./kakao";

describe("isAdministrativeArea", () => {
  test("detects 동/가/구 style area names", () => {
    expect(isAdministrativeArea("연남동")).toBe(true);
    expect(isAdministrativeArea("성수동1가")).toBe(true);
    expect(isAdministrativeArea("마포구")).toBe(true);
  });

  test("does not match stations, parks or multi-word names", () => {
    expect(isAdministrativeArea("강남역")).toBe(false);
    expect(isAdministrativeArea("서울숲")).toBe(false);
    expect(isAdministrativeArea("성수동 카페거리")).toBe(false);
  });
});
import { UpstreamError } from "./llm";

function kakaoResponse(documents: object[]) {
  return new Response(JSON.stringify({ documents }), { status: 200 });
}

describe("geocodePlace", () => {
  test("returns the first keyword-search hit with numeric coordinates", async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      kakaoResponse([
        {
          place_name: "강남역 2호선",
          address_name: "서울 강남구 역삼동 858",
          x: "127.0280",
          y: "37.4980",
        },
      ]),
    );

    const result = await geocodePlace("강남역", { apiKey: "k", fetchFn });

    expect(result).toEqual({
      query: "강남역",
      name: "강남역 2호선",
      address: "서울 강남구 역삼동 858",
      x: 127.028,
      y: 37.498,
    });
    const [url, init] = fetchFn.mock.calls[0];
    expect(String(url)).toContain("/v2/local/search/keyword.json");
    expect(new URL(String(url)).searchParams.get("query")).toBe("강남역");
    expect(init.headers.Authorization).toBe("KakaoAK k");
  });

  test("searches by address first for administrative areas", async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      kakaoResponse([
        { address_name: "서울 마포구 연남동", x: "126.92", y: "37.56" },
      ]),
    );

    const result = await geocodePlace("연남동", { apiKey: "k", fetchFn });

    expect(String(fetchFn.mock.calls[0][0])).toContain(
      "/v2/local/search/address.json",
    );
    expect(result).toMatchObject({ name: "서울 마포구 연남동" });
  });

  test("falls back to address search when keyword search finds nothing", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(kakaoResponse([]))
      .mockResolvedValueOnce(
        kakaoResponse([
          { address_name: "서울 마포구 망원동", x: "126.90", y: "37.55" },
        ]),
      );

    const result = await geocodePlace("망리단길", { apiKey: "k", fetchFn });

    expect(String(fetchFn.mock.calls[0][0])).toContain(
      "/v2/local/search/keyword.json",
    );
    expect(String(fetchFn.mock.calls[1][0])).toContain(
      "/v2/local/search/address.json",
    );
    expect(result).toMatchObject({ name: "서울 마포구 망원동", x: 126.9 });
  });

  test("with `near`, picks the candidate closest to the previous route point", async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      kakaoResponse([
        { place_name: "원대리", address_name: "충북 제천시 수산면 원대리", x: "128.18", y: "36.93" },
        { place_name: "원대리", address_name: "강원 인제군 인제읍 원대리", x: "128.22", y: "38.02" },
      ]),
    );
    const inje = { x: 128.17, y: 38.07 };

    const result = await geocodePlace("원대리", { apiKey: "k", fetchFn }, inje);

    expect(result?.address).toBe("강원 인제군 인제읍 원대리");
    expect(new URL(String(fetchFn.mock.calls[0][0])).searchParams.get("size")).toBe("5");
  });

  test("uses the address when the keyword hit has an unrelated name, else keeps the hit", async () => {
    const hit = { place_name: "새별오름", address_name: "제주 제주시 애월읍 봉성리", x: "126.35", y: "33.36" };
    const area = { address_name: "제주 제주시 애월읍", x: "126.32", y: "33.46" };
    const find = (address: object[]) =>
      geocodePlace("제주 애월", {
        apiKey: "k",
        fetchFn: vi.fn(async (url: URL | RequestInfo) => kakaoResponse(String(url).includes("/address") ? address : [hit])),
      });

    expect((await find([area]))?.y).toBe(33.46);
    expect((await find([]))?.y).toBe(33.36);
  });

  test("with `near`, prefers the exact name over a closer place that only contains it", async () => {
    const docs = [
      { place_name: "세미원", address_name: "경기 양평군", x: "127.3239", y: "37.5409" },
      { place_name: "두물머리 세미원 무료주차장", address_name: "경기 양평군", x: "127.3200", y: "37.5380" },
    ];
    const near = { x: 127.3158, y: 37.5328 };
    const find = (list: object[]) =>
      geocodePlace("세미원", { apiKey: "k", fetchFn: vi.fn().mockResolvedValue(kakaoResponse(list)) }, near);

    expect((await find(docs))?.name).toBe("세미원");
    // 멀리 있는 같은 이름보다는 가까운 후보
    expect((await find([{ ...docs[0], y: "36.5" }, docs[1]]))?.name).toBe("두물머리 세미원 무료주차장");
  });

  test("returns null when neither search finds the place", async () => {
    const fetchFn = vi.fn().mockResolvedValue(kakaoResponse([]));

    expect(await geocodePlace("없는곳", { apiKey: "k", fetchFn })).toBeNull();
  });

  test("throws UpstreamError when Kakao returns an error status", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValue(new Response("{}", { status: 401 }));

    await expect(
      geocodePlace("강남역", { apiKey: "k", fetchFn }),
    ).rejects.toBeInstanceOf(UpstreamError);
  });
});
