"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { FLOORS, type FloorId } from "@/data/floors";

function floorActive(pathname: string | null, id: FloorId, href: string) {
  if (!pathname) return false;
  if (pathname === `/building/walk/${id}`) return true;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export function FloorRail({ compact = false }: { compact?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [zooming, setZooming] = useState<FloorId | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const onFloorClick = useCallback(
    (e: MouseEvent<HTMLAnchorElement>, id: FloorId, href: string) => {
      if (floorActive(pathname, id, href)) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      if (timer.current) window.clearTimeout(timer.current);
      setZooming(id);
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      timer.current = window.setTimeout(
        () => {
          router.push(`/building/walk/${id}`);
          setZooming(null);
        },
        reduced ? 60 : 380,
      );
    },
    [pathname, router],
  );

  return (
    <nav
      aria-label="Building floors"
      className={`flex gap-1.5 overflow-x-auto ${compact ? "pb-1" : "pb-2"}`}
    >
      {FLOORS.map((f) => {
        const on = floorActive(pathname, f.id, f.href);
        const zoomingHere = zooming === f.id;
        return (
          <Link
            key={f.id}
            href={`/building/walk/${f.id}`}
            onClick={(e) => onFloorClick(e, f.id, f.href)}
            className={`building-rail-chip shrink-0 rounded-[12px] border px-3 py-2 transition-[transform,border-color,background,box-shadow] duration-300 ${
              on
                ? "border-white/20 bg-panel2 text-text"
                : "border-line2 bg-panel/80 text-dim hover:border-faint hover:text-text"
            } ${zoomingHere ? "building-rail-chip--zoom scale-105" : ""}`}
            style={
              zoomingHere
                ? {
                    borderColor: `${f.accent}88`,
                    boxShadow: `0 0 0 1px ${f.accent}44, 0 12px 28px rgba(0,0,0,0.35)`,
                  }
                : on
                  ? { boxShadow: `inset 0 -2px 0 ${f.accent}` }
                  : undefined
            }
          >
            <div
              className="font-mono text-[10px] tracking-[0.14em] uppercase"
              style={{ color: on || zoomingHere ? f.accent : undefined }}
            >
              {f.index}
              {zoomingHere ? " · enter" : ""}
            </div>
            <div className="text-[12.5px] font-medium whitespace-nowrap">
              {f.name}
            </div>
          </Link>
        );
      })}
    </nav>
  );
}
