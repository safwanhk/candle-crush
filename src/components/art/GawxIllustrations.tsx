"use client";

import { type SVGProps } from "react";

/**
 * Gawx Art-inspired illustration system for Castoria.
 * Bold ink linework, stacked expressive doodle characters, comic sparks,
 * and high-contrast pop fills locked to Castoria's cobalt / violet / emerald / gold palette.
 */

const INK = "#070712";

/* -------------------------------------------------------------------------- */
/*  1. HERO FLANKING DOODLE CLUSTERS                                          */
/* -------------------------------------------------------------------------- */

export function GawxHeroLeftCluster(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 220 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      {/* Ambient violet glow */}
      <circle cx="110" cy="135" r="76" fill="url(#gawxHeroGlowL)" />
      <defs>
        <radialGradient id="gawxHeroGlowL" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(110 135) rotate(90) scale(76)">
          <stop stopColor="#3c3cfa" stopOpacity="0.34" />
          <stop offset="1" stopColor="#3c3cfa" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Motion swirl behind character */}
      <path
        d="M36 92C22 64 44 36 74 44C92 49 95 69 80 76"
        stroke="#8b93ff"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray="6 7"
      />

      {/* Floating Crown */}
      <g transform="translate(86 24) rotate(-10)">
        <path
          d="M6 34L2 10L18 22L28 4L38 22L54 10L50 34H6Z"
          fill="#FFD166"
          stroke={INK}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <circle cx="28" cy="24" r="3.5" fill="#9945FF" stroke={INK} strokeWidth="2" />
      </g>

      {/* Expressive Green Bull Candle Character */}
      <g transform="translate(52 72)">
        {/* Wick + flame */}
        <path d="M56 16V4" stroke="#f5f6ff" strokeWidth="4" strokeLinecap="round" />
        <path
          d="M56 -4C64 4 64 14 56 18C48 14 48 4 56 -4Z"
          fill="#FFD166"
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Candle Body */}
        <rect
          x="22"
          y="18"
          width="68"
          height="98"
          rx="20"
          fill="#14F195"
          stroke={INK}
          strokeWidth="4"
        />
        {/* Rim highlight */}
        <path
          d="M34 32V98"
          stroke="#ffffff"
          strokeOpacity="0.45"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        {/* Shadow block */}
        <path
          d="M74 22C82 22 86 28 86 36V96C86 106 80 112 72 112H68V22H74Z"
          fill="#0bbd74"
          fillOpacity="0.45"
        />

        {/* Big Gawx Eyes */}
        <ellipse cx="44" cy="58" rx="13" ry="15" fill="#ffffff" stroke={INK} strokeWidth="3.5" />
        <ellipse cx="70" cy="56" rx="12" ry="14" fill="#ffffff" stroke={INK} strokeWidth="3.5" />
        <circle cx="48" cy="59" r="5.5" fill={INK} />
        <circle cx="73" cy="57" r="5" fill={INK} />
        <circle cx="50" cy="56" r="2" fill="#ffffff" />
        <circle cx="75" cy="54" r="2" fill="#ffffff" />

        {/* Cheeky grin */}
        <path
          d="M40 82C48 93 66 93 74 80"
          stroke={INK}
          strokeWidth="3.8"
          strokeLinecap="round"
          fill="#FF4D6D"
        />
        <path d="M46 84H68" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />

        {/* Left & Right Doodle Arms */}
        <path
          d="M22 66C4 62 -2 46 8 36"
          stroke="#f5f6ff"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle cx="8" cy="34" r="7" fill="#FFD166" stroke={INK} strokeWidth="3" />
        <path
          d="M90 70C108 74 114 90 104 100"
          stroke="#f5f6ff"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle cx="104" cy="100" r="7" fill="#FFD166" stroke={INK} strokeWidth="3" />

        {/* Chunky Sneaker Feet */}
        <path
          d="M38 116V132C38 138 22 138 22 130C22 124 32 122 38 122"
          fill="#3c3cfa"
          stroke={INK}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M72 116V132C72 138 90 138 90 130C90 124 80 122 72 122"
          fill="#3c3cfa"
          stroke={INK}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </g>

      {/* Speech Bubble "LIVE" */}
      <g transform="translate(18 176) rotate(-8)">
        <rect x="0" y="0" width="66" height="32" rx="12" fill="#3c3cfa" stroke={INK} strokeWidth="3" />
        <path d="M46 0L54 -10L56 2" fill="#3c3cfa" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <text
          x="33"
          y="21"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="12"
          fontWeight="800"
          letterSpacing="1.2"
          fontFamily="system-ui, sans-serif"
        >
          PUMP!
        </text>
      </g>

      {/* Comic Sparkles & Lightning */}
      <path
        d="M174 66L182 82L198 84L184 94L188 110L174 100L160 108L166 92L154 82L168 80L174 66Z"
        fill="#9945FF"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="34" cy="146" r="6" fill="#FF4D6D" stroke={INK} strokeWidth="2.5" />
      <circle cx="182" cy="172" r="5" fill="#14F195" stroke={INK} strokeWidth="2.5" />
    </svg>
  );
}

export function GawxHeroRightCluster(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 220 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <circle cx="110" cy="135" r="76" fill="url(#gawxHeroGlowR)" />
      <defs>
        <radialGradient id="gawxHeroGlowR" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(110 135) rotate(90) scale(76)">
          <stop stopColor="#9945FF" stopOpacity="0.34" />
          <stop offset="1" stopColor="#9945FF" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Lightning Bolt */}
      <path
        d="M158 26L138 62H156L144 96L182 54H162L174 26H158Z"
        fill="#FFD166"
        stroke={INK}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* Expressive Coin-Creature Mascot */}
      <g transform="translate(52 74)">
        {/* Outer Coin Body */}
        <circle cx="58" cy="64" r="48" fill="#9945FF" stroke={INK} strokeWidth="4" />
        <circle cx="58" cy="64" r="38" fill="#3c3cfa" stroke={INK} strokeWidth="3" />
        {/* Rim highlight */}
        <path
          d="M28 48C34 32 48 24 64 26"
          stroke="#ffffff"
          strokeOpacity="0.45"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Gawx Cool Shades */}
        <rect x="26" y="46" width="28" height="18" rx="6" fill={INK} stroke="#f5f6ff" strokeWidth="2.5" />
        <rect x="62" y="46" width="28" height="18" rx="6" fill={INK} stroke="#f5f6ff" strokeWidth="2.5" />
        <path d="M54 54H62" stroke="#f5f6ff" strokeWidth="3" />
        <path d="M32 52L40 58" stroke="#14F195" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M68 52L76 58" stroke="#14F195" strokeWidth="2.5" strokeLinecap="round" />

        {/* Smirk */}
        <path
          d="M44 80C54 88 70 86 76 76"
          stroke="#ffffff"
          strokeWidth="3.8"
          strokeLinecap="round"
        />

        {/* Doodle Antenna / Sprout */}
        <path d="M58 16C58 2 74 -4 80 6" stroke="#14F195" strokeWidth="4" strokeLinecap="round" />
        <circle cx="82" cy="8" r="7" fill="#14F195" stroke={INK} strokeWidth="3" />

        {/* Floating Peace Hand */}
        <path
          d="M14 78C-2 74 -4 56 8 48"
          stroke="#f5f6ff"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <circle cx="10" cy="46" r="7" fill="#FF4D6D" stroke={INK} strokeWidth="3" />
      </g>

      {/* Mini Doodle Speech Bubble */}
      <g transform="translate(122 184) rotate(7)">
        <rect x="0" y="0" width="76" height="32" rx="12" fill="#14F195" stroke={INK} strokeWidth="3" />
        <path d="M18 0L10 -10L28 0" fill="#14F195" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <text
          x="38"
          y="21"
          textAnchor="middle"
          fill={INK}
          fontSize="11.5"
          fontWeight="900"
          letterSpacing="0.8"
          fontFamily="system-ui, sans-serif"
        >
          DRAMA!
        </text>
      </g>

      {/* Comic 4-point star & dots */}
      <path
        d="M44 56C44 46 46 44 56 44C46 44 44 42 44 32C44 42 42 44 32 44C42 44 44 46 44 56Z"
        fill="#FFD166"
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="42" cy="196" r="6" fill="#8b93ff" stroke={INK} strokeWidth="2.5" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  2. NARRATIVE BEAT ILLUSTRATIONS (3 BESPOKE ARTWORKS)                      */
/* -------------------------------------------------------------------------- */

export function GawxBeatArt({
  variant,
  className = "h-28 w-full",
}: {
  variant: "tower" | "mood" | "clash";
  className?: string;
}) {
  if (variant === "tower") {
    return (
      <svg viewBox="0 0 280 120" fill="none" className={className} aria-hidden="true">
        {/* Background halftone-style rings */}
        <circle cx="140" cy="64" r="52" fill="#3c3cfa" fillOpacity="0.16" />
        <path d="M36 96H244" stroke="#8b93ff" strokeOpacity="0.3" strokeWidth="2" strokeDasharray="5 5" />

        {/* Quirky Gawx Castoria Tower */}
        <g transform="translate(96 14)">
          {/* Roof Crown */}
          <path
            d="M28 14L24 2L38 10L46 0L54 10L68 2L64 14H28Z"
            fill="#FFD166"
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Tower Body */}
          <rect x="14" y="14" width="64" height="80" rx="12" fill="#3c3cfa" stroke={INK} strokeWidth="3.5" />
          {/* Side Wing */}
          <rect x="74" y="38" width="22" height="56" rx="8" fill="#9945FF" stroke={INK} strokeWidth="3.5" />
          <rect x="-4" y="48" width="20" height="46" rx="8" fill="#14F195" stroke={INK} strokeWidth="3.5" />

          {/* Peeking Gawx Eyes in Top Window */}
          <rect x="24" y="24" width="44" height="22" rx="7" fill="#070712" stroke="#8b93ff" strokeWidth="2" />
          <circle cx="38" cy="35" r="6" fill="#ffffff" />
          <circle cx="54" cy="35" r="6" fill="#ffffff" />
          <circle cx="40" cy="35" r="2.8" fill={INK} />
          <circle cx="56" cy="35" r="2.8" fill={INK} />

          {/* Glowing Floor Windows */}
          <rect x="26" y="54" width="16" height="12" rx="3" fill="#FFD166" stroke={INK} strokeWidth="2" />
          <rect x="50" y="54" width="16" height="12" rx="3" fill="#14F195" stroke={INK} strokeWidth="2" />
          {/* Arched Lobby Door */}
          <path d="M36 94V76C36 71 40 68 46 68C52 68 56 71 56 76V94H36Z" fill="#FF4D6D" stroke={INK} strokeWidth="2.5" />
        </g>

        {/* Floating Doodle Stars */}
        <path d="M56 34L60 44L70 46L61 52L64 62L56 56L48 62L51 52L42 46L52 44L56 34Z" fill="#FFD166" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="226" cy="36" r="7" fill="#14F195" stroke={INK} strokeWidth="2.5" />
        <path d="M214 68C224 60 236 66 232 76" stroke="#8b93ff" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (variant === "mood") {
    return (
      <svg viewBox="0 0 280 120" fill="none" className={className} aria-hidden="true">
        <circle cx="140" cy="60" r="50" fill="#14F195" fillOpacity="0.12" />

        {/* Jagged Live Chart Line */}
        <path
          d="M24 88L64 72L96 82L134 36L172 64L214 26L252 42"
          stroke="#8b93ff"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="4 6"
        />

        {/* Green Bull Candle (Hyped) */}
        <g transform="translate(76 26)">
          <path d="M22 0V12" stroke="#14F195" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="4" y="12" width="36" height="58" rx="10" fill="#14F195" stroke={INK} strokeWidth="3.5" />
          <circle cx="16" cy="34" r="5.5" fill="#ffffff" stroke={INK} strokeWidth="2.2" />
          <circle cx="29" cy="34" r="5.5" fill="#ffffff" stroke={INK} strokeWidth="2.2" />
          <circle cx="17" cy="34" r="2.2" fill={INK} />
          <circle cx="30" cy="34" r="2.2" fill={INK} />
          <path d="M15 48C19 54 27 54 31 48" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        </g>

        {/* Red Bear Candle (Salty) */}
        <g transform="translate(154 36)">
          <path d="M22 0V10" stroke="#FF4D6D" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="4" y="10" width="36" height="52" rx="10" fill="#FF4D6D" stroke={INK} strokeWidth="3.5" />
          {/* Angry brows */}
          <path d="M11 24L20 28" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M33 24L24 28" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <circle cx="16" cy="33" r="4.5" fill="#ffffff" stroke={INK} strokeWidth="2" />
          <circle cx="28" cy="33" r="4.5" fill="#ffffff" stroke={INK} strokeWidth="2" />
          <circle cx="16" cy="33" r="2" fill={INK} />
          <circle cx="28" cy="33" r="2" fill={INK} />
          <path d="M15 48C19 43 25 43 29 48" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        </g>

        {/* Lightning Spark */}
        <path d="M138 18L128 38H139L132 54L150 32H139L146 18H138Z" fill="#FFD166" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
    );
  }

  // variant === "clash"
  return (
    <svg viewBox="0 0 280 120" fill="none" className={className} aria-hidden="true">
      <circle cx="140" cy="60" r="50" fill="#9945FF" fillOpacity="0.16" />

      {/* Comic Impact Burst in Center */}
      <path
        d="M140 16L150 40L174 30L160 54L184 64L158 72L168 96L144 82L134 104L126 80L102 90L116 66L94 56L120 48L110 24L134 38L140 16Z"
        fill="#FFD166"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Left Fighter Coin */}
      <g transform="translate(52 30) rotate(-10)">
        <circle cx="28" cy="28" r="24" fill="#3c3cfa" stroke={INK} strokeWidth="3.5" />
        <circle cx="21" cy="24" r="5" fill="#ffffff" stroke={INK} strokeWidth="2" />
        <circle cx="35" cy="24" r="5" fill="#ffffff" stroke={INK} strokeWidth="2" />
        <circle cx="23" cy="24" r="2.2" fill={INK} />
        <circle cx="37" cy="24" r="2.2" fill={INK} />
        <path d="M16 16L26 20" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M40 16L30 20" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M21 37H35" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* Right Fighter Coin */}
      <g transform="translate(174 32) rotate(10)">
        <circle cx="28" cy="28" r="24" fill="#14F195" stroke={INK} strokeWidth="3.5" />
        <circle cx="21" cy="24" r="5" fill="#ffffff" stroke={INK} strokeWidth="2" />
        <circle cx="35" cy="24" r="5" fill="#ffffff" stroke={INK} strokeWidth="2" />
        <circle cx="19" cy="24" r="2.2" fill={INK} />
        <circle cx="33" cy="24" r="2.2" fill={INK} />
        <path d="M16 16L26 20" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M40 16L30 20" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M20 38C24 33 32 33 36 38" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* VS Badge */}
      <text
        x="140"
        y="66"
        textAnchor="middle"
        fill={INK}
        fontSize="16"
        fontWeight="900"
        fontFamily="system-ui, sans-serif"
      >
        VS
      </text>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  3. FLOOR CARD MINI-ILLUSTRATIONS (4 BESPOKE FLOORS)                       */
/* -------------------------------------------------------------------------- */

export function GawxFloorArt({
  floorIndex,
  accent,
  className = "h-20 w-full",
}: {
  floorIndex: number;
  accent: string;
  className?: string;
}) {
  // LVL 0 — Candle Café (Expressive steaming coffee cup + cocktail)
  if (floorIndex === 0) {
    return (
      <svg viewBox="0 0 220 84" fill="none" className={className} aria-hidden="true">
        <circle cx="110" cy="44" r="34" fill={accent} fillOpacity="0.16" />
        {/* Steam swirls */}
        <path d="M96 22C92 14 102 10 98 4" stroke="#FFD166" strokeWidth="3" strokeLinecap="round" />
        <path d="M114 20C110 12 120 8 116 2" stroke="#14F195" strokeWidth="3" strokeLinecap="round" />
        {/* Coffee Cup Character */}
        <g transform="translate(80 26)">
          <path d="M50 12H58C64 12 66 26 56 30H48" stroke="#f5f6ff" strokeWidth="4" strokeLinecap="round" />
          <rect x="6" y="4" width="44" height="42" rx="11" fill="#FFD166" stroke={INK} strokeWidth="3.5" />
          <circle cx="20" cy="22" r="5" fill="#ffffff" stroke={INK} strokeWidth="2" />
          <circle cx="36" cy="22" r="5" fill="#ffffff" stroke={INK} strokeWidth="2" />
          <circle cx="21" cy="22" r="2.2" fill={INK} />
          <circle cx="37" cy="22" r="2.2" fill={INK} />
          <path d="M22 33C26 37 32 37 36 33" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        </g>
        {/* Neon sparkle */}
        <circle cx="54" cy="30" r="5" fill="#FF4D6D" stroke={INK} strokeWidth="2" />
        <circle cx="168" cy="54" r="6" fill="#3c3cfa" stroke={INK} strokeWidth="2" />
      </svg>
    );
  }

  // LVL 1 — Candle Gym (Boxing glove + winged dumbbell)
  if (floorIndex === 1) {
    return (
      <svg viewBox="0 0 220 84" fill="none" className={className} aria-hidden="true">
        <circle cx="110" cy="44" r="34" fill={accent} fillOpacity="0.16" />
        {/* Boxing Glove Character */}
        <g transform="translate(76 16) rotate(-8)">
          <rect x="14" y="42" width="32" height="14" rx="4" fill="#3c3cfa" stroke={INK} strokeWidth="3" />
          <path
            d="M12 22C12 10 22 4 36 4C48 4 56 12 56 24C56 36 48 44 34 44H16C10 44 6 38 6 32C6 26 10 22 12 22Z"
            fill="#FF4D6D"
            stroke={INK}
            strokeWidth="3.5"
          />
          <circle cx="26" cy="22" r="5" fill="#ffffff" stroke={INK} strokeWidth="2" />
          <circle cx="40" cy="22" r="5" fill="#ffffff" stroke={INK} strokeWidth="2" />
          <circle cx="28" cy="22" r="2.2" fill={INK} />
          <circle cx="42" cy="22" r="2.2" fill={INK} />
          <path d="M22 14L30 17" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M44 14L36 17" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        </g>
        {/* Impact Sparks */}
        <path d="M154 22L166 16M158 34L172 34M154 46L166 52" stroke="#FFD166" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="52" cy="54" r="5" fill="#14F195" stroke={INK} strokeWidth="2" />
      </svg>
    );
  }

  // LVL 2 — The Villa (Expressive Velvet Sofa + Drama Heart/Spark)
  if (floorIndex === 2) {
    return (
      <svg viewBox="0 0 220 84" fill="none" className={className} aria-hidden="true">
        <circle cx="110" cy="44" r="34" fill={accent} fillOpacity="0.18" />
        {/* Expressive Villa Lounge TV / Stage */}
        <g transform="translate(72 18)">
          <path d="M26 2L38 14L50 2" stroke="#8b93ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="6" y="14" width="64" height="44" rx="12" fill="#3c3cfa" stroke={INK} strokeWidth="3.5" />
          <rect x="14" y="22" width="48" height="28" rx="6" fill={INK} />
          {/* Two little eyes peeking inside */}
          <circle cx="30" cy="36" r="6" fill="#14F195" />
          <circle cx="46" cy="36" r="6" fill="#FFD166" />
          <circle cx="31" cy="36" r="2.5" fill={INK} />
          <circle cx="47" cy="36" r="2.5" fill={INK} />
        </g>
        {/* Floating Drama Star */}
        <path d="M164 20L168 28L176 30L169 35L171 43L164 38L157 43L159 35L152 30L160 28L164 20Z" fill="#FF4D6D" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="52" cy="28" r="5" fill="#FFD166" stroke={INK} strokeWidth="2" />
      </svg>
    );
  }

  // LVL 3 — Sky Lounge (Grinning Crescent Moon + Orbiting Coin Planet)
  return (
    <svg viewBox="0 0 220 84" fill="none" className={className} aria-hidden="true">
      <circle cx="110" cy="44" r="34" fill={accent} fillOpacity="0.16" />
      {/* Orbit Ring */}
      <ellipse cx="110" cy="44" rx="54" ry="16" stroke="#8b93ff" strokeWidth="2.5" strokeDasharray="5 5" transform="rotate(-12 110 44)" />
      {/* Grinning Moon Character */}
      <g transform="translate(82 14)">
        <circle cx="28" cy="28" r="24" fill="#9945FF" stroke={INK} strokeWidth="3.5" />
        <circle cx="20" cy="24" r="5" fill="#ffffff" stroke={INK} strokeWidth="2" />
        <circle cx="35" cy="24" r="5" fill="#ffffff" stroke={INK} strokeWidth="2" />
        <circle cx="21" cy="24" r="2.2" fill={INK} />
        <circle cx="36" cy="24" r="2.2" fill={INK} />
        <path d="M20 36C25 41 33 41 38 35" stroke="#FFD166" strokeWidth="3" strokeLinecap="round" />
      </g>
      <circle cx="162" cy="30" r="7" fill="#14F195" stroke={INK} strokeWidth="2.5" />
      <circle cx="56" cy="54" r="5" fill="#FFD166" stroke={INK} strokeWidth="2" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  4. COIN CLASH BANNER CENTERPIECE ILLUSTRATION                             */
/* -------------------------------------------------------------------------- */

export function GawxClashIllustration({ className = "w-full max-w-[340px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 340 240" fill="none" className={className} aria-hidden="true">
      {/* Glow backdrop */}
      <circle cx="170" cy="120" r="96" fill="url(#gawxClashGlow)" />
      <defs>
        <radialGradient id="gawxClashGlow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(170 120) rotate(90) scale(96)">
          <stop stopColor="#9945FF" stopOpacity="0.4" />
          <stop offset="0.6" stopColor="#14F195" stopOpacity="0.14" />
          <stop offset="1" stopColor="#070712" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Comic Speed Lines */}
      <path d="M24 56L58 72M18 124H54M30 186L64 166" stroke="#8b93ff" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.6" />
      <path d="M316 56L282 72M322 124H286M310 186L276 166" stroke="#14F195" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.6" />

      {/* Center Giant Lightning Bolt */}
      <path
        d="M178 24L142 114H174L154 214L208 102H174L194 24H178Z"
        fill="#FFD166"
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* Left Challenger — Violet Crowned Legend */}
      <g transform="translate(36 62) rotate(-8)">
        {/* Mini Crown */}
        <path d="M24 6L20 -8L34 0L42 -12L50 0L64 -8L60 6H24Z" fill="#FFD166" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="42" cy="48" r="38" fill="#9945FF" stroke={INK} strokeWidth="4" />
        <circle cx="42" cy="48" r="29" fill="#3c3cfa" stroke={INK} strokeWidth="2.5" />
        {/* Determined Eyes */}
        <circle cx="32" cy="44" r="8" fill="#ffffff" stroke={INK} strokeWidth="3" />
        <circle cx="52" cy="44" r="8" fill="#ffffff" stroke={INK} strokeWidth="3" />
        <circle cx="35" cy="44" r="3.5" fill={INK} />
        <circle cx="55" cy="44" r="3.5" fill={INK} />
        <path d="M22 32L38 38" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M62 32L46 38" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        {/* Battle Shout */}
        <rect x="30" y="58" width="24" height="12" rx="6" fill="#FF4D6D" stroke={INK} strokeWidth="3" />
      </g>

      {/* Right Challenger — Emerald Rebel Legend */}
      <g transform="translate(216 68) rotate(8)">
        {/* Spiky Hair / Flame */}
        <path d="M22 14L30 -6L42 8L54 -8L60 14" fill="#14F195" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="42" cy="48" r="38" fill="#14F195" stroke={INK} strokeWidth="4" />
        <circle cx="42" cy="48" r="29" fill="#0bbd74" stroke={INK} strokeWidth="2.5" />
        {/* Determined Eyes */}
        <circle cx="32" cy="44" r="8" fill="#ffffff" stroke={INK} strokeWidth="3" />
        <circle cx="52" cy="44" r="8" fill="#ffffff" stroke={INK} strokeWidth="3" />
        <circle cx="29" cy="44" r="3.5" fill={INK} />
        <circle cx="49" cy="44" r="3.5" fill={INK} />
        <path d="M22 32L38 38" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M62 32L46 38" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        {/* Grin */}
        <path d="M28 60C36 68 50 68 56 58" stroke={INK} strokeWidth="3.5" strokeLinecap="round" fill="#ffffff" />
      </g>

      {/* Floating Comic Badges */}
      <g transform="translate(116 178) rotate(-6)">
        <rect x="0" y="0" width="108" height="32" rx="12" fill="#FF4D6D" stroke={INK} strokeWidth="3.2" />
        <text
          x="54"
          y="21"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="12"
          fontWeight="900"
          letterSpacing="1.2"
          fontFamily="system-ui, sans-serif"
        >
          CLASH LIVE
        </text>
      </g>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  5. OPEN FLOOR / PITCH A LEGEND ILLUSTRATION                               */
/* -------------------------------------------------------------------------- */

export function GawxEnterIllustration({ className = "w-full max-w-[260px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 170" fill="none" className={className} aria-hidden="true">
      <circle cx="130" cy="88" r="68" fill="#3c3cfa" fillOpacity="0.16" />

      {/* Golden Key / Ticket to Castoria */}
      <g transform="translate(26 36) rotate(-14)">
        <rect x="0" y="0" width="84" height="44" rx="10" fill="#FFD166" stroke={INK} strokeWidth="3.5" />
        <circle cx="0" cy="22" r="7" fill={INK} />
        <circle cx="84" cy="22" r="7" fill={INK} />
        <text
          x="42"
          y="27"
          textAnchor="middle"
          fill={INK}
          fontSize="12"
          fontWeight="900"
          letterSpacing="1"
          fontFamily="system-ui, sans-serif"
        >
          VIP PASS
        </text>
      </g>

      {/* Mystery "Next Legend?" Gawx Character */}
      <g transform="translate(116 32)">
        <circle cx="48" cy="54" r="42" fill="#3c3cfa" stroke={INK} strokeWidth="4" />
        <circle cx="48" cy="54" r="32" fill="#14142b" stroke="#8b93ff" strokeWidth="2.5" strokeDasharray="5 4" />
        <text
          x="48"
          y="66"
          textAnchor="middle"
          fill="#14F195"
          fontSize="36"
          fontWeight="900"
          fontFamily="system-ui, sans-serif"
        >
          ?
        </text>
        {/* Little floating crown */}
        <path d="M32 6L28 -6L40 2L48 -8L56 2L68 -6L64 6H32Z" fill="#14F195" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      </g>

      {/* Comic Sparkles */}
      <path d="M222 44L226 54L236 56L228 62L230 72L222 66L214 72L216 62L208 56L218 54L222 44Z" fill="#FF4D6D" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="66" cy="128" r="7" fill="#9945FF" stroke={INK} strokeWidth="2.5" />
      <circle cx="216" cy="122" r="5" fill="#FFD166" stroke={INK} strokeWidth="2" />
    </svg>
  );
}
