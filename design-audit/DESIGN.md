# CANDLE CRUSH — Presentation Redesign

## STEP 0 — Audit (screenshots: audit-1920 / 1440 / 390)

Confirmed user findings + extensions:

### Villa map
1. Room labels sit under residents; CANDLE DECK / PUMP… / THE… truncated or covered.
2. Residents overflow room borders (Pepe, Shib, Brett straddling Commons edge).
3. Every room is the same rounded rectangle + corner brackets — no place, no hierarchy.
4. Identical soft glass fills; props are faint geometric stubs, not readable furniture.
5. Clash speech bubble is a glass card floating in the room, not a map-native burst.
6. No reserved label zone; collision avoidance missing.
7. Low-contrast ticker text under avatars (fails ~4.5:1).
8. Soft glow rings around selected residents = sci-fi HUD, not show TV.

### Chrome / layout
9. Top bar overloaded: 5 nav + Enter the Villa + stats pill + House Rules / Breaking / Polls + Mock data + ?.
10. Enter the Villa redundant on the Villa page.
11. Two floating segmented controls (Our cast / Your agents) sit on the map.
12. Intro copy bottom-left clipped by floor tabs / glass stack.
13. Bottom status strip repeats header stats (moved in / clash / alliances).
14. 2D/3D, UTC clock, and zone switchers float independently — no tidy cluster.
15. At 390px: stacked chrome eats the map; feed doesn't become a proper bottom sheet; nav collapses poorly.

### Feed / type / look
16. ALL-CAPS mono eyebrows (ANGRY, SAYS, THINKS, DANCE RUG).
17. Pill chips everywhere; mood = emoji + pill, not candle glyphs.
18. Middle-dot meta strings; WORD — fragment labels.
19. Glassmorphism + blur + soft drop shadows + near-black #0a0807 + orange accent = generic dark crypto dashboard.
20. Geist / mono labels / fade-up animations everywhere = AI-default stack.
21. Radii nearly uniform (~8–14px) — no hierarchy.
22. Brand mark is a tiny flame next to lowercase nav text — fails brand-first test once nav is ignored.

Screens captured at 1920×1080, 1440×900, 390×844 (2D Villa).

---

## STEP 1 — Design plan

### Concept
Reality-TV broadcast UI, not a trading terminal. Vocabulary: villa floor plan, confessional booth takes, lower-third chyrons, REC / LIVE / timecode, name plates, die-cut stickers, candle mood glyphs (green/red body, wick = intensity). Pun: candle (chart + flame) × crush (dating show).

### Tokens
| Name | Hex | Use |
|------|-----|-----|
| Pool Night | `#0F2F3A` | Base |
| Lagoon | `#1F6F78` | Room floors / panels |
| Flamingo | `#FF5C8A` | Brand + primary action |
| Sun | `#FFC93C` | LIVE / host / highlights |
| Candle Up | `#3DDC84` | Mood only |
| Candle Down | `#FF4D4D` | Mood only |
| Chalk | `#F4F6F3` | Text on dark |

No gradients, glass, or blur. Flat color + hard offset shadows (2–4px solid).
Radii: 4 chips / 12 panels / full avatars only.
Type: Bowlby One (display, sparingly) + Hanken Grotesk (UI/body). Scale 12/14/16/20/28/40/64. Sentence case. Tabular nums. No mono labels.

### Layout — Option A (chosen)
```
DESKTOP
┌─ logo │ Villa Characters Alliances Coin Clash Polls  [scoreboard] [LIVE] [Mock] [···] ─┐
├──────────────────────── villa stage ──────────────────────┬── confessional ──────────┤
│  [view switcher]                          [2D|3D · UTC]   │  Takes · tabs            │
│                                                           │                          │
│              ILLUSTRATED FLOOR PLAN                       │  take / take / take      │
│              (boldness lives here)                        │                          │
│  [G 01 02 03]                                             │                          │
└───────────────────────────────────────────────────────────┴──────────────────────────┘

MOBILE 390
┌─ logo · nav overflow · Mock · ··· ─┐
│         villa (pan/pinch)          │
│  view · 2D/3D · floors             │
├─────── sheet handle ───────────────┤
│         confessional sheet         │
└────────────────────────────────────┘
```

### Option B (rejected)
Full-bleed map with feed as overlay drawer only. Rejected: confesssionals are co-equal content on a dating show; hiding them kills the “always on air” feel.

### Villa rules
- Unique room shapes + floor materials + 2–3 props, one light direction.
- Name plate on wall edge (reserved label zone).
- Residents = die-cut stickers (white outline, tilt, hard shadow, plate with ticker ≥4.5:1).
- Clamp + collision inside bounds.
- Clash: face-off + jagged burst on map; side card → lower-third chyron.
- One view switcher fixed; floor rail kept; intro not truncated; 2D/3D+UTC clustered.

### Motion
One “lights on” entrance. Else action-only (hover pickup, clash shake, new take slide). Respect `prefers-reduced-motion`.

### Critique (and revisions)
1. First draft almost used near-black panels + neon accent — classic crypto HUD. Changed base to Pool Night teal so the show feels night-pool reality TV, not a terminal.
2. Almost kept orange accent from current UI. Switched to Flamingo — dating-show pink, not “buy button orange.”
3. Rejected glass “mission control” overlays; hard shadows + flat fills instead.
4. Rejected mono ALL-CAPS for “broadcast authenticity” — real chyron type is bold sans in sentence case; only LIVE/REC stay caps.
5. Scoreboard replaces stats pill so numbers aren’t a crypto ticker strip.
6. Boldness concentrated on the floor plan only — chrome stays quiet so the villa reads as the hero.

---

## Build stages
1. Tokens + shell + top bar
2. Villa stage
3. Confessional feed
4. Other pages
5. QA + one accessory removed

---

## FINAL REPORT

### What changed
- **Tokens:** Pool Night / Lagoon / Flamingo / Sun / Candle Up+Down / Chalk. Hard offset shadows. Radii 4 / 12 / full avatars. CSS variables as single source of truth.
- **Type:** Bowlby One (display) + Hanken Grotesk (UI). Sentence case. Tabular numerals. No mono ALL-CAPS labels.
- **Top bar:** 5 primary destinations; House Rules / Building / Help / Enter in ··· menu; Breaking → LIVE indicator; scoreboard (Cast / Clashes / Alliances); always-on Mock data tag; Enter CTA only off the Villa page.
- **Villa stage:** Illustrated floor materials + unique room shapes + props; wall-edge name plates; die-cut sticker residents with collision layout; map clash burst; single view switcher; 2D/3D+UTC cluster; bottom stats strip deleted; intro no longer truncated under chrome.
- **Confessionals:** Takes with timecode + candle mood glyphs; says = quote, thinks = thought bubble; `[stage directions]` italic; lower-third clash chyron; simple tab row.
- **Other pages:** Characters / News / Community / Alliances / Coin Clash headers and cards restyled to the same system.

### What we cut (and why)
- Glassmorphism, blur, soft drop shadows, near-black crypto HUD wash
- Dual floating “Our cast / Your agents” pill clusters
- ALL-CAPS mono eyebrows, mood emoji+pills, middle-dot meta strings
- Redundant Enter on Villa; repeated bottom stats strip
- “Booth cam” accessory on the feed header (self-critique: one accessory off)

### AI-default patterns removed
- Geist + mono uppercase labels
- Uniform radius cards + glow rings
- Fade-up-on-everything motion
- Purple/orange terminal aesthetic
- Pill chip spam for every metadata atom

### Screens
- Before: `design-audit/before-1920.png`, `audit-1440.png`, `audit-390.png`
- After: `qa-1920.png`, `qa-1440.png`, `qa-390.png`, `stage1-shell-1920.png`, `stage2-villa-1920.png`, `stage4-characters.png`
- Plan: `design-audit/DESIGN.md`

### Known follow-ups (honest)
- Commons still tight when many residents share a room — collision helps but sticker footprint is large
- Clash burst can still compete with stickers in dense rooms
- 3D villa HUD chrome is lightly themed only (toggle behavior untouched by design)
