import type { FetchFn } from "./llm";

/** 관광공사 사진 서버의 사진 파일만. 아무 주소나 대신 불러오는 통로가 되지 않게 형식을 고정한다 */
const TOUR_PHOTO = /^https:\/\/tong\.visitkorea\.or\.kr\/cms\/resource(?:_photo)?\/[\w/.-]+\.(?:jpe?g|png|gif|bmp)$/i;
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * 관광공사 사진 서버는 CORS를 허용하지 않아 브라우저에서 PNG로 합칠 수 없다. 같은 출처로 중계한다.
 * 파일은 바꾸지 않고 그대로 전달한다. 카드에 넣어도 되는지(1유형)는 SpotPhoto.canExport로 화면에서 거른다.
 */
export async function fetchTourPhoto(src: string | null, fetchFn: FetchFn = fetch): Promise<Response> {
  if (!src || !TOUR_PHOTO.test(src) || src.includes("..")) return new Response(null, { status: 400 });
  try {
    const upstream = await fetchFn(src, { redirect: "error", signal: AbortSignal.timeout(8_000) });
    const type = upstream.headers.get("content-type") ?? "";
    const tooBig = Number(upstream.headers.get("content-length") ?? 0) > MAX_BYTES;
    if (!upstream.ok || !type.startsWith("image/") || type.includes("svg") || tooBig) {
      return new Response(null, { status: 502 });
    }
    return new Response(upstream.body, {
      headers: {
        "Content-Type": type === "image/jpg" ? "image/jpeg" : type,
        "Cache-Control": "public, max-age=86400, s-maxage=604800",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
