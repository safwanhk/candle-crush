# CASTORIA

**3D Floors & Environments** — a meme-coin reality show inside a living building. Fictional entertainment. Never financial advice.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS v4
- Three.js / React Three Fiber (Villa 3D + floor walkthroughs)
- Framer Motion (available for page / UI motion)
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
| `/building` | Tower lobby · cinematic entry · floor directory |
| `/` | Floor 01 · The Villa |
| `/building/confessional` | Floor 02 · Confessionals |
| `/clash` | Floor 03 · Coin Clash Arena |
| `/building/observatory` | Floor 04 · Personality tape |
| `/building/rooftop` | Rooftop · Reunion |
| `/building/walk/[floorId]` | First-person floor walkthrough |
| `/characters` | Character identities |
| `/couples` | Alliances |
| `/rules` | Studio · philosophy |
| `/enter` | Open Floor casting (mock) |
| `/admin` | Control room |

`/dates` redirects to `/clash`.
