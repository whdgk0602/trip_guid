import { loadSpotDetail } from "@/lib/server/tourCache";

/** GET /api/spots/[id] — 장소 소개글, 이용 정보, 사진 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const detail = await loadSpotDetail((await params).id);
    return detail
      ? Response.json(detail, { headers: { "Cache-Control": "public, max-age=3600" } })
      : Response.json({ error: "NOT_FOUND" }, { status: 404 });
  } catch (error) {
    console.error("[spots] failure", error);
    return Response.json({ error: "UPSTREAM_ERROR" }, { status: 502 });
  }
}
