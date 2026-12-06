"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { getFloor, type FloorId } from "@/data/floors";

const FloorWalkExperience = dynamic(
  () =>
    import("@/components/walkthrough/FloorWalkExperience").then(
      (m) => m.FloorWalkExperience,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-[100dvh] place-items-center bg-bg text-dim">
        Entering floor…
      </div>
    ),
  },
);

export function FloorWalkClient({ floorId }: { floorId: string }) {
  const router = useRouter();
  const floor = useMemo(() => getFloor(floorId as FloorId), [floorId]);

  useEffect(() => {
    if (!floor) router.replace("/building");
  }, [floor, router]);

  if (!floor) {
    return (
      <div className="grid h-[100dvh] place-items-center bg-bg text-dim">
        Loading walkthrough…
      </div>
    );
  }

  return <FloorWalkExperience floor={floor} />;
}
