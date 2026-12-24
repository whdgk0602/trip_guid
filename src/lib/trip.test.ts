import { describe, expect, test } from "vitest";
import { dateRangeLabel, koreanDate, parseTrip, thisWeekend, tripFromQuery, tripQuery } from "./trip";

describe("parseTrip", () => {
  test("keeps known values in a fixed order", () => {
    expect(JSON.stringify(parseTrip({ tastes: ["cafe", "food", "x"], companion: "friend", start: "2026-12-26" }))).toBe(
      '{"start":"2026-12-26","end":"2026-12-26","companion":"friend","tastes":["food","cafe"]}',
    );
  });
  test("drops impossible dates, reversed ranges and unknown values", () => {
    expect(parseTrip({ start: "2026-02-31", companion: "boss", tastes: "cafe" })).toBeUndefined();
    expect(parseTrip({ start: "2026-12-27", end: "2026-12-26" })).toBeUndefined();
    expect(parseTrip(null)).toBeUndefined();
  });
  test("survives a trip through the URL", () => {
    const trip = parseTrip({ start: "2026-12-26", end: "2026-12-27", companion: "couple", tastes: ["park", "culture"] });
    expect(tripFromQuery(Object.fromEntries(new URLSearchParams(tripQuery("성수", trip))))).toEqual(trip);
    expect(tripFromQuery({ text: "성수" })).toBeUndefined();
  });
});

test("dates follow Korean time and the coming weekend", () => {
  expect(koreanDate(new Date("2026-12-23T16:00:00Z"))).toBe("2026-12-24");
  expect(thisWeekend("2026-12-24")).toEqual({ start: "2026-12-26", end: "2026-12-27" });
  expect(thisWeekend("2026-12-26")).toEqual({ start: "2026-12-26", end: "2026-12-27" });
  expect(thisWeekend("2026-12-27")).toEqual({ start: "2026-12-27", end: "2026-12-27" });
  expect(dateRangeLabel("2026-12-26", "2026-12-27")).toBe("12월 26일~12월 27일");
});

test("an overnight trip runs to the next day and keeps its shape", () => {
  const trip = parseTrip({ start: "2026-12-31", nights: 1 });
  expect(trip).toEqual({ start: "2026-12-31", end: "2027-01-01", nights: 1 });
  expect(parseTrip(trip)).toEqual(trip);
  expect(tripFromQuery(Object.fromEntries(new URLSearchParams(tripQuery("전주", trip))))).toEqual(trip);
  expect(parseTrip({ nights: 3 })).toBeUndefined();
});
