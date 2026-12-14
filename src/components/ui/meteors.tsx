"use client";

import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface MeteorsProps {
  number?: number;
  minDelay?: number;
  maxDelay?: number;
  minDuration?: number;
  maxDuration?: number;
  angle?: number;
  className?: string;
}

export function Meteors({
  number = 16,
  minDelay = 0.2,
  maxDelay = 1.4,
  minDuration = 3,
  maxDuration = 9,
  angle = 215,
  className,
}: MeteorsProps) {
  const [meteorStyles, setMeteorStyles] = useState<
    Array<React.CSSProperties>
  >([]);

  useEffect(() => {
    const styles = Array.from({ length: number }, () => ({
      "--angle": `${-angle}deg`,
      top: "-5%",
      left: `${Math.floor(Math.random() * 100)}%`,
      animationDelay: `${Math.random() * (maxDelay - minDelay) + minDelay}s`,
      animationDuration: `${
        Math.floor(
          Math.random() * (maxDuration - minDuration) + minDuration,
        )
      }s`,
    })) as React.CSSProperties[];
    setMeteorStyles(styles);
  }, [number, minDelay, maxDelay, minDuration, maxDuration, angle]);

  return (
    <>
      {meteorStyles.map((style, idx) => (
        <span
          key={idx}
          style={style}
          className={cn(
            "animate-meteor pointer-events-none absolute h-0.5 w-0.5 rounded-full bg-[rgba(180,190,255,0.9)] shadow-[0_0_0_1px_rgba(255,255,255,0.08)] motion-reduce:hidden",
            className,
          )}
        >
          <span className="pointer-events-none absolute top-1/2 -z-10 h-px w-14 -translate-y-1/2 bg-gradient-to-r from-[rgba(160,170,255,0.85)] to-transparent" />
        </span>
      ))}
    </>
  );
}
