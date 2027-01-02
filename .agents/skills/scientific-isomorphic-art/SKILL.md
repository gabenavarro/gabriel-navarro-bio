---
name: scientific-isomorphic-art
description: >-
  Generates and validates authentic scientific hero visuals, career-arc plates,
  and paper-review blog covers from real RCSB PDB structures, paper figures, or
  quantitative benchmarks layered in the Isomorphic Mineral aesthetic (frosted
  alabaster, translucent sea-glass bio-teal, coral-rose focal accents, and
  graduated cyan square-pixel halftone matrices). Use when creating, updating,
  or regenerating scientific hero images, scrollytelling plates, or blog cover
  artwork.
---

# Scientific Isomorphic Art Workflow

Turn **real scientific geometry** (RCSB PDB crystallography, published paper
curves, embedded SVG metrics, or live project graphs) into crisp, text-free,
production WebP plates in the Isomorphic Mineral visual language.

## Quick Reference

- Palette & Nano Banana prompt templates: [prompt-templates.md](./references/prompt-templates.md)
- PDB base-plate renderer (headless PyMOL): [render_pdb.py](./scripts/render_pdb.py)
- 2D scientific plot / graph base renderer (pure `numpy` + `PIL`, 2x supersampled): [render_plot_base.py](./scripts/render_plot_base.py)
- Manifest-driven WebP encoder & corner-RGB validator: [encode_plates.py](./scripts/encode_plates.py)

## 6-Stage Pipeline

### 1. Scientific Grounding (No Generic Stock Shapes)

Choose primary evidence directly tied to the page or paper:

- **Structural biology / proteins / complexes**: Fetch the real public `.cif`
  from `https://files.rcsb.org/download/<PDB_ID>.cif` (e.g., `1N8Z`, `4IQR`,
  `7CPX`, `6W41`, `1GNG`, `3HFM`). Do not reuse the same PDB across different
  articles.
- **Paper reviews with published plots**: Download the arXiv PDF or embedded
  SVG/PNG figures and inspect the exact curves with `pdftoppm` or
  `rsvg-convert` before recreating the geometry:
  - `pdftoppm -png -r 144 -f <p1> -l <p2> paper.pdf out/page`
  - `rsvg-convert -w 1200 fig.svg -o fig.png`
- **Systems / benchmarks / internal tools**: Plot the real numbers from the
  article tables, source corpus (e.g., `src/lib/data/mnemos-corpus.ts`), or
  equations (e.g., FSRS-6 power-law decay, token half-life scaling).

### 2. Render Clean Text-Free Base Plates

Render on pure **Mineral Basalt (`#0d1214`)** (or **Mineral Alabaster
(`#f8f9f9`)** for light-mode frameless heroes) with **8-12% outer margins** and
**zero text, zero axis numbers, zero legends, and zero borders**:

- **3D PDB structures**:
  ```bash
  /home/gnava/conda/bin/pymol -cq .agents/skills/scientific-isomorphic-art/scripts/render_pdb.py -- \
    --pdb 1GNG --out /tmp/renders/base/0009-boltz.png \
    --width 1200 --height 900 --bg 0d1214 --chains A:alabaster,B:coral
  ```
- **2D plots, benchmarks, pileups & graphs**:
  Build a JSON spec and run:
  ```bash
  python3 .agents/skills/scientific-isomorphic-art/scripts/render_plot_base.py \
    --spec /tmp/renders/specs/my-plot.json \
    --out /tmp/renders/base/my-plot.png
  ```

> **Safe-Zone Rule for Blog Covers**: `BlogDetail.svelte` and `BlogCard.svelte`
> (grid mode) crop covers to `16:10` via `object-fit: cover`. When rendering
> `portrait` (`3:4`) or `square` (`1:1`) covers, set `"safe_zone_aspect": 1.6`
> so the primary plot geometry sits cleanly inside the central `16:10` band
> while ambient halftone / structure tails fill top and bottom margins.

### 3. Art-Layer via Nano Banana (`image-generator` Subagent)

Invoke `image-generator` in bounded parallel waves (4-6 per wave; never poll)
with:

1. The exact base PNG path from Stage 2 (strict geometric reference).
2. Style references matching [prompt-templates.md](./references/prompt-templates.md).
3. Target aspect ratio (`3:4`, `1:1`, `4:3`, or `16:10` / `3:2`).
4. Explicit prohibitions: **NO text, NO letters, NO numbers, NO axis tick labels,
   NO legends, NO watermarks, NO borders, NO frames**.

> **Path note**: `image-generator` saves outputs inside the **parent**
> conversation's artifact directory (`<appDataDir>/brain/<parent-id>/`) even if
> its reply text prints a subagent UUID directory.

Visually inspect every generated image with `read_file`. Refine a subagent **at
most once** via `send_message` if text leaks in, edges clip, background drifts
away from `#0d1214` / `#f8f9f9`, or curve/molecular topology changes.

For frameless dual-mode hero images, generate the pixel-aligned light/dark twin
in a follow-up `send_message` on the same `image-generator` subagent, holding
the silhouette and halftone placement identical and changing only the flat
background color (`#f8f9f9` <-> `#0c0f10`).

### 4. Deterministic WebP Encoding & Corner-RGB Validation

Write a JSON manifest and run:

```bash
python3 .agents/skills/scientific-isomorphic-art/scripts/encode_plates.py \
  --manifest /tmp/renders/manifest.json
```

The script center-crops only when aspect ratio delta exceeds `1e-4`, resizes
with `Image.Resampling.LANCZOS`, encodes WebP (`quality=88, method=6`), checks
corner RGB medians against each entry's `target_bg` hex (warning if max channel
delta exceeds `tol`, default `16`), and prints dimensions and exact byte counts.

### 5. Editorial & Dual-Mode UI Integration

- **Home frameless hero**: Render both light and dark `<img>` variants and toggle
  via pure CSS (`html[data-theme='dark']` + `prefers-color-scheme: dark`), with
  an axis-intersect edge feather mask and zero dark-mode brightness filter.
- **Blog covers & scrollytelling plates**: Store at `static/images/blogs/<slug>.webp`
  at exact `BLOG_COVER_DIMENSIONS[coverAspect]` (`portrait: 720x960`,
  `square: 768x768`, `landscape: 800x600`, `wide: 880x550`). Provide a concise,
  attribution-accurate `coverCaption` in YAML frontmatter (no em-dashes in
  captions) and render with `<PlateFrame zoomable={true} />`.
- Do **not** apply `filter: brightness(0.91)` to native `#0d1214` Isomorphic
  plates in dark mode; reserve brightness dimming for warm legacy photography.

### 6. Verification & Release Gate

1. Visually inspect contact sheets of both native aspect ratios and simulated
   `16:10` center-crops before committing.
2. Run:
   `npm run format && npm run check && npm run lint && npm test && npm run build`
   (`0 errors and 0 warnings`).
3. Confirm no unpublished project codenames appear in `src/`, `tests/`,
   `.env.example`, or `.agents/`.
4. Follow `issue -> branch -> commit -> pr -> CI green -> squash-merge`.
5. After deploy, verify HTTP `200`, `image/webp`, and exact byte sizes for every
   new/updated asset URL, then remove `/tmp/renders/`.
