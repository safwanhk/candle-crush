import { FLOORS } from "@/data/floors";
import { FloorWalkClient } from "@/app/building/walk/[floorId]/WalkClient";

export function generateStaticParams() {
  return FLOORS.map((f) => ({ floorId: f.id }));
}

export default async function FloorWalkPage({
  params,
}: {
  params: Promise<{ floorId: string }>;
}) {
  const { floorId } = await params;
  return <FloorWalkClient floorId={floorId} />;
}
