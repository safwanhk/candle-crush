"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  applyCharacterLike,
  nextMockFeedEvent,
  nextMockReply,
} from "@/data/feed";
import { utcHM } from "@/lib/format";
import {
  createStartWorld,
  getWorld,
  patchWorld,
  primePublishedWorld,
  resetWorld,
  setWorld,
  subscribeWorld,
  type PublishedWorld,
  type WorldState,
} from "@/lib/worldState";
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
  world: WorldState;
  updateWorld: (next: WorldState) => void;
  patch: (partial: Partial<WorldState>) => void;
  resetToSeed: () => void;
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
  findCharacter: (id: string) => Character | undefined;
  roomLabel: (id: string) => string;
}

const WorldContext = createContext<WorldContextValue | null>(null);
const ClockContext = createContext("--:--");

let serverWorldSnapshot: { version: string; world: WorldState } | null = null;
function serverSnapshotFor(published: PublishedWorld | null) {
  const version = published?.version ?? "";
  if (serverWorldSnapshot?.version !== version) {
    primePublishedWorld(published);
    serverWorldSnapshot = { version, world: createStartWorld() };
  }
  return serverWorldSnapshot.world;
}

function subscribeClock(onStoreChange: () => void) {
  const t = setInterval(onStoreChange, 1000);
  return () => clearInterval(t);
}

function getClockSnapshot() {
  return utcHM(new Date());
}

export function WorldProvider({
  children,
  published = null,
}: {
  children: ReactNode;
  published?: PublishedWorld | null;
}) {
  const start = serverSnapshotFor(published);
  const world = useSyncExternalStore(subscribeWorld, getWorld, () => start);
  const clock = useSyncExternalStore(
    subscribeClock,
    getClockSnapshot,
    () => "--:--",
  );

  const [zone, setZone] = useState<VillaZone>("villa");
  // Default to 3D so bean cast is visible without hunting for the toggle
  const [dim, setDim] = useState<Dim>("3d");
  const [feedFilter, setFeedFilter] = useState<FeedKind | "all">("all");
  const [selectedId, setSelectedId] = useState<CharacterId | null>(null);
  const [selectedEpisode, setSelectedEpisode] = useState<DateEpisode | null>(
    null,
  );

  // Mock live drip, posts, character replies, and cross-likes
  useEffect(() => {
    if (!world.feedDrip) return;
    const t = setInterval(() => {
      const cur = getWorld();
      if (!cur.feedDrip) return;
      const now = utcHM(new Date());
      let nextFeed = [...cur.feed];
      const roll = Math.random();

      if (roll < 0.35) {
        // Character replies to a recent root post
        const roots = nextFeed.filter((e) => !e.replyTo).slice(0, 12);
        const parent = roots[Math.floor(Math.random() * roots.length)];
        if (parent) {
          const reply = nextMockReply(parent, now);
          if (reply) {
            nextFeed = nextFeed.map((e) =>
              e.id === parent.id
                ? { ...e, replies: (e.replies ?? 0) + 1 }
                : e,
            );
            // Insert reply right after its parent so threads stay grouped
            const idx = nextFeed.findIndex((e) => e.id === parent.id);
            if (idx >= 0) {
              nextFeed = [
                ...nextFeed.slice(0, idx + 1),
                reply,
                ...nextFeed.slice(idx + 1),
              ];
            } else {
              nextFeed = [reply, ...nextFeed];
            }
          }
        }
      } else if (roll < 0.55) {
        // Character likes another character's post
        const cast = cur.characters.map((c) => c.id);
        const targetIdx = Math.floor(Math.random() * Math.min(20, nextFeed.length));
        const target = nextFeed[targetIdx];
        const liker = cast.find(
          (id) =>
            target &&
            id !== target.from &&
            !(target.likedBy ?? []).includes(id),
        );
        if (target && liker) {
          nextFeed = nextFeed.map((e, i) =>
            i === targetIdx ? applyCharacterLike(e, liker) : e,
          );
        }
      } else {
        nextFeed = [nextMockFeedEvent(now), ...nextFeed];
      }

      nextFeed = nextFeed.slice(0, 100);
      const nextDates = cur.liveDates.map((d) => ({
        ...d,
        progress: Math.min(0.98, d.progress + Math.random() * 0.04),
      }));
      patchWorld({ feed: nextFeed, liveDates: nextDates });
    }, 9000);
    return () => clearInterval(t);
  }, [world.feedDrip]);

  const updateWorld = useCallback((next: WorldState) => {
    setWorld(next);
  }, []);

  const patch = useCallback((partial: Partial<WorldState>) => {
    patchWorld(partial);
  }, []);

  const resetToSeed = useCallback(() => {
    resetWorld();
  }, []);

  const zoneCharacters = useMemo(() => {
    const { characters, couples } = world;
    if (zone === "afterglow") {
      const alumniIds = new Set(
        couples
          .filter((edge) => edge.status === "left_together")
          .flatMap((edge) => [edge.a, edge.b]),
      );
      return characters
        .filter(
          (c) =>
            alumniIds.has(c.id) ||
            c.status === "taken" ||
            c.status === "left_together",
        )
        .map((c) => ({ ...c, zone: "afterglow" as const, room: c.room }));
    }
    if (zone === "open-floor") {
      return characters.filter((c) => c.zone === "open-floor");
    }
    return characters.filter((c) => c.zone === "villa" || !c.zone);
  }, [world, zone]);

  const stats = useMemo(
    () => ({
      residents: world.stats.residents,
      dates: world.stats.dates,
      couples: world.stats.couples,
      onDate: world.liveDates.length,
      movedIn: world.stats.movedIn,
    }),
    [world.stats, world.liveDates.length],
  );

  const openCharacter = useCallback((id: CharacterId) => setSelectedId(id), []);
  const closeCharacter = useCallback(() => setSelectedId(null), []);
  const openEpisode = useCallback(
    (id: string) => {
      setSelectedEpisode(world.episodes.find((e) => e.id === id) ?? null);
    },
    [world.episodes],
  );
  const closeEpisode = useCallback(() => setSelectedEpisode(null), []);

  const findCharacter = useCallback(
    (id: string) => world.characters.find((c) => c.id === id),
    [world.characters],
  );
  const roomLabel = useCallback(
    (id: string) => world.rooms.find((r) => r.id === id)?.label ?? id,
    [world.rooms],
  );

  const value = useMemo<WorldContextValue>(
    () => ({
      world,
      updateWorld,
      patch,
      resetToSeed,
      characters: world.characters,
      couples: world.couples,
      feed: world.feed,
      liveDates: world.liveDates,
      episodes: world.episodes,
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
      findCharacter,
      roomLabel,
    }),
    [
      world,
      updateWorld,
      patch,
      resetToSeed,
      zone,
      dim,
      feedFilter,
      selectedId,
      openCharacter,
      closeCharacter,
      selectedEpisode,
      openEpisode,
      closeEpisode,
      stats,
      zoneCharacters,
      findCharacter,
      roomLabel,
    ],
  );

  return (
    <WorldContext.Provider value={value}>
      <ClockContext.Provider value={clock}>{children}</ClockContext.Provider>
    </WorldContext.Provider>
  );
}

export function useWorld() {
  const ctx = useContext(WorldContext);
  if (!ctx) throw new Error("useWorld must be used within WorldProvider");
  return ctx;
}

/** Isolated clock, does not re-render the 3D villa every second */
export function useClock() {
  return useContext(ClockContext);
}
