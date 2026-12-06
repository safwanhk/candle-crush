/**
 * MOCK MARKET DATA — fictional entertainment only.
 * Numbers feed the personality engine as vibe garnish — never advice.
 */
import type { CharacterId, MarketSnap } from "@/lib/types";

export {
  moodFromMarket,
  feelingFromMarket,
  FEELING_META,
  MOOD_LABEL,
  pickMoodLine,
  readPersonality,
  type PersonalityReading,
  type BehaviorLabel,
  type ChartFeeling,
  type FeelingMeta,
} from "@/lib/personality";

export const MARKET_AS_OF = "2026-05-04T14:00:00.000Z";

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
    price: 0.0000084,
    change24h: -7.4,
    volume24h: 510_000_000,
    volatility: 0.68,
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
