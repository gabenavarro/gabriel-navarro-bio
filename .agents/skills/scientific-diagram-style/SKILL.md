---
name: scientific-diagram-style
description: >-
  Standardizes inline SVG figures, plots, flow diagrams, and interactive
  stepper widgets in the Isomorphic Mineral visual language (matching
  scientific-isomorphic-art across light Mineral Alabaster and dark Mineral
  Basalt themes via semantic --fig-* CSS tokens). Use when creating, auditing,
  or restyling any inline chart, plot, graph, or diagram across blogs or pages.
---

# Scientific Diagram Style (Isomorphic Mineral)

Every inline `<svg>`, plotted chart, architecture diagram, and framed raster
figure across the site shares one semantic CSS token family (`--fig-*`) defined
in `src/lib/styles/base.css` and styled in `src/lib/styles/figures.css`.

## Scripts

- Restyle, audit, and preview inline SVGs: [restyle_svg.py](./scripts/restyle_svg.py)
- Build crisp theme-aware SVG plots & diagrams: [build_svg_chart.py](./scripts/build_svg_chart.py)

## Canonical `--fig-*` Token Map

| Token | Role | Light (Alabaster) | Dark (Basalt) |
| --- | --- | --- | --- |
| `--fig-bg` | Outer canvas (dot-grid stage) | `#ffffff` | `#0d1214` |
| `--fig-surface` | Neutral box / panel fill | `#f3f6f6` | `#141b1e` |
| `--fig-surface-alt` | Secondary / header panel fill | `#e9efef` | `#1b2428` |
| `--fig-grid` | Hairline gridlines | `rgba(17,22,22,0.08)` | `rgba(237,241,241,0.08)` |
| `--fig-axis` | Axes, arrows, neutral connectors | `#7b8686` | `#5d6d71` |
| `--fig-ink` | Titles & primary labels | `#111616` | `#edf1f1` |
| `--fig-ink-secondary` | Sublabels & body copy | `#3b4445` | `#b7c1c2` |
| `--fig-ink-muted` | Tick labels & footnotes | `#566162` | `#849497` |
| `--fig-teal` / `-soft` / `-border` | Primary series / proposed method / win | `#0a6e6b` | `#29c5bd` |
| `--fig-coral` / `-soft` / `-border` | Contrasting series / baseline failure / spike | `#c82d63` | `#ef5b91` |
| `--fig-peach` / `-soft` / `-border` | Secondary warm series / caution / CI band | `#c2643d` | `#f5a485` |
| `--fig-chartreuse` / `-soft` / `-border` | Micro highlight / optimum / winning marker | `#7c8b12` | `#dce865` |
| `--fig-petrol` / `-soft` / `-border` | Info / compute / architectural module | `#0b6573` | `#48c5cf` |
| `--fig-slate` / `-soft` / `-border` | Neutral / muted baseline | `#526063` | `#9aa9ac` |

## Required SVG Hygiene & CommonMark Rules

1. Add `class="iso-svg"` and `role="img"` plus `<title id="...">` and `aria-labelledby="..."` on every inline `<svg>`.
2. Keep the opening `<svg ...>` tag on a **single line**.
3. **Zero blank lines** inside `<svg>...</svg>` (prevents CommonMark from splitting HTML blocks).
4. Use **Unicode literals** (`—`, `–`, `→`, `×`, `±`, `≈`, `≤`, `≥`, `Δ`, `α`, `β`, `ρ`, `σ`) instead of non-XML HTML named entities (`&mdash;`, `&rarr;`, etc.).
5. Prefix `<defs>` marker / gradient / clipPath IDs uniquely per figure (e.g., `b18-f1-arr`) to prevent cross-figure ID collisions on a page.
6. Use `Geist Sans, system-ui, sans-serif` for labels/titles and `Geist Mono, monospace` for numeric ticks, badges, and equations.
7. Never use raw Tailwind rainbow hexes (`#3b82f6`, `#22c55e`, `#dc2626`, `#a855f7`, `#eab308`, etc.) inside blog SVGs.

## Framed Raster Figures (Structural Captures / GIFs)

Wrap external/static photography or PyMOL renders in:

```html
<figure class="iso-figure">
  <img src="..." alt="..." loading="lazy" decoding="async" />
  <figcaption class="iso-figure-caption">
    <span>FIGURE 01 · SOURCE DESCRIPTION</span>
    <span>PDB 1GNG</span>
  </figcaption>
</figure>
```

## Verification Commands

```bash
# Audit all published blogs for zero legacy rainbow hexes and SVG hygiene
python3 .agents/skills/scientific-diagram-style/scripts/restyle_svg.py --audit

# Restyle legacy SVGs in place and emit Light/Dark contact sheet previews
python3 .agents/skills/scientific-diagram-style/scripts/restyle_svg.py --apply --preview-dir /tmp/fig-previews
```
