# Isomorphic Mineral Scientific Art — Palette & Prompt Templates

## Canonical Color Palette

| Role | Hex | Usage |
| --- | --- | --- |
| Dark canvas (Mineral Basalt) | `#0d1214` | Seamless edge-to-edge background for blog covers, scrollytelling plates, and dark heroes |
| Dark hero exact canvas | `#0c0f10` | Pure outer edge match for dual-mode dark hero twin |
| Light canvas (Mineral Alabaster) | `#f8f9f9` | Seamless outer edge match for light-mode frameless hero |
| Primary frosted volume | `#edf1f1` | Translucent frosted alabaster glass (reference / secondary domain / baseline structure) |
| Primary bio-teal | `#29c5bd` / `#0a6e6b` | Sea-glass translucent primary data curve, model, or target protein |
| Structural focal accent | `#ef5b91` | Coral-rose volumetric highlight (DNA helix, active site, CDR loop, winning delta, spike) |
| Secondary warm accent | `#f5a485` | Soft peach ribbon, confidence band, or secondary interface highlight |
| Micro highlight | `#dce865` | Sparse chartreuse accent (cofactor ligand, key optimum vertex, anchor point) |

## Universal Negative Constraints (Append to Every Prompt)

> Seamless edge-to-edge flat solid `#0d1214` deep mineral basalt background (or `#f8f9f9` for light hero) with 8-12% clean empty margins on all four sides. ABSOLUTELY NO text, NO letters, NO numbers, NO axis tick labels, NO legends, NO titles, NO watermarks, NO borders, NO frames, NO rounded cards, NO UI chrome, NO dark vignettes.

## Template A — 3D PDB Molecular Complex

```text
Transform the provided headless PyMOL scientific structure render into a museum-grade
editorial 3D scientific illustration in the Isomorphic Labs aesthetic.

Preserve the EXACT molecular silhouette, orientation, proportions, chain positions,
and outer margins from the base image. Do NOT crop or rotate the complex.

Material & lighting style:
- Render the primary protein/domain surface in translucent frosted sea-glass bio-teal
  (#29c5bd to #0a6e6b) with soft volumetric subsurface scattering and creamy matte-glass depth.
- Render the partner domain in translucent frosted alabaster / ice-white (#edf1f1).
- Sculpt the highlighted binding interface, nucleic acid, or active-site ribbons in
  tactile glossy coral-rose (#ef5b91) and soft peach (#f5a485), with tiny chartreuse (#dce865)
  cofactor/ligand accents only where present in the base render.
- Layer a delicate graduated cyan/bio-teal square-pixel halftone computation matrix
  behind and partially intersecting the structure, fading smoothly into the flat background.
- Keep the flat background solid #0d1214 (or #f8f9f9) edge-to-edge. ZERO text, numbers, borders.
```

## Template B — 2D Curves, Scaling Laws & Training Dynamics

```text
Transform the provided exact text-free scientific plot base PNG into an editorial 3D
glass-and-halftone visualization in the Isomorphic Mineral / Isomorphic Labs aesthetic.

Preserve the EXACT curve shapes, relative slopes, intersections, minima/maxima, peak
positions, confidence ribbons, and spatial layout of the base PNG — do NOT invent extra
peaks or alter the quantitative trend.

Material & lighting style:
- Render the main highlighted curve / winning method as a silky, softly glowing translucent
  bio-teal (#29c5bd) or coral-rose (#ef5b91) sculpted frosted-glass ribbon with subtle thickness
  and subsurface glow.
- Render baseline / comparison curves as thinner frosted-alabaster (#edf1f1) or muted peach
  (#f5a485) translucent glass filaments.
- Turn shaded confidence bands or area gaps into airy tinted frosted-glass veils.
- Convert faint reference gridlines into crisp minimal hairline ticks and layer a graduated
  cyan/bio-teal square-pixel halftone computation field radiating subtly behind the data focus.
- Keep the entire central 16:10 band clear and unclipped (important for portrait/square crops).
- Solid flat #0d1214 background edge-to-edge. ZERO text, numbers, axis labels, legends, or borders.
```

## Template C — Grouped Bars, Error Whiskers & Read Pileups

```text
Transform the provided exact text-free benchmark bar / pileup base PNG into a sculpted
editorial scientific graphic in the Isomorphic Mineral aesthetic.

Preserve the EXACT bar count, relative bar heights, CI whisker spans, stacked segments,
and alignment tracks from the base PNG.

Material & lighting style:
- Render primary bars / consensus tracks as smooth translucent frosted sea-glass bio-teal
  (#29c5bd) capsules or extruded glass prisms with gentle internal luminescence.
- Render baseline bars / discordant spikes in frosted alabaster (#edf1f1), with focal
  error reductions, spikes, or winning metrics highlighted in coral-rose (#ef5b91) and soft
  peach (#f5a485). Sparse chartreuse (#dce865) caps mark key highlights only.
- Float thin delicate hairline error whiskers cleanly above bar tops.
- Place a soft graduated cyan square-pixel halftone matrix behind the chart silhouette.
- Solid flat #0d1214 background edge-to-edge, generous margins, central 16:10 safe zone intact.
- ZERO text, numbers, axis labels, legends, frames, or borders.
```

## Template D — Knowledge Graphs, DAGs, Pipelines & Heatmaps

```text
Transform the provided exact text-free scientific graph / architecture / spectrum base PNG
into a tactile translucent glass illustration in the Isomorphic Mineral aesthetic.

Preserve the EXACT node positions, edge connectivity, cluster count, layer ordering, and
auxiliary curves from the base PNG.

Material & lighting style:
- Sculpt nodes or clusters as frosted translucent metaball / glass vessels in sea-glass
  bio-teal (#29c5bd), coral-rose (#ef5b91), peach (#f5a485), and alabaster (#edf1f1) with
  delicate internal subsurface scattering.
- Connect nodes with crisp silver-teal translucent glass filaments.
- Layer a refined graduated cyan/bio-teal square-pixel halftone computation field behind
  the graph structure, fading organically into flat #0d1214 mineral basalt.
- Central 16:10 safe zone fully populated and unclipped. ZERO text, numbers, labels, or borders.
```

## Template E — Pixel-Aligned Light ↔ Dark Twin

```text
Generate a pixel-aligned dark-mode (or light-mode) twin of the approved reference image.
Keep the EXACT same composition, silhouette, scale, margins, molecular/plot elements, and
graduated square-pixel halftone matrix in the exact same coordinates so pure-CSS theme
swapping produces zero layout shift.
Change ONLY the outer flat background color to solid #0c0f10 (dark) or #f8f9f9 (light),
adjusting surface translucency naturally for contrast. ZERO text, labels, borders, or extras.
```
