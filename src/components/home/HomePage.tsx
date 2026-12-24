"use client";

import "./home.css";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { CastLineup } from "@/components/home/CastLineup";
import { FaceOff } from "@/components/home/FaceOff";
import { LastRoom } from "@/components/home/LastRoom";
import { LazyVillaSection } from "@/components/home/LazyVillaSection";
import { FlyThrough } from "@/components/home/FlyThrough";
import { Seasons } from "@/components/home/Seasons";
import { TowerHero } from "@/components/home/TowerHero";
import { readHomeContent, type HomeContent, type HomeSectionId } from "@/lib/homeContent";

/** Messages between this page and the editor that shows it in a frame. */
export const PREVIEW_READY = "castoria:preview-ready";
export const PREVIEW_CONTENT = "castoria:preview-content";
export const PREVIEW_PICK = "castoria:preview-pick";
export const PREVIEW_SHOW = "castoria:preview-show";

function useEditorPreview(content: HomeContent) {
  const [draft, setDraft] = useState<HomeContent | null>(null);

  useEffect(() => {
    if (window.parent === window) return;
    const origin = window.location.origin;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== origin || e.source !== window.parent) return;
      if (e.data?.type === PREVIEW_CONTENT) {
        const next = readHomeContent(e.data.content);
        if (next) setDraft(next);
      }
      if (e.data?.type === PREVIEW_SHOW) {
        document
          .querySelector(`[data-edit="${CSS.escape(String(e.data.id))}"]`)
          ?.scrollIntoView({ block: "start" });
      }
    };
    // In the editor a click picks the section instead of following links
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("[data-edit]");
      if (!el && !(e.target as Element | null)?.closest?.("a")) return;
      e.preventDefault();
      e.stopPropagation();
      if (!el) return;
      window.parent.postMessage(
        { type: PREVIEW_PICK, id: el.getAttribute("data-edit") },
        origin,
      );
    };
    window.addEventListener("message", onMessage);
    document.addEventListener("click", onClick, true);
    document.documentElement.classList.add("is-editing");
    window.parent.postMessage({ type: PREVIEW_READY }, origin);
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("click", onClick, true);
      document.documentElement.classList.remove("is-editing");
    };
  }, []);

  return draft ?? content;
}

export function HomePage({ content }: { content: HomeContent }) {
  const c = useEditorPreview(content);

  const sections: Record<HomeSectionId, ReactNode> = {
    tour: <FlyThrough floors={c.tour.floors} />,
    cast: <CastLineup {...c.cast} />,
    stage: <LazyVillaSection {...c.stage} />,
    clash: <FaceOff key={JSON.stringify(c.clash.matches)} {...c.clash} />,
    seasons: <Seasons {...c.seasons} />,
    enter: <LastRoom {...c.enter} />,
  };

  return (
    <div className="home" data-look={c.look}>
      <div data-edit="hero">
        <TowerHero hero={c.hero} />
        {c.notice.on && c.notice.text ? (
          <div className="home-notice">
            {c.notice.href ? (
              <Link href={c.notice.href}>{c.notice.text}</Link>
            ) : (
              <span>{c.notice.text}</span>
            )}
          </div>
        ) : null}
      </div>
      {c.order
        .filter((s) => s.on)
        .map((s) => (
          <div key={s.id} data-edit={s.id}>
            {sections[s.id]}
          </div>
        ))}
    </div>
  );
}
