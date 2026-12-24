"use client";

import Link from "next/link";
import { useInView } from "framer-motion";
import { useRef } from "react";
import { Tower } from "@/components/home/TowerHero";
import type { HomeContent } from "@/lib/homeContent";

/** The tower is dark until you get here. */
export function LastRoom({ title, body, cta }: HomeContent["enter"]) {
  const ref = useRef<HTMLElement>(null);
  const arrived = useInView(ref, { amount: 0.55, once: true });
  return (
    <section ref={ref} id="enter" className="lastroom" aria-labelledby="lastroom-title">
      <div className="hero__stars" aria-hidden />
      <div className="lastroom__copy">
        <h2 id="lastroom-title">{title}</h2>
        <p>{body}</p>
        <Link href={cta.href} className="btn btn--solid">
          {cta.label}
        </Link>
      </div>
      <div className="lastroom__tower" aria-hidden>
        <Tower lit={arrived ? "intro" : "off"} />
      </div>
    </section>
  );
}
