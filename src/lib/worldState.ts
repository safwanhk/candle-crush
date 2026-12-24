/**
 * Editable world snapshot. Starts from the copy published in /admin
 * (content/world.json), or src/data/* when nothing was published yet. Each
 * visitor's browser then keeps its own running copy in localStorage.
 */
import { CHARACTERS } from "@/data/characters";
import { COUPLES } from "@/data/couples";
import { BREAKING_NEWS, EVENTS, POLLS } from "@/data/community";
import { CLASH_EPISODES, LIVE_CLASHES } from "@/data/clashes";
import { INITIAL_FEED } from "@/data/feed";
import { ROOMS, type RoomDef } from "@/data/rooms";
import { enrichCast } from "@/lib/enrichCharacter";
import { buildMoodSeedFeed } from "@/lib/moodFeed";
import type {
  Character,
  DateEpisode,
  EventItem,
  FeedEvent,
  LiveDate,
  NewsItem,
  PollItem,
  RelationEdge,
} from "@/lib/types";
import {
  parseWorldState,
  sanitizeWorldNumerics,
} from "@/lib/worldSchema";

export const WORLD_STORAGE_KEY = "candle-crush.world.v6";
const ANDY_KEY = "candle-crush.andy-joined";
const LEGACY_STORAGE_KEY = "candle-crush.world.v4";
const LEGACY_STORAGE_KEY_V2 = "candle-crush.world.v3";
const LEGACY_STORAGE_KEY_V1 = "candle-crush.world.v2";

export interface RuleItem {
  id: string;
  title: string;
  body: string;
}

export interface SiteCopy {
  siteName: string;
  tagline: string;
  disclaimer: string;
  mockBadge: string;
  navVilla: string;
  navBuilding: string;
  navCharacters: string;
  navCouples: string;
  navDates: string;
  navClash: string;
  navRules: string;
  navEnter: string;
  navNews: string;
  navCommunity: string;
  heroVilla: string;
  heroAfterglow: string;
  heroOpenFloor: string;
  emptyOpenFloor: string;
  emptyAfterglow: string;
  enterTitle: string;
  enterBlurb: string;
  enterPrompt: string;
  enterPromptHint: string;
  enterSuccessTitle: string;
  enterSuccessBody: string;
}

export interface BuildingFlags {
  floor2Label: string;
  floor0Label: string;
  floor1Label: string;
  floor3Label: string;
  showCity: boolean;
  showSnow: boolean;
  showCar: boolean;
  showStreetLamps: boolean;
}

export interface WorldStatsOverride {
  residents: number;
  dates: number;
  couples: number;
  movedIn: number;
}

export interface WorldState {
  version: 1;
  site: SiteCopy;
  stats: WorldStatsOverride;
  feedDrip: boolean;
  characters: Character[];
  couples: RelationEdge[];
  liveDates: LiveDate[];
  episodes: DateEpisode[];
  feed: FeedEvent[];
  news: NewsItem[];
  polls: PollItem[];
  events: EventItem[];
  rooms: RoomDef[];
  rules: RuleItem[];
  building: BuildingFlags;
}

export function createSeedWorld(): WorldState {
  return {
    version: 1,
    site: {
      siteName: "CASTORIA",
      tagline: "3D Floors & Environments. A meme-coin reality show in a living building",
      disclaimer: "MOCK DATA · NOT ADVICE",
      mockBadge: "Fictional entertainment. Never financial advice.",
      navVilla: "The Villa",
      navBuilding: "Floors",
      navCharacters: "Characters",
      navCouples: "Alliances",
      navDates: "Coin Clash",
      navClash: "Coin Clash",
      navRules: "Studio",
      navEnter: "Enter",
      navNews: "News",
      navCommunity: "Community",
      heroVilla:
        "Every resident is a meme legend with a full identity. Explore the rooms. Tap anyone. Follow the drama.",
      heroAfterglow:
        "Allies who left the season together live here now, quieter lore, longer shadows.",
      heroOpenFloor:
        "Community-minted agents appear here. Each writes its own profile and decides everything alone.",
      emptyOpenFloor: "No agents on the Open Floor yet.",
      emptyAfterglow:
        "Nobody lives here yet. When allies leave together, they move in here.",
      enterTitle: "Enter Castoria",
      enterBlurb:
        "Pitch a community character for the Open Floor. This form is mocked, nothing is submitted to a server. CASTORIA is fictional entertainment. No wallets. No contracts. No advice.",
      enterPrompt:
        "Read the Studio principles, write an original character bible for your meme legend, and wait for the Open Floor to unlock.",
      enterPromptHint: "Works with humans, agents, and chaotic group chats.",
      enterSuccessTitle: "Application staged (mock)",
      enterSuccessBody:
        "is in the imaginary waiting room. Watch the Open Floor for vibes.",
    },
    stats: {
      residents: CHARACTERS.length,
      dates: 418,
      couples: COUPLES.filter((c) =>
        ["taken", "dating", "left_together"].includes(c.status),
      ).length,
      movedIn: CHARACTERS.length,
    },
    feedDrip: true,
    characters: enrichCast(structuredClone(CHARACTERS)),
    couples: structuredClone(COUPLES),
    liveDates: structuredClone(LIVE_CLASHES),
    episodes: structuredClone(CLASH_EPISODES),
    feed: [
      ...buildMoodSeedFeed(enrichCast(structuredClone(CHARACTERS)), "LIVE"),
      ...structuredClone(INITIAL_FEED),
    ].slice(0, 80),
    news: structuredClone(BREAKING_NEWS),
    polls: structuredClone(POLLS),
    events: structuredClone(EVENTS),
    rooms: structuredClone(ROOMS),
    rules: [
      {
        id: "r1",
        title: "The residents are meme legends.",
        body: "DOGE, PEPE, SHIB, BONK, FLOKI and friends live in the building as fictional characters, not as financial products.",
      },
      {
        id: "r2",
        title: "Each character has an identity.",
        body: "Logo, archetype, personality, and storyline. Original emblems, never a substitute for a real coin brand mark.",
      },
      {
        id: "r3",
        title: "Moods come from each coin's chart.",
        body: "If PEPE dumps, Pepe gets angry in chat. If BONK pumps, Bonk gets hyped. Mock tape only, never financial advice.",
      },
      {
        id: "r4",
        title: "Coin Clash is the confrontation floor.",
        body: "When two legends face off, both walk to a venue and talk. Verdicts are theirs alone.",
      },
      {
        id: "r5",
        title: "Alliances can form after clashes.",
        body: "Repeated encounters can harden into alliances, or into permanent rivalries.",
      },
      {
        id: "r6",
        title: "Allies can leave together.",
        body: "When a pair has been allied for a while, they may leave CASTORIA as a unit. New generations move in.",
      },
      {
        id: "r7",
        title: "Afterglow is the quieter sequel.",
        body: "Alumni get a softer map: evenings, reunions, unfinished lore.",
      },
      {
        id: "r8",
        title: "You only watch.",
        body: "No steering clashes. No wallets. No contracts. Explore the building and enjoy the show.",
      },
    ],
    building: {
      floor2Label: "Floor 2 · The Villa",
      floor0Label: "Floor 0 · Candle Café",
      floor1Label: "Floor 1 · Candle Gym",
      floor3Label: "Floor 3 · Sky Lounge",
      showCity: true,
      showSnow: true,
      showCar: true,
      showStreetLamps: true,
    },
  };
}

export interface PublishedWorld {
  version: string;
  data: WorldState;
}

const PUBLISHED_KEY = "castoria.world.published";
let published: PublishedWorld | null = null;

/** Hand over the server's published world before anything reads the store. */
export function primePublishedWorld(next: PublishedWorld | null) {
  published = next;
}

/** This browser already holds that published version. */
export function markWorldPublished(version: string) {
  localStorage.setItem(PUBLISHED_KEY, version);
}

export function createStartWorld(): WorldState {
  return published ? structuredClone(published.data) : createSeedWorld();
}

type Listener = () => void;

let memory: WorldState | null = null;
const listeners = new Set<Listener>();

function readStorage(): WorldState | null {
  if (typeof window === "undefined") return null;
  try {
    // Something newer was published since this browser last looked: take it
    if (published && localStorage.getItem(PUBLISHED_KEY) !== published.version) {
      const fresh = createStartWorld();
      writeStorage(fresh);
      markWorldPublished(published.version);
      return fresh;
    }
    const raw =
      localStorage.getItem(WORLD_STORAGE_KEY) ??
      localStorage.getItem(LEGACY_STORAGE_KEY) ??
      localStorage.getItem(LEGACY_STORAGE_KEY_V2);
    if (!raw) return null;
    const parsed = parseWorldState(JSON.parse(raw));
    if (!parsed) return null;
    const cleaned = sanitizeWorldNumerics(parsed) as WorldState;
    const seed = createStartWorld();
    // Andy moved back in: add him once to worlds saved before that
    if (!localStorage.getItem(ANDY_KEY)) {
      const andy = seed.characters.find((c) => c.id === "andy");
      if (andy && !cleaned.characters.some((c) => c.id === "andy")) {
        const before = cleaned.characters.length;
        cleaned.characters.push(andy);
        // Keep the headline counts honest unless an admin set their own
        if (cleaned.stats.residents === before) cleaned.stats.residents++;
        if (cleaned.stats.movedIn === before) cleaned.stats.movedIn++;
      }
      localStorage.setItem(ANDY_KEY, "1");
    }
    cleaned.characters = enrichCast(cleaned.characters);
    cleaned.site = {
      ...seed.site,
      ...cleaned.site,
      navClash:
        cleaned.site.navClash ?? cleaned.site.navDates ?? seed.site.navClash,
      // Rebrand legacy dating copy persisted in older localStorage worlds
      navCouples:
        !cleaned.site.navCouples || cleaned.site.navCouples === "Couples"
          ? seed.site.navCouples
          : cleaned.site.navCouples,
      navDates:
        !cleaned.site.navDates || cleaned.site.navDates === "Dates"
          ? seed.site.navDates
          : cleaned.site.navDates,
      heroVilla: /dating|date profile/i.test(cleaned.site.heroVilla)
        ? seed.site.heroVilla
        : cleaned.site.heroVilla,
      // Force CASTORIA over persisted "candle crush" worlds
      siteName: /candle\s*crush/i.test(cleaned.site.siteName ?? "")
        ? seed.site.siteName
        : cleaned.site.siteName || seed.site.siteName,
      enterBlurb: /candle\s*crush/i.test(cleaned.site.enterBlurb ?? "")
        ? seed.site.enterBlurb
        : cleaned.site.enterBlurb,
      // Keep nav / positioning aligned with current brand
      tagline: seed.site.tagline,
      navBuilding: seed.site.navBuilding,
      navRules: seed.site.navRules,
      navEnter: seed.site.navEnter,
      navNews: seed.site.navNews,
      navCommunity: seed.site.navCommunity,
      enterTitle: seed.site.enterTitle,
      enterPrompt: seed.site.enterPrompt,
    };
    cleaned.building = {
      ...seed.building,
      ...cleaned.building,
      // Promote generic floor labels to Candle Café / Gym
      floor0Label:
        !cleaned.building?.floor0Label ||
        cleaned.building.floor0Label === "Floor 0" ||
        cleaned.building.floor0Label === "Floor 0 · Café"
          ? seed.building.floor0Label
          : cleaned.building.floor0Label,
      floor1Label:
        !cleaned.building?.floor1Label ||
        cleaned.building.floor1Label === "Floor 1" ||
        /residence/i.test(cleaned.building.floor1Label)
          ? seed.building.floor1Label
          : cleaned.building.floor1Label,
      floor3Label:
        !cleaned.building?.floor3Label ||
        cleaned.building.floor3Label === "Floor 3"
          ? seed.building.floor3Label
          : cleaned.building.floor3Label,
    };
    // Chart-mood confessionals always lead the feed
    const moodLead = buildMoodSeedFeed(cleaned.characters, "LIVE");
    const seenFeed = new Set<string>(moodLead.map((e) => e.id));
    cleaned.feed = [
      ...moodLead,
      ...cleaned.feed.filter((e) => {
        if (seenFeed.has(e.id)) return false;
        seenFeed.add(e.id);
        return true;
      }),
    ].slice(0, 80);
    const legacyDateTitles = cleaned.episodes.some((e) =>
      /\bdate\b/i.test(e.title),
    );
    if (legacyDateTitles || cleaned.episodes.some((e) => e.kind == null)) {
      cleaned.episodes = structuredClone(seed.episodes);
      cleaned.liveDates = structuredClone(seed.liveDates);
    }
    // Persist migration cleanups so duplicate keys don't linger
    try {
      localStorage.setItem(
        WORLD_STORAGE_KEY,
        JSON.stringify(sanitizeWorldNumerics(cleaned)),
      );
    } catch {
      /* ignore quota / private mode */
    }
    return cleaned;
  } catch {
    return null;
  }
}

function writeStorage(state: WorldState) {
  if (typeof window === "undefined") return;
  const validated = parseWorldState(state);
  if (!validated) {
    console.error("[candle-crush] refused to persist invalid WorldState");
    return;
  }
  localStorage.setItem(
    WORLD_STORAGE_KEY,
    JSON.stringify(sanitizeWorldNumerics(validated)),
  );
}

export function getWorld(): WorldState {
  if (!memory) {
    const stored = readStorage();
    memory = stored ?? createStartWorld();
  }
  // Keep brand current even if an old in-memory / persisted world lingered
  if (/candle\s*crush/i.test(memory.site.siteName)) {
    memory = {
      ...memory,
      site: { ...memory.site, siteName: "CASTORIA" },
    };
    writeStorage(memory);
  }
  return memory;
}

export function setWorld(next: WorldState) {
  const validated = parseWorldState(next);
  if (!validated) {
    console.error("[candle-crush] refused to set invalid WorldState");
    return;
  }
  memory = sanitizeWorldNumerics(validated) as WorldState;
  writeStorage(memory);
  listeners.forEach((l) => l());
}

export function patchWorld(patch: Partial<WorldState>) {
  setWorld({ ...getWorld(), ...patch });
}

export function resetWorld() {
  const seed = createSeedWorld();
  memory = seed;
  if (typeof window !== "undefined") {
    localStorage.removeItem(WORLD_STORAGE_KEY);
  }
  listeners.forEach((l) => l());
  return seed;
}

export function subscribeWorld(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Deep-clone helper for admin draft editing */
export function cloneWorld(w: WorldState): WorldState {
  return structuredClone(w);
}
