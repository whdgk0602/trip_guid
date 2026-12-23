import { expect, test } from "vitest";
import { isValidRouteInput } from "./validateRouteInput";

test("accepts anything from a neighbourhood name to a 300-character story", () => {
  expect(isValidRouteInput("성수")).toBe(true);
  expect(isValidRouteInput("a".repeat(300))).toBe(true);
  expect(isValidRouteInput(" 섬 ")).toBe(false);
  expect(isValidRouteInput("a".repeat(301))).toBe(false);
});
