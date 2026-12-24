import { HomePage } from "@/components/home/HomePage";
import { getHomeContent } from "@/lib/contentStore";

export default async function Page() {
  return <HomePage content={await getHomeContent()} />;
}
