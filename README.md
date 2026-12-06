# CANDLE CRUSH

Fictional entertainment: a **meme-coin reality show** inside a living building. Every meme coin is a character with a logo, archetype, personality, and storyline. Market tape maps to fictional vibes only — never advice.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS v4
- Three.js / React Three Fiber (Villa 3D)
- Zod-validated `WorldState` in localStorage
- Server-verified admin PIN (`ADMIN_PIN`)

## Scripts

```bash
npm run dev
npm run build
npm start
```

## Environment

```bash
ADMIN_PIN=your-secret-pin
ADMIN_SESSION_SECRET=long-random-string
```

## Routes

| Path | Experience |
|---|---|
| `/building` | Lobby / directory |
| `/` | Floor 01 · The Villa |
| `/building/confessional` | Floor 02 · Confessionals |
| `/clash` | Floor 03 · Coin Clash Arena |
| `/building/observatory` | Floor 04 · Personality tape |
| `/building/rooftop` | Rooftop · Reunion |
| `/characters` | Character identities |
| `/couples` | Alliances |
| `/admin` | Control room |

`/dates` redirects to `/clash`.
