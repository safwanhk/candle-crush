"use client";

import { useEffect, useRef } from "react";
import {
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { cn } from "@/lib/utils";

export interface NumberTickerProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  delay?: number;
}

function formatNumber(value: number, decimals: number): string {
  return Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function NumberTicker({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  className,
  delay = 0,
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const isInView = useInView(ref, { once: true, margin: "-20px" });
  const hasStartedRef = useRef(false);

  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, {
    damping: 42,
    stiffness: 160,
    mass: 0.9,
  });

  useEffect(() => {
    if (prefersReducedMotion) {
      if (ref.current) {
        ref.current.textContent = `${prefix}${formatNumber(value, decimals)}${suffix}`;
      }
      return;
    }

    if (!isInView) return;

    const timeoutId = window.setTimeout(() => {
      hasStartedRef.current = true;
      motionValue.set(value);
    }, Math.max(0, delay * 1000));

    return () => window.clearTimeout(timeoutId);
  }, [delay, decimals, isInView, motionValue, prefersReducedMotion, prefix, suffix, value]);

  useEffect(() => {
    if (prefersReducedMotion) return;

    const unsubscribe = springValue.on("change", (latest) => {
      if (!hasStartedRef.current || !ref.current) return;
      const clamped = Number.isFinite(latest) ? latest : value;
      ref.current.textContent = `${prefix}${formatNumber(clamped, decimals)}${suffix}`;
    });

    return () => unsubscribe();
  }, [decimals, prefersReducedMotion, prefix, springValue, suffix, value]);

  return (
    <span
      ref={ref}
      className={cn("inline-block tabular-nums tracking-tight", className)}
    >
      {`${prefix}${formatNumber(value, decimals)}${suffix}`}
    </span>
  );
}
