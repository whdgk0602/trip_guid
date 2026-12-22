import { describe, expect, test } from "vitest";
import { getGenerateErrorView, toGenerateErrorCode } from "./generateError";

describe("toGenerateErrorCode", () => {
  test("passes through known API codes", () => {
    expect(toGenerateErrorCode({ error: "PLACE_NOT_FOUND" })).toBe("PLACE_NOT_FOUND");
    expect(toGenerateErrorCode({ error: "GEOCODE_FAILED" })).toBe("GEOCODE_FAILED");
    expect(toGenerateErrorCode({ error: "INVALID_INPUT" })).toBe("INVALID_INPUT");
    expect(toGenerateErrorCode({ error: "NO_NEARBY_SPOTS" })).toBe("NO_NEARBY_SPOTS");
  });

  test("treats anything else as a retryable upstream error", () => {
    expect(toGenerateErrorCode({ error: "WHATEVER" })).toBe("UPSTREAM_ERROR");
    expect(toGenerateErrorCode(null)).toBe("UPSTREAM_ERROR");
  });
});

describe("getGenerateErrorView", () => {
  test("input problems lead with fixing the sentence, not retry", () => {
    for (const code of ["PLACE_NOT_FOUND", "GEOCODE_FAILED", "INVALID_INPUT", "NO_NEARBY_SPOTS"] as const) {
      expect(getGenerateErrorView(code).retryFirst).toBe(false);
    }
  });

  test("each error has its own illustration", () => {
    expect(getGenerateErrorView("PLACE_NOT_FOUND").art).toBe("/error-place.svg");
    expect(getGenerateErrorView("NO_NEARBY_SPOTS").art).toBe("/error-none.svg");
    expect(getGenerateErrorView("UPSTREAM_ERROR").art).toBe("/error-temp.svg");
  });

  test("GEOCODE_FAILED mentions spelling", () => {
    expect(getGenerateErrorView("GEOCODE_FAILED").description).toContain("철자");
  });

  test("upstream errors lead with retry", () => {
    expect(getGenerateErrorView("UPSTREAM_ERROR").retryFirst).toBe(true);
  });
});
