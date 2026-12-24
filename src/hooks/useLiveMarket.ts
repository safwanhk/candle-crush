"use client";

import { useEffect, useState } from "react";
import { MOCK_MARKET } from "@/data/market";
import type { CharacterId, MarketSnap } from "@/lib/types";

export type LiveMarketSource = "live" | "fallback";

export interface LiveMarketState {
  market: Record<CharacterId, MarketSnap>;
  source: LiveMarketSource;
  updatedAt: string | null;
}

const POLL_INTERVAL_MS = 60_000;
const CACHE_TTL_MS = 55_000;

interface SharedMarketCache {
  state: LiveMarketState;
  fetchedAt: number;
}

let sharedCache: SharedMarketCache | null = null;
let inFlightRequest: Promise<LiveMarketState | null> | null = null;
let activeController: AbortController | null = null;
const listeners = new Set<(next: LiveMarketState) => void>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isValidMarketSnap(value: unknown): value is MarketSnap {
  if (!isRecord(value)) return false;
  return (
    typeof value.symbol === "string" &&
    typeof value.price === "number" &&
    Number.isFinite(value.price) &&
    typeof value.change24h === "number" &&
    Number.isFinite(value.change24h) &&
    typeof value.volume24h === "number" &&
    Number.isFinite(value.volume24h) &&
    typeof value.volatility === "number" &&
    Number.isFinite(value.volatility)
  );
}

function parseMarketResponse(payload: unknown): LiveMarketState | null {
  if (!isRecord(payload) || !isRecord(payload.market)) return null;

  const merged: Record<CharacterId, MarketSnap> = { ...MOCK_MARKET };
  for (const [id, rawSnap] of Object.entries(payload.market)) {
    if (isValidMarketSnap(rawSnap)) {
      merged[id] = rawSnap;
    }
  }

  const source: LiveMarketSource =
    payload.source === "live" ? "live" : "fallback";
  const updatedAt =
    typeof payload.updatedAt === "string" ? payload.updatedAt : null;

  return { market: merged, source, updatedAt };
}

function notifyListeners(next: LiveMarketState): void {
  for (const listener of listeners) {
    listener(next);
  }
}

async function fetchSharedMarket(force = false): Promise<LiveMarketState | null> {
  const now = Date.now();
  if (!force && sharedCache && now - sharedCache.fetchedAt < CACHE_TTL_MS) {
    return sharedCache.state;
  }

  if (inFlightRequest) {
    return inFlightRequest;
  }

  const controller = new AbortController();
  activeController = controller;

  inFlightRequest = (async () => {
    try {
      const res = await fetch("/api/market", {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (!res.ok) return null;

      const json: unknown = await res.json();
      const parsed = parseMarketResponse(json);
      if (!parsed) return null;

      sharedCache = { state: parsed, fetchedAt: Date.now() };
      notifyListeners(parsed);
      return parsed;
    } catch {
      return null;
    } finally {
      if (activeController === controller) {
        activeController = null;
        inFlightRequest = null;
      }
    }
  })();

  return inFlightRequest;
}

const INITIAL_STATE: LiveMarketState = {
  market: MOCK_MARKET,
  source: "fallback",
  updatedAt: null,
};

export function useLiveMarket(): LiveMarketState {
  const [state, setState] = useState<LiveMarketState>(INITIAL_STATE);

  useEffect(() => {
    let active = true;

    const listener = (next: LiveMarketState) => {
      if (active) {
        setState(next);
      }
    };

    listeners.add(listener);

    if (sharedCache) {
      setState(sharedCache.state);
    }

    void fetchSharedMarket(false).then((next) => {
      if (active && next) {
        setState(next);
      }
    });

    const intervalId = window.setInterval(() => {
      void fetchSharedMarket(false);
    }, POLL_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      listeners.delete(listener);
      if (listeners.size === 0 && activeController) {
        activeController.abort();
        activeController = null;
        // The next visitor of this hook must start a request of its own
        inFlightRequest = null;
      }
    };
  }, []);

  return state;
}
