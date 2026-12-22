import { describe, expect, test } from "vitest";
import { getLoadingStep, LOADING_STEPS } from "./loadingPhase";

describe("getLoadingStep", () => {
  test("advances through the steps over time", () => {
    expect(getLoadingStep(0)).toBe(0);
    expect(getLoadingStep(1500)).toBe(1);
    expect(getLoadingStep(4000)).toBe(2);
  });

  test("never moves past the last step while waiting for the response", () => {
    expect(getLoadingStep(60_000)).toBe(LOADING_STEPS.length - 1);
  });
});
