"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { CharacterModal } from "@/components/characters/CharacterModal";
import { ClashModal } from "@/components/clash/ClashModal";
import { TopNav } from "@/components/shell/TopNav";
import { MusicProvider } from "@/context/MusicContext";
import { TalkProvider } from "@/context/TalkContext";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback>{children}</ShellFallback>}>
      <MusicProvider>
        <TalkProvider>
          <AppShellInner>{children}</AppShellInner>
        </TalkProvider>
      </MusicProvider>
    </Suspense>
  );
}

function ShellFallback({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-full min-h-screen flex-col bg-bg">
      <main className="min-h-0 flex-1">{children}</main>
    </div>
  );
}

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isEnter = pathname?.startsWith("/enter");
  const isAdmin = pathname?.startsWith("/admin");
  const isWalk = pathname?.startsWith("/building/walk");

  if (isAdmin) {
    return <>{children}</>;
  }

  // Immersive first-person floor walkthrough — full bleed, HUD owns chrome
  if (isWalk) {
    return (
      <>
        {children}
        <CharacterModal />
        <ClashModal />
      </>
    );
  }

  return (
    <div className="flex h-full min-h-screen flex-col">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <TopNav compact={isEnter} />
      <main
        id="main-content"
        className="min-h-0 flex-1"
        style={{ height: "calc(100% - var(--top))" }}
      >
        {children}
      </main>
      <CharacterModal />
      <ClashModal />
    </div>
  );
}
