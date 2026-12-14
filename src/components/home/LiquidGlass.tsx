"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BorderBeam } from "@/components/ui/border-beam";

/** Soft morphing liquid blobs, Castoria / Solana atmosphere */
export function LiquidGlassField({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className,
      )}
      aria-hidden
    >
      <div className="liquid-blob liquid-blob--a" />
      <div className="liquid-blob liquid-blob--b" />
      <div className="liquid-blob liquid-blob--c" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,rgba(5,5,8,0.55)_75%,rgba(5,5,8,0.92)_100%)]" />
    </div>
  );
}

export function LiquidGlassPanel({
  children,
  className,
  beam = true,
}: {
  children: ReactNode;
  className?: string;
  beam?: boolean;
}) {
  return (
    <div className={cn("liquid-glass relative overflow-hidden", className)}>
      {beam ? (
        <BorderBeam
          size={100}
          duration={10}
          borderWidth={1.5}
          colorFrom="#3c3cfa"
          colorTo="#8b93ff"
        />
      ) : null}
      {children}
    </div>
  );
}
