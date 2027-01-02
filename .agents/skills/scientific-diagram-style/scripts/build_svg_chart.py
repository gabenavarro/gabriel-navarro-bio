#!/usr/bin/env python3
"""Reusable theme-aware Isomorphic Mineral inline SVG builder helpers.

All output uses semantic var(--fig-*) tokens, Geist Sans / Geist Mono fonts,
class="iso-svg", single-line opening tags, zero blank lines, and accessible
<title> + role="img" + aria-labelledby attributes.
"""

from __future__ import annotations

import html
from typing import Iterable, Sequence


def esc(text: str) -> str:
    return html.escape(text, quote=True)


def svg_wrap(
    fig_id: str,
    width: int,
    height: int,
    title: str,
    body_lines: Sequence[str],
    defs_lines: Sequence[str] = (),
) -> str:
    tid = f"{fig_id}-title"
    parts = [
        f'<svg class="iso-svg" viewBox="0 0 {width} {height}" xmlns="http://www.w3.org/2000/svg" font-family="Geist Sans, system-ui, sans-serif" font-size="12" role="img" aria-labelledby="{tid}">',
        f'  <title id="{tid}">{esc(title)}</title>',
    ]
    if defs_lines:
        parts.append("  <defs>")
        parts.extend(f"    {ln}" for ln in defs_lines if ln.strip())
        parts.append("  </defs>")
    for ln in body_lines:
        if ln.strip():
            parts.append(f"  {ln}")
    parts.append("</svg>")
    return "\n".join(parts)


def arrow_marker(mid: str, color: str = "var(--fig-axis)") -> str:
    return (
        f'<marker id="{mid}" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">'
        f'<path d="M0,0 L8,3 L0,6" fill="{color}"/></marker>'
    )


def header(width: int, title: str, subtitle: str = "") -> list[str]:
    cx = width / 2
    out = [
        f'<text x="{cx:.0f}" y="26" text-anchor="middle" font-size="14.5" font-weight="600" fill="var(--fig-ink)">{esc(title)}</text>'
    ]
    if subtitle:
        out.append(
            f'<text x="{cx:.0f}" y="44" text-anchor="middle" font-size="10.5" fill="var(--fig-ink-muted)">{esc(subtitle)}</text>'
        )
    return out


def box(
    x: float,
    y: float,
    w: float,
    h: float,
    tone: str = "surface",
    rx: float = 8,
    dashed: bool = False,
) -> str:
    palette = {
        "surface": ("var(--fig-surface)", "var(--fig-slate-border)"),
        "surface_alt": ("var(--fig-surface-alt)", "var(--fig-slate-border)"),
        "teal": ("var(--fig-teal-soft)", "var(--fig-teal-border)"),
        "coral": ("var(--fig-coral-soft)", "var(--fig-coral-border)"),
        "peach": ("var(--fig-peach-soft)", "var(--fig-peach-border)"),
        "petrol": ("var(--fig-petrol-soft)", "var(--fig-petrol-border)"),
        "chartreuse": ("var(--fig-chartreuse-soft)", "var(--fig-chartreuse-border)"),
        "slate": ("var(--fig-slate-soft)", "var(--fig-slate-border)"),
    }
    fill, stroke = palette.get(tone, palette["surface"])
    dash = ' stroke-dasharray="4 3"' if dashed else ""
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="1.2"{dash}/>'


def text_lines(
    cx: float,
    y: float,
    lines: Sequence[str],
    fill: str = "var(--fig-ink-secondary)",
    size: float = 10.5,
    weight: int = 400,
    anchor: str = "middle",
    mono: bool = False,
    leading: float = 14.0,
) -> list[str]:
    ff = ' font-family="Geist Mono, monospace"' if mono else ""
    return [
        f'<text x="{cx:.1f}" y="{y + i * leading:.1f}" text-anchor="{anchor}" font-size="{size}" font-weight="{weight}" fill="{fill}"{ff}>{esc(ln)}</text>'
        for i, ln in enumerate(lines)
    ]


def polyline_path(xs: Iterable[float], ys: Iterable[float], px0: float, py0: float, pw: float, ph: float, xlim: tuple[float, float], ylim: tuple[float, float]) -> str:
    dx = max(1e-9, xlim[1] - xlim[0])
    dy = max(1e-9, ylim[1] - ylim[0])
    cmds = []
    for i, (x, y) in enumerate(zip(xs, ys)):
        sx = px0 + ((x - xlim[0]) / dx) * pw
        sy = py0 + ph - ((y - ylim[0]) / dy) * ph
        cmds.append(f"{'M' if i == 0 else 'L'}{sx:.1f},{sy:.1f}")
    return " ".join(cmds)


def axes_grid(
    px0: float,
    py0: float,
    pw: float,
    ph: float,
    xticks: Sequence[tuple[float, str]],
    yticks: Sequence[tuple[float, str]],
    xlim: tuple[float, float],
    ylim: tuple[float, float],
    xlabel: str = "",
    ylabel: str = "",
) -> list[str]:
    dx = max(1e-9, xlim[1] - xlim[0])
    dy = max(1e-9, ylim[1] - ylim[0])
    out: list[str] = []
    for yv, lbl in yticks:
        sy = py0 + ph - ((yv - ylim[0]) / dy) * ph
        out.append(f'<line x1="{px0:.1f}" y1="{sy:.1f}" x2="{px0 + pw:.1f}" y2="{sy:.1f}" stroke="var(--fig-grid)" stroke-width="1"/>')
        out.append(f'<text x="{px0 - 7:.1f}" y="{sy + 3.5:.1f}" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">{esc(lbl)}</text>')
    for xv, lbl in xticks:
        sx = px0 + ((xv - xlim[0]) / dx) * pw
        out.append(f'<line x1="{sx:.1f}" y1="{py0 + ph:.1f}" x2="{sx:.1f}" y2="{py0 + ph + 4:.1f}" stroke="var(--fig-axis)" stroke-width="1"/>')
        out.append(f'<text x="{sx:.1f}" y="{py0 + ph + 16:.1f}" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">{esc(lbl)}</text>')
    out.append(f'<line x1="{px0:.1f}" y1="{py0:.1f}" x2="{px0:.1f}" y2="{py0 + ph:.1f}" stroke="var(--fig-axis)" stroke-width="1.2"/>')
    out.append(f'<line x1="{px0:.1f}" y1="{py0 + ph:.1f}" x2="{px0 + pw:.1f}" y2="{py0 + ph:.1f}" stroke="var(--fig-axis)" stroke-width="1.2"/>')
    if xlabel:
        out.append(f'<text x="{px0 + pw / 2:.1f}" y="{py0 + ph + 32:.1f}" text-anchor="middle" font-size="10.5" font-weight="500" fill="var(--fig-ink-secondary)">{esc(xlabel)}</text>')
    if ylabel:
        out.append(f'<text x="{px0 - 44:.1f}" y="{py0 + ph / 2:.1f}" text-anchor="middle" font-size="10.5" font-weight="500" fill="var(--fig-ink-secondary)" transform="rotate(-90 {px0 - 44:.1f} {py0 + ph / 2:.1f})">{esc(ylabel)}</text>')
    return out
