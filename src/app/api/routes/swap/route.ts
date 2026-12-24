import { signCourse } from "@/lib/server/courseSignature";
import { GalleryError, readSignedCourse } from "@/lib/server/gallery";
import { swapSpot } from "@/lib/server/swapSpot";
import { describeSpot } from "@/lib/server/tourCache";
import { createTourSearch, searchLodging } from "@/lib/server/tourapi";
import { toSeenIds } from "../generate/handler";

/** POST /api/routes/swap — 코스의 장소 하나를 근처의 다른 곳으로 바꾸고 다시 서명한다 (AI는 쓰지 않는다) */
export async function POST(request: Request) {
  try {
    const secret = process.env.GALLERY_SIGNING_SECRET;
    const apiKey = process.env.TOURAPI_KEY;
    if (!secret || !apiKey) throw new Error("missing env GALLERY_SIGNING_SECRET or TOURAPI_KEY");

    const body = await request.json().catch(() => null);
    // 우리 서버가 만든 코스만 다시 서명한다
    const course = readSignedCourse(body?.course, body?.signature, secret);
    const swapped = await swapSpot(course, body?.spotId, toSeenIds(body?.seen), {
      search: createTourSearch({ apiKey }),
      searchLodging: (at) => searchLodging(at, { apiKey }),
      describe: describeSpot,
    });
    if (!swapped) return Response.json({ error: "NO_OTHER_SPOT" }, { status: 422 });
    return Response.json({ ...swapped, signature: signCourse(swapped, secret) });
  } catch (error) {
    if (error instanceof GalleryError) return Response.json({ error: error.code }, { status: 400 });
    console.error("[swap] failure", error);
    return Response.json({ error: "UPSTREAM_ERROR" }, { status: 502 });
  }
}
