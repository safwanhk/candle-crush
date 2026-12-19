import { NextResponse } from "next/server";
import { MOCK_MARKET } from "@/data/market";
import type { CharacterId, MarketSnap } from "@/lib/types";

const COINGECKO_URL =
  "https://api.coingecko.com/api/v3/simple/price?ids=dogecoin,pepe,shiba-inu,bonk,floki,wojak,mog-coin,popcat,neiro-3,based-brett,spx6900&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true";

const COINGECKO_TO_CHARACTER: Record<string, CharacterId> = {
  dogecoin: "doge",
  pepe: "pepe",
  "shiba-inu": "shib",
  bonk: "bonk",
  floki: "floki",
  wojak: "wojak",
  "mog-coin": "mog",
  popcat: "popcat",
  "neiro-3": "neiro",
  "based-brett": "brett",
  spx6900: "spx",
};

const FETCH_TIMEOUT_MS = 4_000;
const CACHE_TTL_MS = 60_000;
const FALLBACK_CACHE_TTL_MS = 20_000;
const CACHE_CONTROL_HEADER =
  "public, s-maxage=60, stale-while-revalidate=120";

export type MarketSource = "live" | "fallback";

export interface MarketApiResponse {
  market: Record<CharacterId, MarketSnap>;
  source: MarketSource;
  updatedAt: string;
}

interface CacheEntry {
  data: MarketApiResponse;
  expiresAt: number;
}

let memoryCache: CacheEntry | null = null;

function cloneMockMarket(): Record<CharacterId, MarketSnap> {
  const cloned: Record<CharacterId, MarketSnap> = {};
  for (const [id, snap] of Object.entries(MOCK_MARKET)) {
    cloned[id] = { ...snap };
  }
  return cloned;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isFinitePositive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export async function GET(): Promise<NextResponse<MarketApiResponse>> {
  const now = Date.now();
  if (memoryCache && now < memoryCache.expiresAt) {
    return NextResponse.json(memoryCache.data, {
      headers: { "Cache-Control": CACHE_CONTROL_HEADER },
    });
  }

  const market = cloneMockMarket();
  let updatedCount = 0;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(COINGECKO_URL, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
    });

    if (response.ok) {
      const payload: unknown = await response.json();

      if (isRecord(payload)) {
        for (const [geckoId, characterId] of Object.entries(
          COINGECKO_TO_CHARACTER,
        )) {
          const entry = payload[geckoId];
          const target = market[characterId];
          if (!target || !isRecord(entry)) continue;

          const usd = entry.usd;
          const rawChange = entry.usd_24h_change;
          if (!isFinitePositive(usd) || !isFiniteNumber(rawChange)) continue;

          const change24h = Math.round(rawChange * 100) / 100;
          const rawVol = entry.usd_24h_vol;
          const volume24h =
            isFiniteNumber(rawVol) && rawVol >= 0 ? rawVol : target.volume24h;
          const volatility = Math.min(
            0.95,
            Math.max(0.25, Math.abs(change24h) / 14),
          );

          market[characterId] = {
            ...target,
            price: usd,
            change24h,
            volume24h,
            volatility,
          };
          updatedCount += 1;
        }
      }
    }
  } catch {
    // Gracefully fall back to cloned MOCK_MARKET on timeout, network, or parse errors.
  } finally {
    clearTimeout(timeoutId);
  }

  const source: MarketSource = updatedCount >= 3 ? "live" : "fallback";
  const result: MarketApiResponse = {
    market,
    source,
    updatedAt: new Date().toISOString(),
  };

  memoryCache = {
    data: result,
    expiresAt:
      Date.now() + (source === "live" ? CACHE_TTL_MS : FALLBACK_CACHE_TTL_MS),
  };

  return NextResponse.json(result, {
    headers: { "Cache-Control": CACHE_CONTROL_HEADER },
  });
}
