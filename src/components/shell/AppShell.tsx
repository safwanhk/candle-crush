"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { CharacterModal } from "@/components/characters/CharacterModal";
import { ClashModal } from "@/components/clash/ClashModal";
import { SiteFooter } from "@/components/shell/SiteFooter";
import { TopNav } from "@/components/shell/TopNav";
import { MusicProvider } from "@/context/MusicContext";
import { TalkProvider } from "@/context/TalkContext";
import { useWorld } from "@/context/WorldContext";

const TechCursor = dynamic(
  () => import("@/components/ui/tech-cursor").then((m) => m.TechCursor),
  { ssr: false },
);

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
  const { world } = useWorld();
  const isEnter = pathname?.startsWith("/enter");
  const isAdmin = pathname?.startsWith("/admin");
  const isWalk = pathname?.startsWith("/building/walk");
  const isHome = pathname === "/";
  const isImmersive = isWalk;

  if (isAdmin) {
    return <>{children}</>;
  }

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
      <TopNav compact={isEnter} overlay={isHome} />
      <main
        id="main-content"
        className={isHome ? "home-main min-h-0 flex-1" : "min-h-0 flex-1"}
        style={
          isImmersive
            ? { height: "calc(100% - var(--top))" }
            : { minHeight: "calc(100% - var(--top))" }
        }
      >
        {children}
      </main>
      {!isImmersive ? (
        <SiteFooter
          siteName={world.site.siteName}
          disclaimer={world.site.mockBadge}
        />
      ) : null}
      <TechCursor />
      <CharacterModal />
      <ClashModal />
    </div>
  );
}
