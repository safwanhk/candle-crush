"use client";

import { HomeCharacters } from "@/components/home/HomeCharacters";
import { HomeClash } from "@/components/home/HomeClash";
import { HomeEngine } from "@/components/home/HomeEngine";
import { HomeEnter } from "@/components/home/HomeEnter";
import { HomeFloors } from "@/components/home/HomeFloors";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeNarrative } from "@/components/home/HomeNarrative";
import { HomeProofBar } from "@/components/home/HomeProofBar";
import { HomeRoadmap } from "@/components/home/HomeRoadmap";
import { useWorld } from "@/context/WorldContext";

export default function HomePage() {
  const { world } = useWorld();
  const s = world.site;

  return (
    <div className="home-page">
      <HomeHero siteName={s.siteName} tagline={s.tagline} />
      <HomeProofBar />
      <HomeNarrative />
      <HomeEngine />
      <HomeFloors />
      <HomeCharacters />
      <HomeClash />
      <HomeRoadmap />
      <HomeEnter />
    </div>
  );
}
