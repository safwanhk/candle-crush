# Phase 0 — character audit

Read-only. No models generated. No villa code changed in this pass.
Date: 2026-12-11. Evidence is from the working tree at `C:\Users\CG\Desktop\DEV6`.

**Gate: stopped here. Nothing in Sections 8–11 has been started.**

---

## 1. What was done

Inventory of tools, image/model files, the live render path, renderer settings, movement/speech code, the stack, and which sheets exist. Sheets attached in chat were viewed. They were not copied (originals stay read-only; `assets/references/` was not created).

## 2. Capability list

| Capability | Status | Evidence |
|---|---|---|
| View images | Yes | The 12 attachments in this request were read. |
| Shell | Yes | PowerShell, Node v24. `node -e` + `sharp` read pixel sizes. |
| Meshy MCP | Installed, **not callable** | Namespace `user-meshy` status `needsAuth`. The only listed tool is `mcp_auth`. `get_balance`, `image_to_3d`, `multi_image_to_3d`, `download_model` are not available until that auth succeeds and stays available. |
| Blender / Blender MCP | **No** | Not in the tool namespaces. No `blender` binary was invoked. |
| glTF inspect | Not run | Zero `.glb` / `.gltf` files in the repo. |
| Image crop (sharp) | Available | Used earlier by `scripts/clean-characters.mjs`. Not used in this pass. |

### Who does each pipeline step

| Step | Who | Blocker |
|---|---|---|
| 1 Extract turnaround crops | This agent, Node + sharp | Existing crops are the wrong size and the wrong views (see §9). New crops need approval; this pass did not make them. |
| 2 Build contract | This agent, written into `notes.md` | Not started. Contracts in §6 of the brief still need a pass against the files on disk. |
| 3 Meshy candidates (≥3) | This agent, Meshy MCP | **Blocked.** MCP is `needsAuth`. A previous free-plan session could not download GLBs. Do not generate until auth works and the plan can download. |
| 4 Neutral A-pose + retopo | You or a 3D artist in Blender | **This agent cannot do it.** No Blender MCP. |
| 5 Face, clothes, separate props | You or a 3D artist in Blender | Same. Raw Meshy output fuses props into the body. |
| 6 Materials | Artist in Blender, or this agent only after a clean mesh exists | No mesh exists. |
| 7 Turntable vs sheet | This agent, after a GLB exists | No GLB. |
| 8 Export | This agent, after steps 4–6 | No mesh. |
| 9 Integration behind `NEXT_PUBLIC_CHARACTERS_V2` | This agent | Flag does not exist. Not started. |
| Shared skeleton, clips, morphs | You or a 3D artist in Blender | No rigging tool here. Meshy `rig_model` is also behind the same dead auth, and it would not be the shared skeleton in Section 9. |

---

## 3. Files

`Get-ChildItem` for `*.glb *.gltf *.png *.webp *.jpg` excluding `node_modules`, `.next`, `.git`.

- **GLB / glTF: 0 files.** `public/models/characters/` contains only `README.md`.
- Sheets on disk: `assets/character-references/<id>/sheet.png` for 11 ids. **Not** `assets/references/<id>/sheet.png` (that tree does not exist).
- SPX: no `sheet.png`. Older crops only: `public/character-references/spx-front.png` (1024×1104), `spx-three-quarter.png`, `spx-clean.png` (806×820).
- Also present: `public/character-references/<id>-clean.png`, `<id>-front.png`, `<id>-sheet/a000.png`…`a315.png`, `public/logos/<id>.png`, `design-audit/*` screenshots including rejected `doge-meshy-preview.png` and `pepe-meshy-preview.png`.

`npx @gltf-transform/cli inspect` was not run. There is no file to inspect.

Compression scripts: `package.json` has no `gltfpack`, `meshopt`, `draco`, or `ktx2` script. `draco3d` and `meshoptimizer` appear only as transitive dependencies of `three` in `package-lock.json`. They are not a project build step.

Image scripts that already rewrote public crops (do not run again without approval):

- `scripts/extract-character-sheets.mjs`
- `scripts/clean-characters.mjs`

Both use `sharp`. They overwrote `public/character-references/<id>-front.png` with the same bytes as `<id>-clean.png`.

---

## 4. How each character is rendered today

Live switch: `src/components/villa/villa3d/characters/CharacterAvatar.tsx`.

It HEAD-probes `/models/characters/<id>.glb` via `src/utils/characterAssets.ts`. If a file existed it would mount `MeshyCharacter` (`useGLTF` in `src/components/villa/villa3d/characters/MeshyCharacter.tsx`). **No file exists, so every character mounts `BeanAvatar`.**

`BeanAvatar` (`src/components/villa/villa3d/BeanAvatar.tsx` lines 25–70) is capsules and spheres: `CapsuleGeometry` torso/limbs, `SphereGeometry` head (0.4, 32, 24), snout, ears, eyes. Props (coin, bat, axe, bone, skateboard, mug) are the same primitive kit. This is the path the brief forbids as a finished character.

These billboard components still exist and are **not mounted** by `CharacterAvatar`:

- `CleanFigure.tsx` — camera-facing plane of `<id>-clean.png` (`Plane` + `useTexture`, `MeshBasicMaterial`)
- `SheetTurnaround.tsx` — 8-angle textured planes
- `ReferenceFigure.tsx` — front + three-quarter planes
- `DogeTurnaround.tsx` — same, Doge only

`FloatingIsland.tsx` uses a `PlaneGeometry` for a card, not a character. `House.tsx` uses `Billboard` for a label, not a character.

2D UI still uses flat sprites: `BeanSprite` in `src/components/characters/Avatar.tsx`, mounted by `src/app/characters/page.tsx` and `src/components/villa/Villa2D.tsx`.

`NEXT_PUBLIC_CHARACTERS_V2` is not referenced anywhere.

---

## 5. Renderer

`src/components/villa/Villa3D.tsx`

- Tone mapping: `ACESFilmicToneMapping`, exposure `1.08` (lines 688–689).
- Output color space: not set in `onCreated`. three `^0.187.0` defaults the renderer to sRGB.
- Environment map: none. Comment on line 741: no HDRI.
- Lights: hemisphere `0.62`, key directional `1.25` `#fff2e0`, fill directional `0.45`, ambient `0.28`, three point lights (warm, pink, blue).
- Shadows: `gl.shadowMap.enabled = false`. One `ContactShadows` under the lounge only: resolution `256`, `frames={1}`, opacity `0.36`.
- DPR: starts at `1.15`. `PerformanceMonitor` declines to `0.85` and inclines to `1` under 900px width, otherwise `1.35`.
- Anisotropy: not set on the live `BeanAvatar` path. `CleanFigure` sets 16, and that component is not mounted.
- Camera: orbit FOV `22`, walk/entering FOV `68` (line 104). Near `0.08`. Canvas prop `far={280}`; `CameraRig` then sets `far = 400`.

Walkthrough canvas (`FloorWalkExperience.tsx`) is a separate scene: ACES, exposure `1.15`, `dpr={[1, 1.5]}`.

---

## 6. Movement, reactions, speech

`src/components/villa/villa3d/CharacterMarkers.tsx`

- Agents wander by floor, ride the elevator, pair for talk / clash / date / fight.
- Lines come from small hardcoded pools (`FIGHT_LINES` and talk lines around lines 116–255), picked with `hashId(id)` so the pick is stable for a given pair. Not a personality profile, not appraisal, not mood.
- `Math.random` is **not** used in `CharacterMarkers.tsx`. It is used in `src/context/WorldContext.tsx`, `src/data/feed.ts`, and `src/context/TalkContext.tsx` (reply delay `550 + Math.random() * 700`).
- Bubbles are DOM overlays in screen space. Nothing keeps them off the elevator panel (`Villa3D.tsx` line 774, `z-[4]`) or off other faces.
- `BeanAvatar` swings limbs from `walkRef` / `motionRef`. There is no `AnimationMixer` clip library, no shared skeleton, no morph targets.
- `src/config/characters3d.ts` sets `hasClips: true` for all 12. That flag describes files that are not on disk.

---

## 7. Stack

`package.json`: Next.js `16.5.0`, React `19.3.1`, Tailwind `4.3.3`, `three` `^0.187.0`, `@react-three/fiber` `^9.8.2`, `@react-three/drei` `^10.7.9`. No animation library beyond three.js. No Blender, no gltf-transform CLI dependency.

---

## 8. Sheets

### On disk vs the path the brief names

| ID | `assets/references/<id>/sheet.png` | `assets/character-references/<id>/sheet.png` | Pixel size |
|---|---|---|---|
| doge, pepe, wojak | missing | present | doge 1024×512; pepe, wojak 1024×682 |
| shib, bonk, floki, mog, popcat, neiro, brett, andy | missing | present | 819×545 |
| spx | missing | **missing** | — |

Andy also has `assets/character-references/andy/sheet-alt-dog.png` (884,486 bytes). `andy/sheet.png` (819×545, 852,553 bytes) is the frog sheet copied earlier. The dog sticker is the alt file.

### What this message attached (viewed, not copied)

Twelve images. Eleven match the brief's cast. SPX was not attached.

| Attachment | What the image actually shows | Views |
|---|---|---|
| Doge turnaround | Golden Shiba, yellow hoodie, black pants, yellow/white sneakers, Shiba coin, black backpack with yellow paw | Top row has more than six angles (includes top and soles). Expressions, poses, and a bottom detail strip. |
| Pepe turnaround | Green frog, orange lips, black hoodie, black pants, white/black sneakers, green up-arrow | Labels: FRONT, 3/4 FRONT, SIDE, 3/4 BACK, BACK, 3/4 BACK. Six expression heads. Seven poses. Eye, mouth, hoodie, sneaker, arrow, back details. |
| Wojak expression sheet | Bald pale human, forehead lines, black hoodie, black pants, white sneakers, white mug | Six turnaround views, expression row, pose row, detail column. No view labels. |
| Popcat | Brown/white cat, mouth wide open, cream hoodie, black cargo pants, white/brown sneakers. Megaphone is in the pose row, not the turnaround. | Six turnaround, expression row, pose row, details. |
| Neiro | Orange Shiba, **black** hoodie with yellow **N**, black cargo pants, yellow/white sneakers. Hands in pockets. **No bone.** | Six turnaround, expressions, poses. |
| Andy sticker | **Yellow dog**, green hoodie with white "Andy", black pants, green/white sneakers | Six turnaround, expressions, poses, details. |
| Brett | Blue head, pink lips, round ears, **black** hoodie with white script "Brett", black cargo pants, blue/white high-tops. **No cap. No skateboard.** | Six turnaround (hands in pocket), expression row, pose row, details. |
| SHIB | Orange Shiba, red hoodie, black pants, red/white sneakers, red Shiba coin held in front | Six turnaround, expressions, poses, details. |
| Bonk | Golden-orange Shiba, orange hoodie, brown pants, tan sneakers, wooden bat | Six labeled turnaround views, expressions, poses, details (eye, mouth, hoodie, sneaker, bat, tail). |
| Viking dog (Floki) | Matches the brief's Floki contract: helmet, gold horns, fur cape, chest plate, axe, yellow/white sneakers | Six labeled views, 8 expressions, 8 poses, detail column. |
| Glossy purple cat (Mog) | Matches the brief's Mog contract: yellow cat, rainbow visor, purple hoodie, arms crossed | Six turnaround, 8 expressions, 8 poses, details. |
| Andy frog | **Yellow frog**, black hoodie with yellow "Andy", black cargo pants, yellow/white sneakers. **No yellow bucket hat, no green hoodie, no backpack, no binoculars.** | Six turnaround, expressions, poses, details. |

### Conflicts (sheet wins; not resolved)

1. **Brief §6.2 says doge, pepe, shib, bonk, wojak, popcat, neiro, andy, spx have no sheet.** This message attached sheets for every one of those except SPX, and the repo already has `sheet.png` for the same eleven under `assets/character-references/`, not under `assets/references/`.
2. **Andy — two sheets, and neither matches the text spec.** Text: green frog, yellow bucket hat, green hoodie, backpack, binoculars. Dog sheet: yellow dog, green hoodie. Frog sheet: yellow frog, black hoodie, no hat, no backpack, no binoculars. Do not pick one silently.
3. **Brett.** Text history said blue hoodie, cap, skateboard. The sheet is a black hoodie, no cap, no skateboard. Sheet wins for the body. A skateboard prop is an addition, not on the sheet, and is not approved. `BeanAvatar` already draws a skateboard for Brett; that is the unapproved primitive stand-in, not a finished prop.
4. **Neiro.** Text spec: cream hoodie, brown trousers, white bone. Sheet: black hoodie with a yellow N, black cargo pants, no bone. Sheet wins. Bone would be an addition.
5. **SPX.** No sheet in this message and no `sheet.png` on disk. Older `spx-front.png` / `spx-three-quarter.png` are not a turnaround sheet. Do not start SPX.

### Existing crops are not usable multi-view inputs

`public/character-references/<id>-clean.png` and `<id>-front.png` are the same tiny front cut (examples: doge 109×171, brett 108×215, mog 129×204). The `*-sheet/a000`–`a315` sets are not six distinct turnaround views at a shared scale. They must not be sent to Meshy.

---

## 9. Table

| Character | Current implementation | Evidence | Matches sheet? | Action |
|---|---|---|---|---|
| doge | `BeanAvatar` primitives | `CharacterAvatar.tsx` → `BeanAvatar.tsx`; 0 GLBs | No | Wait. Sheet exists. Do not model until Phase 1 is approved and Meshy + Blender are actually available. |
| pepe | same | same | No | same |
| shib | same | same | No | same |
| bonk | same | same | No | same |
| floki | same | same | No | Build last, after a finished Mog. |
| wojak | same | same | No | same as doge |
| mog | same | same | No | Benchmark only after you approve Phase 1 and the two blockers below are cleared. |
| popcat | same | same | No | same as doge |
| neiro | same | same | No | Sheet wins over the cream-hoodie text. Confirm the bone is dropped or added. |
| brett | same, plus a primitive skateboard | `BeanAvatar` kit | No | Body from the black-hoodie sheet. Skateboard stays unapproved. |
| andy | same | `andy/sheet.png` is the yellow frog; `sheet-alt-dog.png` is the yellow dog | No, and the two sheets disagree | You choose which sheet is canonical before any crop. |
| spx | same | no `sheet.png` | Cannot match | Stop until `assets/references/spx/sheet.png` exists. |

---

## 10. What is not done

- No crops into `assets/characters/<id>/refs/`.
- No `notes.md` contracts.
- No Meshy jobs, no GLBs, no turntable, no rig, no clips, no expressions, no behavior profiles, no feature flag, no villa integration.

## 11. What is needed before Phase 1 (Mog) can be real

1. Your approval to leave Phase 0.
2. A Meshy login that stays authenticated in this session, on a plan that can **download** GLBs, with enough credits for at least 3 Mog candidates.
3. A person in Blender (you or an artist) for the A-pose, retopo, separated props, and the shared skeleton. This agent cannot sculpt or retopologize.
4. A decision on Andy (dog sheet vs frog sheet vs the green-frog text) before that character is touched. Mog does not depend on it.
5. Confirm Brett's skateboard and Neiro's bone are additions, not part of the body.

Phase 1 will not start until you say so.
