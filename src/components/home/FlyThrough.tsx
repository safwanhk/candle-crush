"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { useCallback, useEffect, useRef, type CSSProperties } from "react";
import { CastFigureImage } from "@/components/home/CastFigureImage";
import { CROPPED_LEFT } from "@/components/home/castArt";
import { formatCoinPrice } from "@/components/ui/SparklinePill";
import { useWorld } from "@/context/WorldContext";
import { feelingFromMarket, MOCK_MARKET, pickMoodLine } from "@/data/market";
import { useLiveMarket } from "@/hooks/useLiveMarket";
import type { HomeContent } from "@/lib/homeContent";

/*
 * One camera shot through the whole building. Every room picture has an
 * opening, and the next room sits inside it at exactly that size. Zooming in
 * on the opening until it fills the screen lands you in the next room.
 * All positions are pixels in the 1600x900 room renders.
 */
const W = 1600;
const H = 900;

type Room = {
  level: number;
  image: string;
  glow: string;
  /** Middle of the picture on narrow screens, 0 to 1. */
  focus: number;
  /** 16:9 opening the next room sits in. */
  opening?: { x: number; y: number; w: number };
  /**
   * Feet position and height. The first one talks, and stands in front of the
   * second, whose picture is often cut off along its left side.
   */
  people: { id: string; x: number; y: number; h: number }[];
  front?: string;
};

/** The ring ropes nearest the camera, cut out so the fighters stand behind them. */
const ROPES = [
  { size: [12, 8], line: [[480, 462], [680, 444], [880, 426.5], [1080, 407.5], [1204, 397]] },
  { size: [13, 9], line: [[480, 580], [580, 564], [680, 546], [880, 516], [1080, 485], [1204, 466]] },
  { size: [14, 9], line: [[480, 695], [580, 670], [680, 648], [880, 606], [1080, 560], [1204, 534]] },
];
const point = (x: number, y: number) =>
  `${((x / W) * 100).toFixed(2)}% ${((y / H) * 100).toFixed(2)}%`;
const ROPE_CLIP = `polygon(${ROPES.flatMap(({ size, line }) => {
  const half = (x: number) => (size[0] + ((size[1] - size[0]) * (x - 480)) / 724) / 2;
  return [
    ...line.map(([x, y]) => point(x, y - half(x))),
    ...line.toReversed().map(([x, y]) => point(x, y + half(x))),
  ];
}).join(",")})`;

const ROOMS: Room[] = [
  {
    level: 3,
    image: "/home/rooms/sky.webp",
    glow: "#b79bff",
    focus: 0.755,
    opening: { x: 497, y: 36, w: 540 },
    people: [
      { id: "mog", x: 1165, y: 692, h: 282 },
      { id: "popcat", x: 1282, y: 672, h: 270 },
    ],
  },
  {
    level: 2,
    image: "/home/rooms/villa.webp",
    glow: "#ffb27a",
    focus: 0.5,
    opening: { x: 417.5, y: 272, w: 244 },
    people: [
      { id: "wojak", x: 800, y: 575, h: 232 },
      { id: "brett", x: 893, y: 562, h: 222 },
    ],
  },
  {
    level: 1,
    image: "/home/rooms/gym.webp",
    glow: "#ff8a5c",
    focus: 0.545,
    opening: { x: 660, y: 258, w: 256 },
    people: [
      { id: "pepe", x: 775, y: 626, h: 298 },
      { id: "doge", x: 985, y: 588, h: 268 },
    ],
    front: ROPE_CLIP,
  },
  {
    level: 0,
    image: "/home/rooms/cafe.webp",
    glow: "#ffc27a",
    focus: 0.665,
    people: [
      { id: "pistacio", x: 1010, y: 728, h: 272 },
      { id: "shib", x: 1128, y: 706, h: 252 },
    ],
  },
];
const LAST = ROOMS.length - 1;

/** Corners of the rooftop sign, as fractions of the villa picture inside it. */
const SIGN = [[0.012, 0.24], [0.988, 0.342], [0.985, 0.77], [0.012, 0.768]];
const FULL = [[0, 0], [1, 0], [1, 1], [0, 1]];

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};

/** Pause in each room, then fly to the next. */
function cameraAt(progress: number) {
  const x = clamp(progress) * LAST;
  const at = Math.min(LAST - 1, Math.floor(x));
  return at + ease((x - at - 0.17) / 0.66);
}

export function FlyThrough({ floors }: { floors: HomeContent["tour"]["floors"] }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  // A little weight, so wheel clicks don't jerk the camera
  const camera = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.35, restDelta: 0.0001 });

  const draw = useCallback(
    (progress: number) => {
      const el = ref.current;
      if (!el) return;
      const stops = el.querySelectorAll<HTMLElement>(".fly__stop");
      if (reduce) {
        stops.forEach((s) => (s.inert = false));
        return;
      }
      const at = cameraAt(progress);
      const from = Math.min(LAST - 1, Math.floor(at));
      const vw = el.clientWidth;
      const boxW = Math.max(vw, (window.innerHeight * W) / H);
      // Turn towards the next room early in the flight
      const turn = ease((at - from) * 1.7);
      const focus = ROOMS[from].focus + (ROOMS[from + 1].focus - ROOMS[from].focus) * turn;
      const spare = (boxW - vw) / 2;
      const pan = clamp((0.5 - focus) * boxW, -spare, spare);

      stops.forEach((stop, i) => {
        const d = at - i;
        const shown = d > -1 && d < 1;
        stop.style.visibility = shown ? "visible" : "hidden";
        stop.inert = Math.abs(d) > 0.2;
        if (!shown) return;

        const opening = (d < 0 ? ROOMS[i - 1] : ROOMS[i]).opening;
        const room = stop.querySelector<HTMLElement>(".fly__room")!;
        const people = stop.querySelector<HTMLElement>(".fly__people")!;
        let zoom = 1;
        if (opening) {
          const f = opening.w / W;
          zoom = f ** -d;
          // The one point that stays still while the opening grows to full size
          const origin = point(opening.x / (1 - f), opening.y / (1 - f));
          room.style.transformOrigin = origin;
          people.style.transformOrigin = origin;
        }
        room.style.transform = `translate3d(${pan.toFixed(1)}px,0,0) scale(${zoom.toFixed(4)})`;
        room.style.opacity = String(d < 0 ? clamp((1 + d) / 0.12) : clamp((0.99 - d) / 0.09));
        // People are closer than the walls, so they rush past sooner
        people.style.transform = `scale(${(d > 0 ? zoom ** 0.45 : 1).toFixed(4)})`;

        if (i === 1) {
          const open = ease((d + 1 - 0.45) / 0.5);
          room.style.clipPath =
            d >= 0
              ? "none"
              : `polygon(${SIGN.map((c, k) =>
                  c.map((v, a) => `${((v + (FULL[k][a] - v) * open) * 100).toFixed(2)}%`).join(" "),
                ).join(",")})`;
          room.dataset.screen = String(d < 0);
        }

        const text = stop.querySelector<HTMLElement>(".fly__text")!;
        text.style.opacity = String(clamp(1 - (Math.abs(d) - 0.03) / 0.2));
        text.style.transform = `scale(${(1 + d * 0.9).toFixed(4)})`;
        stop.dataset.here = String(Math.abs(d) < 0.12);
      });
      el.style.setProperty("--rush", Math.sin((at % 1) * Math.PI).toFixed(3));
    },
    [reduce],
  );

  useMotionValueEvent(camera, "change", draw);
  useEffect(() => {
    const redraw = () => draw(camera.get());
    redraw();
    window.addEventListener("resize", redraw);
    return () => window.removeEventListener("resize", redraw);
  }, [camera, draw]);

  const flyTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: top + ((el.offsetHeight - window.innerHeight) * i) / LAST,
      behavior: reduce ? "auto" : "smooth",
    });
  };

  return (
    <section ref={ref} id="lift" className="fly" aria-label="Fly through the building">
      <div className="fly__view">
        {ROOMS.map((room, i) => (
          <article
            key={room.level}
            className="fly__stop"
            data-here={i === 0}
            style={{ ["--glow" as string]: room.glow, zIndex: i === 0 ? 1 : 5 - i }}
          >
            <div className="fly__room">
              <Image src={room.image} alt="" fill sizes="(max-width: 760px) 180vh, 100vw" />
              <div className="fly__people">
                {room.people.map((p, k) => (
                  <Housemate key={p.id} {...p} talks={k === 0} />
                ))}
              </div>
              {room.front ? (
                <Image
                  src={room.image}
                  alt=""
                  fill
                  sizes="(max-width: 760px) 180vh, 100vw"
                  className="fly__front"
                  style={{ clipPath: room.front }}
                />
              ) : null}
            </div>
            <div className="fly__text">
              <p className="fly__where">{floors[i].name}</p>
              <h2>{floors[i].title}</h2>
              <p>{floors[i].body}</p>
              <div className="fly__go">
                {i < LAST ? (
                  <button type="button" className="btn btn--solid" onClick={() => flyTo(i + 1)}>
                    Fly to {floors[i + 1].name}
                    <ArrowRight size={18} aria-hidden />
                  </button>
                ) : null}
                <Link href={`/building/walk/${room.level}`} className="btn btn--ghost">
                  Walk around
                </Link>
              </div>
            </div>
          </article>
        ))}
        <div className="fly__rush" aria-hidden />
      </div>
    </section>
  );
}

function Housemate({
  id,
  x,
  y,
  h,
  talks,
}: Room["people"][number] & { talks: boolean }) {
  const { findCharacter, openCharacter } = useWorld();
  const { market } = useLiveMarket();
  const who = findCharacter(id);
  if (!who) return null;
  const snap = market[id] ?? MOCK_MARKET[id];

  return (
    <button
      type="button"
      className="fly__who"
      data-talks={talks}
      data-cropped={CROPPED_LEFT.has(id) || undefined}
      aria-label={`Open ${who.name}'s profile`}
      style={
        {
          left: `${(x / W) * 100}%`,
          bottom: `${(1 - y / H) * 100}%`,
          height: `${(h / H) * 100}%`,
          "--color": who.color,
        } as CSSProperties
      }
      onClick={() => openCharacter(id)}
    >
      <span className="fly__say">
        {talks && snap ? (
          <q>{pickMoodLine(id, who.name, feelingFromMarket(snap), snap.change24h)}</q>
        ) : null}
        <span className="fly__price">
          <b>{who.name}</b>
          {snap ? (
            <>
              {talks ? <span className="fly__cost">{formatCoinPrice(snap.price)}</span> : null}
              <span data-up={snap.change24h >= 0}>
                {snap.change24h >= 0 ? "+" : ""}
                {snap.change24h.toFixed(1)}%
              </span>
            </>
          ) : null}
        </span>
      </span>
      <CastFigureImage character={who} />
    </button>
  );
}
