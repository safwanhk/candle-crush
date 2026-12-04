/**
 * MOCK MARKET DATA — fictional entertainment only.
 * Numbers never drive relationship outcomes. Mood is a visual garnish.
 * Not financial advice. CANDLE CRUSH is a dating sim parody.
 */
import type { CharacterId, MarketSnap, Mood } from "@/lib/types";

export const MOCK_MARKET: Record<CharacterId, MarketSnap> = {
  doge: {
    symbol: "DOGE",
    price: 0.142,
    change24h: 4.2,
    volume24h: 820_000_000,
    volatility: 0.42,
  },
  pepe: {
    symbol: "PEPE",
    price: 0.0000091,
    change24h: -2.8,
    volume24h: 410_000_000,
    volatility: 0.61,
  },
  shib: {
    symbol: "SHIB",
    price: 0.000018,
    change24h: 1.1,
    volume24h: 290_000_000,
    volatility: 0.38,
  },
  bonk: {
    symbol: "BONK",
    price: 0.000021,
    change24h: 9.4,
    volume24h: 510_000_000,
    volatility: 0.72,
  },
  floki: {
    symbol: "FLOKI",
    price: 0.00015,
    change24h: -5.6,
    volume24h: 180_000_000,
    volatility: 0.55,
  },
  wojak: {
    symbol: "WOJAK",
    price: 0.00044,
    change24h: -11.2,
    volume24h: 95_000_000,
    volatility: 0.8,
  },
  mog: {
    symbol: "MOG",
    price: 0.0000019,
    change24h: 6.7,
    volume24h: 140_000_000,
    volatility: 0.66,
  },
  popcat: {
    symbol: "POPCAT",
    price: 0.82,
    change24h: 2.3,
    volume24h: 220_000_000,
    volatility: 0.49,
  },
  neiro: {
    symbol: "NEIRO",
    price: 0.0014,
    change24h: 0.4,
    volume24h: 76_000_000,
    volatility: 0.33,
  },
  brett: {
    symbol: "BRETT",
    price: 0.091,
    change24h: 3.8,
    volume24h: 160_000_000,
    volatility: 0.47,
  },
  andy: {
    symbol: "ANDY",
    price: 0.032,
    change24h: -1.9,
    volume24h: 42_000_000,
    volatility: 0.51,
  },
  spx: {
    symbol: "SPX",
    price: 0.68,
    change24h: 12.1,
    volume24h: 310_000_000,
    volatility: 0.77,
  },
};

/** Mood is derived for UI flair only — never used for matchmaking. */
export function moodFromMarket(snap: MarketSnap): Mood {
  if (snap.change24h >= 8) return "euphoric";
  if (snap.change24h >= 2) return "pumped";
  if (snap.change24h <= -8) return "rekt";
  if (snap.change24h <= -3) return "copium";
  if (snap.volatility >= 0.65) return "volatile";
  return "chill";
}

export const MOOD_LABEL: Record<Mood, string> = {
  euphoric: "euphoric",
  pumped: "pumped",
  chill: "chill",
  volatile: "volatile",
  rekt: "rekt",
  copium: "copium",
};
