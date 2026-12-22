import LandingClient from "./LandingClient";

/** `/?text=…` — 에러 화면의 "문장 고치기"에서 적었던 문장을 그대로 돌려받는다 */
export default async function Home({ searchParams }: PageProps<"/">) {
  const { text } = await searchParams;
  return <LandingClient initialText={typeof text === "string" ? text.slice(0, 300) : ""} />;
}
