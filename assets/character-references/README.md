# Character references (authoritative)

Per-character folders hold clean crops used for Meshy generation and visual QA.

```
assets/character-references/
  {id}/
    front.png
    three-quarter.png
  doge/turnaround/   # 8 angles a000…a315
  _sheets/           # full production collage (art direction only)
```

## Rules

- These images guide **3D creation**. Do not load the collage or a full sheet as a villa texture, billboard, or UV atlas.
- Prefer individual folder crops over the collage when generating.
- **SPX:** use `spx/front.png` (businessman). Ignore coin-headed collage cells.
- **Andy:** use `andy/front.png` (green frog). Never a yellow dog.
- Do not overwrite these originals when experimenting.

High-res copies also ship under `public/character-references/` for the interim billboard fallback.
