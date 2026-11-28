import { getAllPapers } from "@/lib/papers";
import HomeClient from "@/components/home-client";
import OpeningExperience from "@/components/intro/opening-experience";

export default async function Home() {
  const papers = getAllPapers();
  return <OpeningExperience><HomeClient papers={papers} /></OpeningExperience>;
}
