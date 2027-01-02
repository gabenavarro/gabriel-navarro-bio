#!/usr/bin/env python3
"""Deterministic restyler, auditor, and Light/Dark previewer for inline blog SVGs & .ptb-* steppers.

Usage:
  python3 .agents/skills/scientific-diagram-style/scripts/restyle_svg.py --audit
  python3 .agents/skills/scientific-diagram-style/scripts/restyle_svg.py --apply [--files ...]
  python3 .agents/skills/scientific-diagram-style/scripts/restyle_svg.py --preview-dir /tmp/svg-prev --files ...
"""

from __future__ import annotations

import argparse
import glob
import os
import re
import subprocess
import sys
from PIL import Image, ImageDraw

REPO_DEFAULT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.."))

# Exact mapping of all 52 legacy Tailwind/slate hex colors to Isomorphic Mineral --fig-* tokens
COLOR_MAP: dict[str, str] = {
    # Neutrals / inks / axes
    "#1e293b": "var(--fig-ink)",
    "#334155": "var(--fig-ink-secondary)",
    "#475569": "var(--fig-ink-secondary)",
    "#64748b": "var(--fig-axis)",
    "#94a3b8": "var(--fig-ink-muted)",
    "#a3a3a3": "var(--fig-ink-muted)",
    "#cbd5e1": "var(--fig-slate-border)",
    "#e2e8f0": "var(--fig-grid)",
    "#f1f5f9": "var(--fig-surface-alt)",
    "#f8fafc": "var(--fig-surface)",
    "#ffffff": "var(--fig-bg)",
    # Greens -> Isomorphic Bio-Teal
    "#166534": "var(--fig-teal)",
    "#16a34a": "var(--fig-teal)",
    "#22c55e": "var(--fig-teal)",
    "#4ade80": "var(--fig-teal-border)",
    "#86efac": "var(--fig-teal-border)",
    "#bbf7d0": "var(--fig-teal-border)",
    "#dcfce7": "var(--fig-teal-soft)",
    "#f0fdf4": "var(--fig-teal-soft)",
    # Blues -> Isomorphic Petrol-Teal
    "#1e40af": "var(--fig-petrol)",
    "#3b82f6": "var(--fig-petrol)",
    "#60a5fa": "var(--fig-petrol)",
    "#bfdbfe": "var(--fig-petrol-border)",
    "#dbeafe": "var(--fig-petrol-soft)",
    "#eff6ff": "var(--fig-petrol-soft)",
    # Reds -> Isomorphic Coral-Rose
    "#991b1b": "var(--fig-coral)",
    "#b91c1c": "var(--fig-coral)",
    "#dc2626": "var(--fig-coral)",
    "#ef4444": "var(--fig-coral)",
    "#fca5a5": "var(--fig-coral-border)",
    "#fef2f2": "var(--fig-coral-soft)",
    "#fff1f2": "var(--fig-coral-soft)",
    # Purples -> Soft Coral / Petrol accent (keep visual distinction via slate-violet mapped to coral-border/petrol)
    "#6b21a8": "var(--fig-petrol)",
    "#7c3aed": "var(--fig-petrol)",
    "#86198f": "var(--fig-coral)",
    "#a855f7": "var(--fig-peach)",
    "#c084fc": "var(--fig-peach-border)",
    "#ede9fe": "var(--fig-peach-soft)",
    "#faf5ff": "var(--fig-peach-soft)",
    "#fdf4ff": "var(--fig-coral-soft)",
    # Yellows / Ambers / Oranges -> Chartreuse & Peach
    "#854d0e": "var(--fig-chartreuse)",
    "#92400e": "var(--fig-peach)",
    "#9a3412": "var(--fig-peach)",
    "#ca8a04": "var(--fig-chartreuse)",
    "#eab308": "var(--fig-chartreuse)",
    "#f59e0b": "var(--fig-peach)",
    "#f97316": "var(--fig-peach)",
    "#fb923c": "var(--fig-peach)",
    "#fde047": "var(--fig-chartreuse-border)",
    "#fef3c7": "var(--fig-peach-soft)",
    "#fefce8": "var(--fig-chartreuse-soft)",
    "#fff7ed": "var(--fig-peach-soft)",
}

# Concrete token palettes used strictly by --preview-dir for rsvg-convert verification
LIGHT_TOKENS: dict[str, str] = {
    "--fig-bg": "#ffffff",
    "--fig-surface": "#f3f6f6",
    "--fig-surface-alt": "#e9efef",
    "--fig-grid": "rgba(17,22,22,0.10)",
    "--fig-axis": "#7b8686",
    "--fig-ink": "#111616",
    "--fig-ink-secondary": "#3b4445",
    "--fig-ink-muted": "#566162",
    "--fig-teal": "#0a6e6b",
    "--fig-teal-soft": "#e2f0ef",
    "--fig-teal-border": "#6ba8a6",
    "--fig-coral": "#c82d63",
    "--fig-coral-soft": "#f9e8ee",
    "--fig-coral-border": "#de86a5",
    "--fig-peach": "#c2643d",
    "--fig-peach-soft": "#f8ede8",
    "--fig-peach-border": "#dda68e",
    "--fig-chartreuse": "#7c8b12",
    "--fig-chartreuse-soft": "#f2f4df",
    "--fig-chartreuse-border": "#b8c26d",
    "--fig-petrol": "#0b6573",
    "--fig-petrol-soft": "#e3eff1",
    "--fig-petrol-border": "#73aab3",
    "--fig-slate": "#526063",
    "--fig-slate-soft": "#eff2f2",
    "--fig-slate-border": "#adb6b8",
}

DARK_TOKENS: dict[str, str] = {
    "--fig-bg": "#0d1214",
    "--fig-surface": "#141b1e",
    "--fig-surface-alt": "#1b2428",
    "--fig-grid": "rgba(237,241,241,0.10)",
    "--fig-axis": "#6c7e82",
    "--fig-ink": "#edf1f1",
    "--fig-ink-secondary": "#b7c1c2",
    "--fig-ink-muted": "#849497",
    "--fig-teal": "#29c5bd",
    "--fig-teal-soft": "#122a2a",
    "--fig-teal-border": "#1f7a76",
    "--fig-coral": "#ef5b91",
    "--fig-coral-soft": "#2c1822",
    "--fig-coral-border": "#8d3c5b",
    "--fig-peach": "#f5a485",
    "--fig-peach-soft": "#2b201c",
    "--fig-peach-border": "#8f6252",
    "--fig-chartreuse": "#dce865",
    "--fig-chartreuse-soft": "#262a16",
    "--fig-chartreuse-border": "#7c843c",
    "--fig-petrol": "#48c5cf",
    "--fig-petrol-soft": "#12262a",
    "--fig-petrol-border": "#2d7a82",
    "--fig-slate": "#9aa9ac",
    "--fig-slate-soft": "#192022",
    "--fig-slate-border": "#4c595c",
}

HEX_RE = re.compile(
    r'(?:(?:fill|stroke|color|stop-color|background(?:-color)?|border(?:-color)?)\s*[:=]\s*["\']?\s*)#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b',
    re.I,
)
SVG_RE = re.compile(r"<svg\b[^>]*>[\s\S]*?</svg>", re.I)
STYLE_RE = re.compile(r"<style\b[^>]*>[\s\S]*?</style>", re.I)


def expand_hex(hx: str) -> str:
    h = hx.lower()
    if len(h) == 4:
        return "#" + "".join(c * 2 for c in h[1:])
    return h


def is_published(path: str) -> bool:
    head = "\n".join(open(path, encoding="utf-8").read().splitlines()[:25])
    return not bool(re.search(r"(draft|disabled)\s*[:=]\s*true", head, re.I))


def ensure_iso_svg_class(open_tag: str) -> str:
    single = re.sub(r"\s+", " ", open_tag).strip()
    if re.search(r'\bclass="([^"]*)"', single):
        def add_cls(m: re.Match[str]) -> str:
            parts = m.group(1).split()
            if "iso-svg" not in parts:
                parts.append("iso-svg")
            return f'class="{" ".join(parts)}"'
        single = re.sub(r'\bclass="([^"]*)"', add_cls, single, count=1)
    else:
        single = single[:-1].rstrip() + ' class="iso-svg">'
    return single


def normalize_fonts(text: str) -> str:
    text = re.sub(
        r'font-family="[^"]*(?:Segoe UI|Helvetica|Arial|Inter)[^"]*"',
        'font-family="Geist Sans, system-ui, sans-serif"',
        text,
    )
    text = re.sub(
        r'font-family="[^"]*(?:ui-monospace|SFMono|Consolas|Courier|monospace)[^"]*"',
        'font-family="Geist Mono, monospace"',
        text,
    )
    return text


def replace_color_hex(text: str, replacer) -> str:
    def _sub(m: re.Match[str]) -> str:
        full = m.group(0)
        hx = "#" + m.group(1)
        return full[: -len(hx)] + replacer(hx)
    return HEX_RE.sub(_sub, text)


def restyle_svg_block(block: str) -> str:
    # Split open tag & inner
    m = re.match(r"(<svg\b[^>]*>)([\s\S]*)(</svg>)", block, re.I)
    if not m:
        return block
    open_tag, inner, close_tag = m.groups()
    open_tag = ensure_iso_svg_class(open_tag)
    open_tag = normalize_fonts(open_tag)
    inner = normalize_fonts(inner)

    # Replace hex colors (never touching XML numeric entities &#..., URL refs, or prose #187)
    def repl_hex(hx: str) -> str:
        full = expand_hex(hx)
        return COLOR_MAP.get(full, hx)

    open_tag = replace_color_hex(open_tag, repl_hex)
    inner = replace_color_hex(inner, repl_hex)

    # Remove blank lines inside SVG block (CommonMark rule)
    lines = [ln for ln in inner.splitlines() if ln.strip() != ""]
    return f"{open_tag}\n" + "\n".join(lines) + f"\n{close_tag}"


def restyle_style_block(block: str) -> str:
    def repl_hex(hx: str) -> str:
        full = expand_hex(hx)
        return COLOR_MAP.get(full, hx)
    return replace_color_hex(block, repl_hex)


def process_file(path: str, apply_changes: bool) -> tuple[int, int, list[str]]:
    raw = open(path, encoding="utf-8").read()
    svg_count = 0
    style_count = 0
    unmapped: list[str] = []

    def sub_svg(m: re.Match[str]) -> str:
        nonlocal svg_count
        svg_count += 1
        out = restyle_svg_block(m.group(0))
        for hm in HEX_RE.finditer(out):
            unmapped.append(expand_hex(hm.group(0)))
        return out

    def sub_style(m: re.Match[str]) -> str:
        nonlocal style_count
        style_count += 1
        out = restyle_style_block(m.group(0))
        for hm in HEX_RE.finditer(out):
            unmapped.append(expand_hex(hm.group(0)))
        return out

    updated = SVG_RE.sub(sub_svg, raw)
    updated = STYLE_RE.sub(sub_style, updated)

    if apply_changes and updated != raw:
        with open(path, "w", encoding="utf-8") as f:
            f.write(updated)

    return svg_count, style_count, sorted(set(unmapped))


def render_preview_sheets(files: list[str], out_dir: str, max_per_file: int = 2) -> None:
    os.makedirs(out_dir, exist_ok=True)
    rsvg = "/home/gnava/conda/bin/rsvg-convert"
    items: list[tuple[str, str]] = []
    for fp in files:
        bn = os.path.basename(fp).replace(".md", "")
        raw = open(fp, encoding="utf-8").read()
        svgs = SVG_RE.findall(raw)
        picks = svgs if max_per_file <= 0 else svgs[:max_per_file]
        for idx, svg in enumerate(picks, 1):
            items.append((f"{bn}-f{idx}", svg))

    for theme, tokens, bg in [("light", LIGHT_TOKENS, "#ffffff"), ("dark", DARK_TOKENS, "#0d1214")]:
        tw, th = 440, 290
        cols = 4
        rows = max(1, (len(items) + cols - 1) // cols)
        sheet = Image.new("RGB", (cols * tw, rows * th), tuple(int(bg[i : i + 2], 16) for i in (1, 3, 5)))
        draw = ImageDraw.Draw(sheet)
        label_col = (17, 22, 22) if theme == "light" else (210, 224, 224)
        for i, (label, svg) in enumerate(items):
            resolved = svg
            # Replace var(--fig-*) with concrete hexes for rsvg-convert preview
            for k, v in tokens.items():
                resolved = resolved.replace(f"var({k})", v)
            # Ensure standalone xmlns
            if 'xmlns="' not in resolved[:260]:
                resolved = resolved.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1)
            svg_p = os.path.join(out_dir, f"_{label}_{theme}.svg")
            png_p = os.path.join(out_dir, f"_{label}_{theme}.png")
            with open(svg_p, "w", encoding="utf-8") as f:
                f.write(resolved)
            res = subprocess.run([rsvg, "-w", str(tw - 20), "-b", bg, svg_p, "-o", png_p], capture_output=True)
            if res.returncode == 0 and os.path.exists(png_p):
                im = Image.open(png_p).convert("RGB")
                im.thumbnail((tw - 16, th - 30), Image.Resampling.LANCZOS)
                cx = (i % cols) * tw + (tw - im.width) // 2
                cy = (i // cols) * th + 22 + (th - 26 - im.height) // 2
                sheet.paste(im, (cx, cy))
            draw.text(((i % cols) * tw + 8, (i // cols) * th + 5), label[:36], fill=label_col)
            for p in (svg_p, png_p):
                if os.path.exists(p):
                    os.remove(p)
        out_path = os.path.join(out_dir, f"sheet_{theme}.png")
        sheet.save(out_path, "PNG")
        print(f"Wrote preview sheet: {out_path} ({len(items)} figures)")


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--repo", default=REPO_DEFAULT)
    p.add_argument("--files", nargs="*")
    p.add_argument("--apply", action="store_true")
    p.add_argument("--audit", action="store_true")
    p.add_argument("--preview-dir")
    p.add_argument("--max-per-file", type=int, default=2)
    args = p.parse_args()

    if args.files:
        files = [f if os.path.isabs(f) else os.path.join(args.repo, f) for f in args.files]
    else:
        files = [f for f in sorted(glob.glob(os.path.join(args.repo, "assets/blogs/*.md"))) if is_published(f)]

    if args.apply:
        total_svgs = 0
        total_styles = 0
        bad: list[tuple[str, list[str]]] = []
        for fp in files:
            ns, nst, unm = process_file(fp, apply_changes=True)
            total_svgs += ns
            total_styles += nst
            if unm:
                bad.append((os.path.basename(fp), unm))
            if ns or nst:
                print(f"Restyled {os.path.basename(fp)}: svgs={ns}, styles={nst}, unmapped={unm}")
        print(f"TOTAL restyled: svgs={total_svgs}, styles={total_styles}, files_with_unmapped={len(bad)}")
        if bad:
            sys.exit(1)

    if args.audit:
        issues = 0
        total_svgs = 0
        for fp in files:
            raw = open(fp, encoding="utf-8").read()
            svgs = SVG_RE.findall(raw)
            styles = STYLE_RE.findall(raw)
            total_svgs += len(svgs)
            for idx, blk in enumerate(svgs, 1):
                hexes = sorted(set(expand_hex("#" + m.group(1)) for m in HEX_RE.finditer(blk)))
                has_cls = bool(re.search(r'\bclass="[^"]*\biso-svg\b', blk.split(">", 1)[0]))
                if hexes or not has_cls:
                    issues += 1
                    print(f"ISSUE {os.path.basename(fp)} SVG#{idx}: has_iso_svg={has_cls} hexes={hexes}")
            for idx, blk in enumerate(styles, 1):
                hexes = sorted(set(expand_hex("#" + m.group(1)) for m in HEX_RE.finditer(blk)))
                if hexes:
                    issues += 1
                    print(f"ISSUE {os.path.basename(fp)} STYLE#{idx}: hexes={hexes}")
        print(f"AUDIT: scanned {len(files)} published posts, {total_svgs} inline SVGs, issues={issues}")
        if issues:
            sys.exit(1)

    if args.preview_dir:
        render_preview_sheets(files, args.preview_dir, max_per_file=args.max_per_file)


if __name__ == "__main__":
    main()
