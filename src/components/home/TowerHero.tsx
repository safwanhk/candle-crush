"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef } from "react";
import type { HomeContent } from "@/lib/homeContent";

/** The tower floats in front of its own name, and its lights come on. */
export function TowerHero({ hero }: { hero: HomeContent["hero"] }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress: p } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const towerScale = useTransform(p, [0, 1], [1, 1.45]);
  const towerY = useTransform(p, [0, 1], ["0%", "16%"]);
  const nameY = useTransform(p, [0, 1], ["0%", "-38%"]);
  // The logos float nearest the camera, so they leave the screen first
  const logoY = useTransform(p, [0, 1], ["0%", "-14%"]);
  const copyOpacity = useTransform(p, [0, 0.35], [1, 0]);

  // Layers drift apart as the pointer moves; CSS does the smoothing
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce || !window.matchMedia("(pointer: fine)").matches) return;
    const onMove = (e: PointerEvent) => {
      el.style.setProperty("--mx", (e.clientX / window.innerWidth - 0.5).toFixed(3));
      el.style.setProperty("--my", (e.clientY / window.innerHeight - 0.5).toFixed(3));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduce]);

  return (
    <section
      ref={ref}
      className="hero"
      aria-label={hero.title}
      style={{ ["--letters" as string]: Math.max(6, hero.title.length) }}
    >
      <div className="hero__stars" aria-hidden />
      <motion.div className="hero__name" style={reduce ? undefined : { y: nameY }}>
        <h1>{hero.title}</h1>
      </motion.div>

      <motion.div
        className="hero__tower"
        style={reduce ? undefined : { scale: towerScale, y: towerY }}
      >
        <Tower lit={hero.powerOn ? "intro" : "on"} preload />
      </motion.div>

      <motion.div className="hero__logos" style={reduce ? undefined : { y: logoY }}>
        <div className="hero__logo hero__logo--pump">
          <Image src="/home/pumpfun.webp" alt="pump.fun" width={337} height={351} sizes="140px" />
        </div>
        <div className="hero__logo hero__logo--fomo">
          <Image src="/home/fomo.webp" alt="fomo" width={384} height={384} sizes="140px" />
        </div>
      </motion.div>

      <motion.div className="hero__copy" style={reduce ? undefined : { opacity: copyOpacity }}>
        <p>{hero.line}</p>
        <div className="hero__actions">
          <Link href={hero.primary.href} className="btn btn--solid">
            {hero.primary.label}
          </Link>
          <Link href={hero.secondary.href} className="btn btn--ghost">
            {hero.secondary.label}
          </Link>
        </div>
      </motion.div>
    </section>
  );
}

/** Two renders from the same camera: lights off, and lights on over it. */
export function Tower({
  lit,
  preload = false,
}: {
  lit: "intro" | "on" | "off";
  preload?: boolean;
}) {
  const sizes = "(max-width: 760px) 150vw, 1300px";
  return (
    <div className="tower" data-lit={lit}>
      <Image
        src="/home/tower-off.webp"
        alt=""
        width={1840}
        height={1150}
        sizes={sizes}
        preload={preload}
      />
      <Image
        className="tower__on"
        src="/home/tower-on.webp"
        alt="The Castoria tower floating in the night sky, four floors lit from inside"
        width={1840}
        height={1150}
        sizes={sizes}
        preload={preload}
      />
    </div>
  );
}
