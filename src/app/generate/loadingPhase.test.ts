import { describe, expect, test } from "vitest";
import { getLoadingArea, getLoadingStep, LOADING_STEPS } from "./loadingPhase";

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

describe("getLoadingArea", () => {
  test("uses places found in the sentence, or a generic phrase", () => {
    expect(getLoadingArea("퇴근길에 성수역에서 내려서 서울숲까지 걸어가요")).toBe("성수역에서 서울숲까지");
    expect(getLoadingArea("토요일마다 망원시장에 들러요")).toBe("망원시장 주변을");
    expect(getLoadingArea("회사에서 집까지 그냥 걸어가요")).toBe("동네를");
  });
});
