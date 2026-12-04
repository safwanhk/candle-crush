"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { CHARACTERS } from "@/data/characters";
import { COUPLES } from "@/data/couples";
import { DATE_EPISODES, LIVE_DATES } from "@/data/dates";
import { INITIAL_FEED, nextMockFeedEvent } from "@/data/feed";
import { utcHM } from "@/lib/format";
import type {
  Character,
  CharacterId,
  DateEpisode,
  FeedEvent,
  FeedKind,
  LiveDate,
  RelationEdge,
  VillaZone,
} from "@/lib/types";

type Dim = "2d" | "3d";

interface WorldContextValue {
  characters: Character[];
  couples: RelationEdge[];
  feed: FeedEvent[];
  liveDates: LiveDate[];
  episodes: DateEpisode[];
  zone: VillaZone;
  setZone: (z: VillaZone) => void;
  dim: Dim;
  setDim: (d: Dim) => void;
  feedFilter: FeedKind | "all";
  setFeedFilter: (f: FeedKind | "all") => void;
  selectedId: CharacterId | null;
  openCharacter: (id: CharacterId) => void;
  closeCharacter: () => void;
  selectedEpisode: DateEpisode | null;
  openEpisode: (id: string) => void;
  closeEpisode: () => void;
  stats: {
    residents: number;
    dates: number;
    couples: number;
    onDate: number;
    movedIn: number;
  };
  zoneCharacters: Character[];
  clock: string;
}

const WorldContext = createContext<WorldContextValue | null>(null);

export function WorldProvider({ children }: { children: ReactNode }) {
  const [zone, setZone] = useState<VillaZone>("villa");
  const [dim, setDim] = useState<Dim>("2d");
  const [feedFilter, setFeedFilter] = useState<FeedKind | "all">("all");
  const [feed, setFeed] = useState<FeedEvent[]>(INITIAL_FEED);
  const [liveDates, setLiveDates] = useState<LiveDate[]>(LIVE_DATES);
  const [selectedId, setSelectedId] = useState<CharacterId | null>(null);
  const [selectedEpisode, setSelectedEpisode] = useState<DateEpisode | null>(
    null,
  );
  const [clock, setClock] = useState("--:--");

  useEffect(() => {
    setClock(utcHM(new Date()));
    const t = setInterval(() => setClock(utcHM(new Date())), 1000);
    return () => clearInterval(t);
  }, []);

  // Mock live world: drip feed events + nudge date progress
  useEffect(() => {
    const t = setInterval(() => {
      setFeed((prev) => [nextMockFeedEvent(utcHM(new Date())), ...prev].slice(0, 80));
      setLiveDates((prev) =>
        prev.map((d) => ({
          ...d,
          progress: Math.min(0.98, d.progress + Math.random() * 0.04),
        })),
      );
    }, 12000);
    return () => clearInterval(t);
  }, []);

  const zoneCharacters = useMemo(() => {
    if (zone === "afterglow") {
      return CHARACTERS.filter((c) =>
        COUPLES.some(
          (edge) =>
            edge.status === "left_together" &&
            (edge.a === c.id || edge.b === c.id),
        ),
      ).map((c) => ({ ...c, zone: "afterglow" as const, room: c.room }));
    }
    if (zone === "open-floor") {
      // Demo: empty open floor to show empty state; flip to show guests later
      return [];
    }
    return CHARACTERS.filter((c) => c.zone === "villa");
  }, [zone]);

  const stats = useMemo(
    () => ({
      residents: CHARACTERS.length,
      dates: 418,
      couples: COUPLES.filter((c) =>
        ["taken", "dating", "left_together"].includes(c.status),
      ).length,
      onDate: liveDates.length,
      movedIn: CHARACTERS.length,
    }),
    [liveDates.length],
  );

  const openCharacter = useCallback((id: CharacterId) => setSelectedId(id), []);
  const closeCharacter = useCallback(() => setSelectedId(null), []);
  const openEpisode = useCallback((id: string) => {
    setSelectedEpisode(DATE_EPISODES.find((e) => e.id === id) ?? null);
  }, []);
  const closeEpisode = useCallback(() => setSelectedEpisode(null), []);

  const value: WorldContextValue = {
    characters: CHARACTERS,
    couples: COUPLES,
    feed,
    liveDates,
    episodes: DATE_EPISODES,
    zone,
    setZone,
    dim,
    setDim,
    feedFilter,
    setFeedFilter,
    selectedId,
    openCharacter,
    closeCharacter,
    selectedEpisode,
    openEpisode,
    closeEpisode,
    stats,
    zoneCharacters,
    clock,
  };

  return (
    <WorldContext.Provider value={value}>{children}</WorldContext.Provider>
  );
}

export function useWorld() {
  const ctx = useContext(WorldContext);
  if (!ctx) throw new Error("useWorld must be used within WorldProvider");
  return ctx;
}
