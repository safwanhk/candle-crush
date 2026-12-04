"use client";

import { usePathname } from "next/navigation";
import { CharacterModal } from "@/components/characters/CharacterModal";
import { DateModal } from "@/components/dates/DateModal";
import { TopNav } from "@/components/shell/TopNav";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isEnter = pathname?.startsWith("/enter");

  return (
    <div className="flex h-full min-h-screen flex-col">
      <TopNav compact={isEnter} />
      <main className="min-h-0 flex-1" style={{ height: "calc(100% - var(--top))" }}>
        {children}
      </main>
      <CharacterModal />
      <DateModal />
    </div>
  );
}
