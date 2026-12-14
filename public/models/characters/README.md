# Castoria character GLBs

Drop `{id}.glb` here. The villa HEAD-probes these paths and mounts:

1. **Character3D** when `useCharacter3D: true` in `src/config/characters3d.ts` (or Wojak/Pepe legacy flags)
2. Else **MeshyCharacter** when the file exists
3. Else **BeanAvatar** vinyl procedural fallback

Expected files:

```
doge.glb  pepe.glb  shib.glb  bonk.glb  floki.glb  wojak.glb
mog.glb   popcat.glb  neiro.glb  brett.glb  andy.glb  spx.glb
```

## Free pipeline (default)

**Microsoft TRELLIS** via Hugging Face ZeroGPU (free with `HF_TOKEN`):

```bash
npm run generate:glb          # or: node scripts/generate-trellis.mjs
node scripts/bake-trellis-glb.mjs   # normals + upright + vinyl PBR
```

Then set `useCharacter3D: true` for that id. Reload with `?debug3d=1`.

Meshy matches Wojak closest but is **paid** — optional only: `MESHY_API_KEY` + `npm run generate:meshy`.

## Present (2026-12-14)

| ID | Runtime | Source |
|----|---------|--------|
| doge / pepe / wojak | Character3D | existing Meshy |
| shib…andy | Character3D | free TRELLIS + bake |
| spx | pending | free TRELLIS when quota allows |

## Feature flags

- `WOJAK_3D.ENABLED` — `src/config/wojak3d.ts`
- `PEPE_3D.ENABLED` — `src/config/pepe3d.ts`
- `CHARACTER_GLB[id].useCharacter3D` — `src/config/characters3d.ts`

Missing ids stay **vinyl toys** until a real GLB lands.
