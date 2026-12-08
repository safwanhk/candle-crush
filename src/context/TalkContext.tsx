"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useWorld } from "@/context/WorldContext";
import {
  greetingLine,
  noticeLine,
  replyToUser,
} from "@/lib/proximityTalk";
import type { CharacterId } from "@/lib/types";

export type TalkMessage = {
  id: string;
  from: "you" | "them";
  text: string;
  at: number;
};

interface TalkContextValue {
  nearbyId: CharacterId | null;
  setNearby: (id: CharacterId | null) => void;
  partnerId: CharacterId | null;
  messages: TalkMessage[];
  noticedText: string | null;
  openTalk: (id: CharacterId) => void;
  closeTalk: () => void;
  sendMessage: (text: string) => void;
}

const TalkContext = createContext<TalkContextValue | null>(null);

let msgSeq = 0;
function mid() {
  msgSeq += 1;
  return `tm-${Date.now()}-${msgSeq}`;
}

export function TalkProvider({ children }: { children: ReactNode }) {
  const { findCharacter } = useWorld();
  const [nearbyId, setNearbyState] = useState<CharacterId | null>(null);
  const [partnerId, setPartnerId] = useState<CharacterId | null>(null);
  const [messages, setMessages] = useState<TalkMessage[]>([]);
  const [noticedText, setNoticedText] = useState<string | null>(null);
  const lastNotice = useRef<CharacterId | null>(null);
  const replyTimer = useRef<number | null>(null);

  const setNearby = useCallback(
    (id: CharacterId | null) => {
      setNearbyState(id);
      if (!id) {
        setNoticedText(null);
        lastNotice.current = null;
        return;
      }
      if (lastNotice.current === id) return;
      lastNotice.current = id;
      const c = findCharacter(id);
      if (c) setNoticedText(noticeLine(c));
    },
    [findCharacter],
  );

  const openTalk = useCallback(
    (id: CharacterId) => {
      const c = findCharacter(id);
      if (!c) return;
      if (replyTimer.current) {
        window.clearTimeout(replyTimer.current);
        replyTimer.current = null;
      }
      setPartnerId(id);
      setNearbyState(id);
      setNoticedText(noticeLine(c));
      setMessages([
        {
          id: mid(),
          from: "them",
          text: greetingLine(c),
          at: Date.now(),
        },
      ]);
    },
    [findCharacter],
  );

  const closeTalk = useCallback(() => {
    if (replyTimer.current) {
      window.clearTimeout(replyTimer.current);
      replyTimer.current = null;
    }
    setPartnerId(null);
    setMessages([]);
  }, []);

  const sendMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || !partnerId) return;
      const c = findCharacter(partnerId);
      if (!c) return;

      setMessages((prev) => [
        ...prev,
        { id: mid(), from: "you", text: trimmed, at: Date.now() },
      ]);

      if (replyTimer.current) window.clearTimeout(replyTimer.current);
      replyTimer.current = window.setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            id: mid(),
            from: "them",
            text: replyToUser(c, trimmed),
            at: Date.now(),
          },
        ]);
        replyTimer.current = null;
      }, 550 + Math.random() * 700);
    },
    [findCharacter, partnerId],
  );

  const value = useMemo(
    () => ({
      nearbyId,
      setNearby,
      partnerId,
      messages,
      noticedText,
      openTalk,
      closeTalk,
      sendMessage,
    }),
    [
      nearbyId,
      setNearby,
      partnerId,
      messages,
      noticedText,
      openTalk,
      closeTalk,
      sendMessage,
    ],
  );

  return (
    <TalkContext.Provider value={value}>{children}</TalkContext.Provider>
  );
}

export function useTalk() {
  const ctx = useContext(TalkContext);
  if (!ctx) throw new Error("useTalk must be used within TalkProvider");
  return ctx;
}

export function useTalkOptional() {
  return useContext(TalkContext);
}
