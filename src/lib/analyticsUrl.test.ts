import { expect, test } from "vitest";
import { analyticsUrl } from "./analyticsUrl";

const site = "https://trip-guid.vercel.app";

test.each([
  ["/generate?text=%EC%9A%B0%EB%A6%AC%EC%A7%91", "/generate"],
  ["/?text=abc#x", "/"],
  ["/my/11111111-1111-4111-8111-111111111111", "/my/[id]"],
  ["/course/abc?x=1", "/course/[id]"],
  ["/my", "/my"],
  ["/gallery?course=abc", "/gallery"],
])("%s → %s", (from, to) => {
  expect(analyticsUrl(site + from)).toBe(site + to);
});
