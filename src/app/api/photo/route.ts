import { fetchTourPhoto } from "@/lib/server/photoProxy";

/** GET /api/photo?src=… — 공유 카드(PNG)를 만들 때만 쓰는 사진 중계 */
export async function GET(request: Request) {
  return fetchTourPhoto(new URL(request.url).searchParams.get("src"));
}
