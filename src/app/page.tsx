"use client";

import { Confessionals } from "@/components/feed/Confessionals";
import { VillaStage } from "@/components/villa/VillaStage";

export default function VillaPage() {
  return (
    <section className="lounge grid h-full grid-cols-[1fr_380px] max-[980px]:grid-cols-1 max-[980px]:h-auto">
      <VillaStage />
      <Confessionals />
    </section>
  );
}
