"use client";

import { Analytics } from "@vercel/analytics/next";
import { analyticsUrl } from "@/lib/analyticsUrl";

/** 방문 수와 많이 본 화면만 센다. 이용자가 적은 경로는 보내지 않는다 */
export function VisitAnalytics() {
  return <Analytics beforeSend={(event) => ({ ...event, url: analyticsUrl(event.url) })} />;
}
