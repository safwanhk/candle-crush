"use client";

import { HomeCharacters } from "@/components/home/HomeCharacters";
import { HomeClash } from "@/components/home/HomeClash";
import { HomeEnter } from "@/components/home/HomeEnter";
import { HomeFloors } from "@/components/home/HomeFloors";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeNarrative } from "@/components/home/HomeNarrative";
import { LazyVillaSection } from "@/components/home/LazyVillaSection";
import { useWorld } from "@/context/WorldContext";

export default function HomePage() {
  const { world } = useWorld();
  const s = world.site;

  return (
    <div className="home-page">
      <HomeHero siteName={s.siteName} tagline={s.tagline} />
      <HomeNarrative />
      <HomeFloors />
      <HomeCharacters />
      <HomeClash />
      <LazyVillaSection />
      <HomeEnter />
    </div>
  );
}
