# CANDLE CRUSH

Fictional entertainment: a dating-villa sim for meme legends (DOGE, PEPE, SHIB, BONK, FLOKI…).

Structural / interaction homage to live “AI lounge” products — **original branding, copy, characters, and artwork**. No third-party assets, APIs, or token UI.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS v4
- Framer-ready motion via CSS keyframes (+ `prefers-reduced-motion`)
- Lucide icons
- Three.js / React Three Fiber for lazy-loaded Villa 3D

## Scripts

```bash
npm run dev
npm run build
npm start
```

## Data

Mock modules live under `src/data/`. Market numbers in `market.ts` are clearly labeled **MOCK ONLY** and only influence on-screen **mood** — never relationship outcomes.

## Routes

| Path | Page |
|---|---|
| `/` | The Villa (2D/3D + Confessionals) |
| `/characters` | Character profiles |
| `/couples` | Couples |
| `/dates` | Date scenes / episodes |
| `/rules` | House Rules |
| `/enter` | Enter the Villa (mocked form) |
| `/news` | Breaking News |
| `/community` | Polls & Events |
