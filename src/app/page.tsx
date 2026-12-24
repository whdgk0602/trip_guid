import { tripFromQuery } from "@/lib/trip";
import { PACKAGES } from "@/lib/packages";
import LandingClient from "./LandingClient";

/** 에러 화면의 "고쳐 적기"에서 적었던 내용과 고른 조건을 그대로 돌려받는다 */
export default async function Home({ searchParams }: PageProps<"/">) {
  const query = await searchParams;
  return (
    <LandingClient
      initialText={typeof query.text === "string" ? query.text.slice(0, 300) : ""}
      packages={PACKAGES}
      initialTrip={tripFromQuery(query)}
    />
  );
}
