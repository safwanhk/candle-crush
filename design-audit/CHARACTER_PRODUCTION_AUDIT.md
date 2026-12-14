# PHASE 01 — Full Project Audit
**Project:** Candle Crush / Premium 3D Meme Villa  
**Date:** 2026-12-11  
**Status:** Audit complete. GLB production blocked (see §12–13).

---

## 1. Frontend framework & architecture

| Item | Finding |
|------|---------|
| Framework | **Next.js 16.5.0** (App Router) |
| UI | React **19.3.1**, Tailwind **4.3.3** |
| Package name | `candle-crush` |
| App routes | `src/app/` — villa, characters, clash, community, couples, dates, building walkthrough, admin, news, etc. |
| State | `WorldContext`, `TalkContext`, `MusicContext` |
| Schema | Zod (`worldSchema.ts`) |

**Do not rebuild the villa shell.** Character work must stay inside the existing 3D cast path.

---

## 2. Three.js / React Three Fiber

| Library | Version |
|---------|---------|
| `three` | ^0.187.0 |
| `@react-three/fiber` | ^9.8.2 |
| `@react-three/drei` | ^10.7.9 |
| `leva` | present (debug) |
| `maath` | present |

Entry canvas: `src/components/villa/Villa3D.tsx`  
Building: `House` → floors / elevator / island  
Cast: `CharacterMarkers` → `CharacterAgent` → `CharacterAvatar`

---

## 3. Existing 3D scene structure

```
Villa3D (Canvas)
├── Lighting (hemisphere + 2× directional + ambient + 3× point)
├── ContactShadows (frames=1, resolution=256)
├── House / FloatingIsland / OpenFloors / ElevatorShaft
├── CameraRig (orbit | entering | walk)
├── DragControls + floor enter
└── CharacterMarkers (agents + avatars + date tables)
```

Floors (building indices): Café (0), Gym (1), Villa lounge (2), Sky (3).  
Agents wander, ride elevator, talk/clash/fight, notice player proximity.

---

## 4. Character components (current)

| Component | Role | Real 3D? |
|-----------|------|----------|
| `CharacterAvatar.tsx` | Switch: GLB → else DogeTurnaround / ReferenceFigure | Router only |
| `MeshyCharacter.tsx` | `useGLTF` + clip idle/walk + procedural breathe | **Ready** — no GLBs on disk |
| `ReferenceFigure.tsx` | Front / ¾ PNG **plane billboards** | **No** — flat images |
| `DogeTurnaround.tsx` | 8-angle PNG billboard | **No** — flat images |
| `BeanAvatar.tsx` | Procedural capsules/spheres + props | Primitive proxy — not sheet-locked |

**Runtime today:** every cast member is a **flat cutout** (Doge: 8-view turnaround; others: 2-view billboard). GLB probe finds nothing → never mounts `MeshyCharacter`.

---

## 5. Positions & floor assignments

Spawn from `characters.ts` room + `x`/`y` → `characterWorld()` → lounge nav snap.  
Sim seeds some agents onto gym / café / sky via hash (`CharacterMarkers` `NAV_GEN = 9`).

| ID | Room (data) | Notes |
|----|-------------|-------|
| doge | park-bench | Lounge |
| pepe | wick-cafe | |
| shib | commons | |
| bonk | pump-arcade | |
| floki | commons | |
| wojak | library | |
| mog | dance-rug | |
| popcat | commons | |
| neiro | wick-cafe | |
| brett | commons | |
| andy | commons | |
| spx | candle-deck | |

Placement is simulation-driven (wander), not art-directed static poses. Intentional static “set dressing” placement is **not** implemented yet.

---

## 6. Lighting & shadows

- ACESFilmic tone mapping, exposure **1.08**
- Exp2 fog `#0a0b10`
- **`gl.shadowMap.enabled = false`** — no realtime mesh shadows
- Soft `ContactShadows` under lounge only
- No HDRI / `Environment` (intentional FPS choice)
- `MeshyCharacter` currently **disables** `castShadow` / `receiveShadow` on meshes

---

## 7. Camera & navigation

- Orbit hero fit + enter-floor transition + first-person walk
- Elevator / escalator rides shared with NPC agents
- Floor click to enter; WASD / pointer look in walk mode
- Walk pose published via `walkPoseRef` for proximity + NPC separation

---

## 8. Animation systems

| Layer | Behavior |
|-------|----------|
| Agent sim | Modes: wander, seek, talk, clash, fight, social, toEscalator, ride |
| `MeshyCharacter` | Prefer GLB clips (`idle`/`walk`); else subtle breathe + walk sway |
| Billboards | Face camera; Doge swaps angle by relative yaw |
| `BeanAvatar` | Procedural limb swing / fight / talk (unused by current avatar switch) |

No shared `CharacterAnimator` module yet — logic lives inside `MeshyCharacter` + agent sim.

---

## 9. Collision & interaction

- Lounge: `loungeNav` pathing + `resolveMove` radius
- Soft NPC separation; keep-away from player (~2.45 m)
- Click hit sphere → `openCharacter`
- Proximity chat / notice bubbles via `TalkContext`
- Gym ring fights; clash pairs from live dates

---

## 10. Asset-loading architecture

| Piece | Status |
|-------|--------|
| `src/config/characters3d.ts` | Registry: url, scale, yOffset, yawOffset, hasClips |
| `src/utils/characterAssets.ts` | HEAD-probe once; mounts GLB only if file exists |
| Expected path | `/models/characters/{id}.glb` under `public/` |
| Suspense | Used in `MeshyCharacter` |
| Preload | `preloadCharacterGlb` helper exists; not wired from markers yet |

---

## 11. Image-to-3D pipeline

- **No local** Stable Fast 3D / TripoSR / in-repo generator
- **No** Meshy API key in `.env.local`
- Pipeline is **Meshy MCP only** (`user-meshy`)
- Prior design-audit previews (`doge-meshy-preview.png`) show **rejected** quality (wrong hoodie color, missing coin, T-pose) — do not treat as approved assets

---

## 12. Meshy MCP (blocker)

| Check | Result |
|-------|--------|
| Namespace | `user-meshy` configured |
| `mcp_auth` | Reports “Successfully authenticated” |
| Tool calls (`get_balance`, `get_account`, `list_tasks`) | **Fail:** “requires authentication” / no callable tools |
| Schema discovery | Stuck on `needsAuth` after auth |
| Prior README claim | Free plan ~4 credits; multi-image textured ≈15 credits (`meshy-6-lite`); **download refused** on free plan |

**Exact blocker:** Meshy MCP is not usable in this session (auth does not unlock tools). Even historically, credits + download plan were insufficient to ship GLBs.

**Required to unblock Stage 3+:**
1. User completes Meshy MCP OAuth so `get_balance` succeeds.
2. Paid / download-capable plan + enough credits (≥15/character on lite multi-image; budget ~180+ for 12).
3. Generate from locked crops (front + three-quarter), starting with Doge benchmark.
4. `download_model` → `public/models/characters/{id}.glb`.

---

## 13. Existing GLB / GLTF / FBX / textures

| Asset class | Count / location |
|-------------|------------------|
| `.glb` / `.gltf` / `.fbx` in repo | **0** |
| `public/models/characters/` | README only — **no models** |
| Character reference PNGs | Front + ¾ for all 12 in `public/` + `assets/` |
| Doge turnaround | 8 angles in `public/character-references/doge-sheet/` |
| Logos | `public/logos/{id}.png` (2D UI) |
| Collage sheet | User upload + `assets/character-references/_sheets/` |

### Placeholders vs real assets

| What | Classification |
|------|----------------|
| Reference / turnaround PNGs | **Design references only** (not scene geometry) |
| `ReferenceFigure` / `DogeTurnaround` | **Placeholder presentation** (flat) |
| `BeanAvatar` | **Procedural placeholder** (not sheet-locked) |
| Meshy GLBs | **None present** — integration code ready |
| Villa architecture / furniture | **Real working 3D** — preserve |

---

## 14. Identity lock (validated against existing crops)

| Character | Crop identity | Collage note | Verdict |
|-----------|---------------|--------------|---------|
| Doge | Golden Shiba, black/yellow hoodie, coin | Matches | LOCK |
| Pepe | Green frog, black hoodie, green arrow | Matches | LOCK |
| Shib | Orange Shiba, red hoodie, coin | Matches | LOCK |
| Bonk | Orange dog, bat | Matches | LOCK |
| Floki | Viking helmet, axe | Matches | LOCK |
| Wojak | Bald human, mug | Matches | LOCK |
| Mog | Yellow cat, rainbow shades | Matches | LOCK |
| Popcat | Open mouth, megaphone | Matches | LOCK |
| Neiro | Soft golden Shiba, cream hoodie | Matches | LOCK |
| Brett | Blue frog | Matches | LOCK |
| Andy | **Green frog** explorer, binoculars | Matches | LOCK — reject any yellow dog |
| SPX | **Businessman** + red arrow | Collage cell shows coin-head variant | **Crops win** — businessman LOCK |

---

## 15. What must not be touched

- Villa architecture, furniture, floor materials, room dims
- Elevator / walk / camera systems (behavior)
- Unrelated marketing / 2D pages (except shared character data if needed)
- Overwriting original reference images

---

## 16. Recommended execution after unblock

1. Organize refs ✅ (Stage 2)
2. Auth Meshy + verify `get_balance` / download entitlement
3. Generate **Doge** (`image_to_3d` or multi-image) from `doge/front.png` + three-quarter; reject if identity fails
4. Download GLB → probe → visual QA vs sheet
5. Roll remaining 11 to same bar (Andy = green frog; SPX = businessman)
6. Tune `CHARACTER_GLB` scale/yOffset; enable shadows carefully; wire preload
7. Art-directed spawn biases (optional) without breaking wander sim
8. Production build + honest status table

---

## Honest production status (pre-generation)

| Character | Correct Identity | Model Quality | Prop | Animation | Integrated |
|-----------|------------------|---------------|------|-----------|------------|
| Doge | Refs locked | NO GLB (billboard) | Sheet only | Billboard only | Partial UI |
| Pepe | Refs locked | NO GLB | Sheet only | Billboard only | Partial UI |
| Shib | Refs locked | NO GLB | Sheet only | Billboard only | Partial UI |
| Bonk | Refs locked | NO GLB | Sheet only | Billboard only | Partial UI |
| Floki | Refs locked | NO GLB | Sheet only | Billboard only | Partial UI |
| Wojak | Refs locked | NO GLB | Sheet only | Billboard only | Partial UI |
| Mog | Refs locked | NO GLB | Sheet only | Billboard only | Partial UI |
| Popcat | Refs locked | NO GLB | Sheet only | Billboard only | Partial UI |
| Neiro | Refs locked | NO GLB | Sheet only | Billboard only | Partial UI |
| Brett | Refs locked | NO GLB | Sheet only | Billboard only | Partial UI |
| Andy | Refs locked (green frog) | NO GLB | Sheet only | Billboard only | Partial UI |
| SPX | Refs locked (businessman) | NO GLB | Sheet only | Billboard only | Partial UI |

**Verdict:** Integration scaffolding is production-aware. **Zero approved 3D character assets exist.** Shipping premium GLBs requires a working Meshy connection with downloadable credits.
