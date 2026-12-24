import { expect, test } from "vitest";
import { isTourSpot } from "./course";
import { PACKAGES } from "./packages";
import { parseTrip } from "./trip";

test("every package is a complete course of public tourism data", () => {
  expect(new Set(PACKAGES.map((p) => p.id)).size).toBe(PACKAGES.length);
  for (const p of PACKAGES) {
    expect(p.id).toMatch(/^pkg-[a-z]+$/);
    expect(p.spots).toHaveLength(5);
    expect(p.spots.every((s) => isTourSpot(s) && s.description.endsWith("요."))).toBe(true);
    expect(parseTrip(p.trip)).toEqual(p.trip);
  }
});
