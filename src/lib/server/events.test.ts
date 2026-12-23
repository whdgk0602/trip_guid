import { describe, expect, test } from "vitest";
import { pickEvents, type Festival } from "./events";

const at = { lat: 37.54, lng: 127.05 };
const make = (id: string, start: string, end: string, over: Partial<Festival> = {}): Festival => ({
  id, title: id, address: "서울", start, end, lat: 37.55, lng: 127.05, isFestival: true, ...over,
});
const ids = (list: { id: string }[]) => list.map((e) => e.id);

describe("pickEvents", () => {
  const today = "2026-12-23";
  test("keeps events that overlap the trip dates", () => {
    const list = [make("before", "2026-12-01", "2026-12-25"), make("during", "2026-12-20", "2026-12-26"), make("after", "2026-12-28", "2026-12-30")];
    expect(ids(pickEvents(list, at, today, { start: "2026-12-26", end: "2026-12-27" }))).toEqual(["during"]);
  });
  test("looks a month ahead without dates, and shows nothing for a past trip", () => {
    const list = [make("soon", "2027-01-20", "2027-01-24"), make("far", "2027-03-01", "2027-03-02")];
    expect(ids(pickEvents(list, at, today))).toEqual(["soon"]);
    expect(pickEvents([make("now", "2026-12-01", "2026-12-30")], at, today, { start: "2026-12-10", end: "2026-12-11" })).toEqual([]);
  });
  test("drops distant ones, puts festivals first, then the nearest, up to three", () => {
    const d = ["2026-12-20", "2026-12-30"] as const;
    const list = [
      make("show", ...d, { isFestival: false, lat: 37.541 }),
      make("busan", ...d, { lat: 35.1, lng: 129 }),
      make("b", ...d, { lat: 37.6 }),
      make("a", ...d, { lat: 37.56 }),
    ];
    expect(ids(pickEvents(list, at, today))).toEqual(["a", "b", "show"]);
  });
});
