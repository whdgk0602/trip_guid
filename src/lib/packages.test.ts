import { expect, test } from "vitest";
import { isTourSpot } from "./course";
import { PACKAGE_TABS, PACKAGES } from "./packages";
import { parseTrip } from "./trip";

test("every package is a complete course of public tourism data", () => {
  expect(new Set(PACKAGES.map((p) => p.id)).size).toBe(PACKAGES.length);
  for (const p of PACKAGES) {
    expect(p.id).toMatch(/^pkg-[a-z]+$/);
    expect(p.spots).toHaveLength(p.trip?.nights ? 9 : 5);
    expect(p.spots.every((s) => isTourSpot(s) && s.description.endsWith("요."))).toBe(true);
    expect(parseTrip(p.trip)).toEqual(p.trip);
  }
});

test("every tab has one overnight and three day trips, and no trip is left without a tab", () => {
  for (const [key] of PACKAGE_TABS) {
    const trips = PACKAGES.filter((p) => p.trip?.companion === key);
    expect(trips.map((p) => p.trip?.nights ?? 0)).toEqual([1, 0, 0, 0]);
  }
  expect(PACKAGES).toHaveLength(PACKAGE_TABS.length * 4);
});
