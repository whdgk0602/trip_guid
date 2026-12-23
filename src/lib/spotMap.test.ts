import { describe, expect, test } from "vitest";
import { formatDistance } from "./distance";
import { distanceToNext, mapUrl } from "./spotMap";

const spot = { id: "tour-1", name: "카페, 어니언", category: "카페", description: "", address: "서울 성동구", lat: 37.5447, lng: 127.0582 };

describe("mapUrl", () => {
  test("points at the coordinates when they are known", () => {
    expect(mapUrl(spot)).toBe(`https://map.kakao.com/link/map/${encodeURIComponent("카페  어니언")},37.5447,127.0582`);
  });
  test("searches by address and name for courses saved without coordinates", () => {
    expect(mapUrl({ ...spot, lat: undefined, lng: undefined })).toBe(
      `https://map.kakao.com/link/search/${encodeURIComponent("서울 성동구 카페, 어니언")}`,
    );
  });
  test("has no link for places whose details were erased", () => {
    expect(mapUrl({ ...spot, id: "123", name: "장소 1" })).toBeNull();
  });
});

describe("distance", () => {
  test("formats metres and kilometres", () => {
    expect([0, 0.346, 0.9996, 1.24, 12].map(formatDistance)).toEqual(["10m", "350m", "1km", "1.2km", "12km"]);
  });
  test("is null when either end has no coordinates", () => {
    expect(distanceToNext(spot, { ...spot, lat: 37.5492 })).toBe("500m");
    expect(distanceToNext(spot, { ...spot, lat: undefined })).toBeNull();
    expect(distanceToNext(spot)).toBeNull();
  });
});
