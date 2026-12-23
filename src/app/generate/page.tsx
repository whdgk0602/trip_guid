import { tripFromQuery } from "@/lib/trip";
import GenerateClient from "./GenerateClient";

export default async function GeneratePage({ searchParams }: PageProps<"/generate">) {
  const query = await searchParams;
  return <GenerateClient text={typeof query.text === "string" ? query.text : ""} trip={tripFromQuery(query)} />;
}
