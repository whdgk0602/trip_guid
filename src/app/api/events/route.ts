import { pickEvents } from "@/lib/server/events";
import { loadFestivals } from "@/lib/server/tourCache";
import { koreanDate, parseTrip } from "@/lib/trip";

/** GET /api/events?lat=&lng=&start=&end= — 여행 기간에 근처에서 열리는 축제·행사 */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const lat = Number(query.get("lat"));
  const lng = Number(query.get("lng"));
  if (!lat || !lng) return Response.json({ error: "INVALID" }, { status: 400 });
  try {
    const today = koreanDate();
    const trip = parseTrip({ start: query.get("start"), end: query.get("end") });
    return Response.json({ events: pickEvents(await loadFestivals(today), { lat, lng }, today, trip) });
  } catch (error) {
    console.error("[events] failure", error);
    return Response.json({ error: "UPSTREAM_ERROR" }, { status: 502 });
  }
}
