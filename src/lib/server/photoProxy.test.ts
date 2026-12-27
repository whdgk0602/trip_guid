import { describe, expect, test, vi } from "vitest";
import { fetchTourPhoto } from "./photoProxy";

const url = "https://tong.visitkorea.or.kr/cms/resource/77/2988777_image2_1.jpg";

describe("fetchTourPhoto", () => {
  test("relays a tour photo", async () => {
    const fetchFn = vi.fn(async () => new Response("img", { headers: { "content-type": "image/jpg" } }));
    const res = await fetchTourPhoto(url, fetchFn);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/jpeg");
  });

  test("relays photos from the second photo folder", async () => {
    const fetchFn = vi.fn(async () => new Response("img", { headers: { "content-type": "image/jpeg" } }));
    expect((await fetchTourPhoto(url.replace("/resource/", "/resource_photo/"), fetchFn)).status).toBe(200);
  });

  test("refuses every other address without fetching it", async () => {
    const fetchFn = vi.fn();
    for (const src of [
      null,
      "https://example.com/a.jpg",
      "http://169.254.169.254/latest.jpg",
      "https://tong.visitkorea.or.kr.evil.com/cms/resource/1/a.jpg",
      "https://tong.visitkorea.or.kr@evil.com/cms/resource/1/a.jpg",
      "https://tong.visitkorea.or.kr/cms/resource/../../admin/a.jpg",
      `${url}?x=1`,
    ]) {
      expect((await fetchTourPhoto(src, fetchFn)).status).toBe(400);
    }
    expect(fetchFn).not.toHaveBeenCalled();
  });

  test("does not relay non-image responses", async () => {
    const fetchFn = vi.fn(async () => new Response("<html>", { headers: { "content-type": "text/html" } }));
    expect((await fetchTourPhoto(url, fetchFn)).status).toBe(502);
  });
});
