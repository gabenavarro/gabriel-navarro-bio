#!/usr/bin/env python3
"""Pure Python (numpy + Pillow, 2x supersampled) text-free scientific plot base renderer.

Produces clean, geometric, zero-text base PNGs on Mineral Basalt (#0d1214) or
Mineral Alabaster (#f8f9f9) ready for Isomorphic Mineral Nano Banana art layering.

Supports panel types inside a JSON spec:
  - "curves": smooth lines + optional shaded band + markers
  - "bars": vertical/horizontal grouped bars + optional error whiskers
  - "tracks": genomic alignment/pileup read bars + coverage curve
  - "graph": nodes + edges (optionally glowing soft radial halos)
  - "stack": layered architectural/container blocks + connecting arrows
  - "heatmap": smooth grid matrix rendered as rounded translucent tiles
  - "scatter": points + optional flow/shift arrows
  - "halftone": subtle decorative square-pixel halftone field

Usage:
  python3 .agents/skills/scientific-isomorphic-art/scripts/render_plot_base.py \
    --spec /tmp/renders/specs/my-plot.json \
    --out /tmp/renders/base/my-plot.png
"""

from __future__ import annotations

import argparse
import json
import math
import os
from typing import Any

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

PALETTE = {
    "bg_dark": (13, 18, 20, 255),
    "bg_light": (248, 249, 249, 255),
    "alabaster": (237, 241, 241, 255),
    "muted": (122, 138, 142, 255),
    "grid": (42, 56, 60, 140),
    "axis": (96, 118, 122, 180),
    "teal": (41, 197, 189, 255),
    "deep_teal": (16, 110, 107, 255),
    "cyan": (72, 208, 214, 255),
    "coral": (239, 91, 145, 255),
    "peach": (245, 164, 133, 255),
    "chartreuse": (220, 232, 101, 255),
}


def resolve_color(value: Any, alpha: int | None = None) -> tuple[int, int, int, int]:
    if isinstance(value, str):
        if value in PALETTE:
            r, g, b, a = PALETTE[value]
        elif value.startswith("#"):
            h = value.lstrip("#")
            r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
            a = 255
        else:
            r, g, b, a = PALETTE["teal"]
    else:
        vals = list(value)
        r, g, b = int(vals[0]), int(vals[1]), int(vals[2])
        a = int(vals[3]) if len(vals) > 3 else 255
    return (r, g, b, a if alpha is None else int(alpha))


def safe_box(width: int, height: int, spec: dict[str, Any]) -> tuple[float, float, float, float]:
    """Return outer safe plotting box (x0, y0, x1, y1) inside margins and optional safe_zone_aspect."""
    margin_x = float(spec.get("margin_x", 0.10))
    margin_y = float(spec.get("margin_y", 0.12))
    sz = spec.get("safe_zone_aspect")
    if sz:
        sz_f = float(sz)
        cur = width / height
        if cur < sz_f:
            # taller than safe zone (portrait / square vs 16:10) -> keep main content in central band
            band_h = width / sz_f
            y_pad = (height - band_h) / 2.0
            return (
                width * margin_x,
                y_pad + band_h * margin_y,
                width * (1.0 - margin_x),
                height - y_pad - band_h * margin_y,
            )
    return (
        width * margin_x,
        height * margin_y,
        width * (1.0 - margin_x),
        height * (1.0 - margin_y),
    )


def panel_rect(box: tuple[float, float, float, float], rel: list[float] | None) -> tuple[float, float, float, float]:
    if not rel:
        return box
    x0, y0, x1, y1 = box
    bw, bh = x1 - x0, y1 - y0
    return (x0 + rel[0] * bw, y0 + rel[1] * bh, x0 + rel[2] * bw, y0 + rel[3] * bh)


def draw_axes(draw: ImageDraw.ImageDraw, rect: tuple[float, float, float, float], panel: dict[str, Any], s: int) -> None:
    if not panel.get("axes", False):
        return
    x0, y0, x1, y1 = rect
    grid_n = int(panel.get("grid_lines", 4))
    grid_col = resolve_color(panel.get("grid_color", "grid"), 105)
    axis_col = resolve_color(panel.get("axis_color", "axis"), 165)
    for i in range(1, grid_n + 1):
        yy = y0 + (y1 - y0) * (i / (grid_n + 1))
        draw.line([(x0, yy), (x1, yy)], fill=grid_col, width=max(1, s))
    if panel.get("vgrid", False):
        vn = int(panel.get("vgrid_lines", 4))
        for i in range(1, vn + 1):
            xx = x0 + (x1 - x0) * (i / (vn + 1))
            draw.line([(xx, y0), (xx, y1)], fill=grid_col, width=max(1, s))
    draw.line([(x0, y1), (x1, y1)], fill=axis_col, width=max(2, int(1.5 * s)))
    if panel.get("y_axis", True):
        draw.line([(x0, y0), (x0, y1)], fill=axis_col, width=max(2, int(1.5 * s)))


def map_xy(
    xs: list[float],
    ys: list[float],
    rect: tuple[float, float, float, float],
    xlim: list[float],
    ylim: list[float],
) -> list[tuple[float, float]]:
    x0, y0, x1, y1 = rect
    dx = max(1e-9, xlim[1] - xlim[0])
    dy = max(1e-9, ylim[1] - ylim[0])
    pts = []
    for x, y in zip(xs, ys):
        px = x0 + ((x - xlim[0]) / dx) * (x1 - x0)
        py = y1 - ((y - ylim[0]) / dy) * (y1 - y0)
        pts.append((px, py))
    return pts


def draw_halftone(canvas: Image.Image, rect: tuple[float, float, float, float], panel: dict[str, Any], s: int) -> None:
    x0, y0, x1, y1 = rect
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    step = float(panel.get("step", 24)) * s
    col = resolve_color(panel.get("color", "teal"))
    cx = float(panel.get("cx", 0.5)) * (x1 - x0) + x0
    cy = float(panel.get("cy", 0.5)) * (y1 - y0) + y0
    rx = max(1.0, float(panel.get("rx", 0.5)) * (x1 - x0))
    ry = max(1.0, float(panel.get("ry", 0.5)) * (y1 - y0))
    max_alpha = float(panel.get("max_alpha", 70))
    seed = int(panel.get("seed", 42))
    rng = np.random.default_rng(seed)
    y = y0
    while y <= y1:
        x = x0
        while x <= x1:
            dist = math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)
            falloff = max(0.0, 1.0 - dist * dist)
            if falloff > 0.04:
                jitter = 0.78 + 0.44 * float(rng.random())
                side = step * 0.44 * (0.28 + 0.72 * falloff) * min(1.0, jitter)
                alpha = int(max_alpha * falloff * falloff)
                if alpha > 2 and side > 1.0:
                    d.rectangle(
                        [x - side / 2, y - side / 2, x + side / 2, y + side / 2],
                        fill=(col[0], col[1], col[2], alpha),
                    )
            x += step
        y += step
    canvas.alpha_composite(layer)


def draw_curves(canvas: Image.Image, rect: tuple[float, float, float, float], panel: dict[str, Any], s: int) -> None:
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    draw_axes(d, rect, panel, s)
    xlim = panel.get("xlim", [0.0, 1.0])
    ylim = panel.get("ylim", [0.0, 1.0])

    # Optional vertical highlight markers / optimal zone bands
    for band in panel.get("v_bands", []):
        bx0 = map_xy([band["x0"]], [ylim[0]], rect, xlim, ylim)[0][0]
        bx1 = map_xy([band["x1"]], [ylim[0]], rect, xlim, ylim)[0][0]
        d.rectangle(
            [bx0, rect[1], bx1, rect[3]],
            fill=resolve_color(band.get("color", "teal"), int(band.get("alpha", 36))),
        )
    for vl in panel.get("v_lines", []):
        vx = map_xy([vl["x"]], [ylim[0]], rect, xlim, ylim)[0][0]
        d.line([(vx, rect[1]), (vx, rect[3])], fill=resolve_color(vl.get("color", "chartreuse"), int(vl.get("alpha", 150))), width=max(1, int(vl.get("width", 2) * s)))

    for ser in panel.get("series", []):
        xs = ser["x"]
        ys = ser["y"]
        pts = map_xy(xs, ys, rect, xlim, ylim)
        col = resolve_color(ser.get("color", "teal"), int(ser.get("alpha", 240)))
        lw = max(2, int(float(ser.get("width", 5.0)) * s))

        # Optional fill to baseline or y_low/y_high band
        if "y_low" in ser and "y_high" in ser:
            lo_pts = map_xy(xs, ser["y_low"], rect, xlim, ylim)
            hi_pts = map_xy(xs, ser["y_high"], rect, xlim, ylim)
            poly = hi_pts + list(reversed(lo_pts))
            d.polygon(poly, fill=resolve_color(ser.get("fill_color", ser.get("color", "teal")), int(ser.get("fill_alpha", 52))))
        elif ser.get("fill", False):
            base_y = float(ser.get("fill_to", ylim[0]))
            base_pts = map_xy(xs, [base_y] * len(xs), rect, xlim, ylim)
            poly = pts + list(reversed(base_pts))
            d.polygon(poly, fill=resolve_color(ser.get("fill_color", ser.get("color", "teal")), int(ser.get("fill_alpha", 48))))

        if ser.get("glow", True):
            glow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
            gd = ImageDraw.Draw(glow)
            gd.line(pts, fill=(col[0], col[1], col[2], int(col[3] * 0.48)), width=lw * 3, joint="curve")
            glow = glow.filter(ImageFilter.GaussianBlur(radius=6 * s))
            canvas.alpha_composite(glow)

        if ser.get("dashed", False):
            step = 2
            for i in range(0, len(pts) - 1, step):
                d.line([pts[i], pts[i + 1]], fill=col, width=lw)
        else:
            d.line(pts, fill=col, width=lw, joint="curve")

        if ser.get("markers", False):
            mr = float(ser.get("marker_r", 5.5)) * s
            for px, py in pts:
                d.ellipse([px - mr, py - mr, px + mr, py + mr], fill=col)

    for dot in panel.get("highlights", []):
        px, py = map_xy([dot["x"]], [dot["y"]], rect, xlim, ylim)[0]
        r = float(dot.get("r", 9)) * s
        c = resolve_color(dot.get("color", "chartreuse"), 255)
        glow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
        gd = ImageDraw.Draw(glow)
        gd.ellipse([px - r * 2.2, py - r * 2.2, px + r * 2.2, py + r * 2.2], fill=(c[0], c[1], c[2], 110))
        glow = glow.filter(ImageFilter.GaussianBlur(radius=8 * s))
        canvas.alpha_composite(glow)
        d.ellipse([px - r, py - r, px + r, py + r], fill=c)

    canvas.alpha_composite(layer)


def draw_bars(canvas: Image.Image, rect: tuple[float, float, float, float], panel: dict[str, Any], s: int) -> None:
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    draw_axes(d, rect, panel, s)
    x0, y0, x1, y1 = rect
    orient = panel.get("orientation", "vertical")
    ymin, ymax = panel.get("lim", [0.0, 1.0])
    groups = panel["groups"]
    n_groups = len(groups)
    pad_frac = float(panel.get("group_gap", 0.28))
    bar_gap = float(panel.get("bar_gap", 0.14))
    radius = float(panel.get("radius", 8)) * s

    if orient == "vertical":
        slot = (x1 - x0) / max(1, n_groups)
        for gi, g in enumerate(groups):
            bars = g["bars"]
            m = len(bars)
            usable = slot * (1.0 - pad_frac)
            gx0 = x0 + gi * slot + slot * pad_frac / 2.0
            bw = usable / max(1, m) * (1.0 - bar_gap)
            bstep = usable / max(1, m)
            for bi, b in enumerate(bars):
                val = float(b["value"])
                frac = max(0.0, min(1.0, (val - ymin) / max(1e-9, ymax - ymin)))
                bx0 = gx0 + bi * bstep
                bx1 = bx0 + bw
                by1 = y1
                by0 = y1 - frac * (y1 - y0)
                col = resolve_color(b.get("color", "teal"), int(b.get("alpha", 230)))
                d.rounded_rectangle([bx0, by0, bx1, by1], radius=min(radius, (bx1 - bx0) / 2, max(1, (by1 - by0) / 2)), fill=col)
                if "err" in b:
                    e = float(b["err"]) / max(1e-9, ymax - ymin) * (y1 - y0)
                    cx = (bx0 + bx1) / 2.0
                    ec = resolve_color("alabaster", 215)
                    d.line([(cx, max(y0, by0 - e)), (cx, min(y1, by0 + e))], fill=ec, width=max(2, int(2 * s)))
                    cap = min(bw * 0.28, 10 * s)
                    d.line([(cx - cap, max(y0, by0 - e)), (cx + cap, max(y0, by0 - e))], fill=ec, width=max(2, int(2 * s)))
                    d.line([(cx - cap, min(y1, by0 + e)), (cx + cap, min(y1, by0 + e))], fill=ec, width=max(2, int(2 * s)))
    else:
        slot = (y1 - y0) / max(1, n_groups)
        for gi, g in enumerate(groups):
            bars = g["bars"]
            m = len(bars)
            usable = slot * (1.0 - pad_frac)
            gy0 = y0 + gi * slot + slot * pad_frac / 2.0
            bh = usable / max(1, m) * (1.0 - bar_gap)
            bstep = usable / max(1, m)
            for bi, b in enumerate(bars):
                val = float(b["value"])
                frac = max(0.0, min(1.0, (val - ymin) / max(1e-9, ymax - ymin)))
                by0 = gy0 + bi * bstep
                by1 = by0 + bh
                bx0 = x0
                bx1 = x0 + frac * (x1 - x0)
                col = resolve_color(b.get("color", "teal"), int(b.get("alpha", 230)))
                d.rounded_rectangle([bx0, by0, bx1, by1], radius=min(radius, (by1 - by0) / 2, max(1, (bx1 - bx0) / 2)), fill=col)

    canvas.alpha_composite(layer)


def draw_tracks(canvas: Image.Image, rect: tuple[float, float, float, float], panel: dict[str, Any], s: int) -> None:
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    x0, y0, x1, y1 = rect
    rows = panel["rows"]
    n_rows = len(rows)
    row_h = (y1 - y0) / max(1, n_rows)
    for ri, row in enumerate(rows):
        cy0 = y0 + ri * row_h + row_h * 0.16
        cy1 = y0 + (ri + 1) * row_h - row_h * 0.16
        for seg in row["segments"]:
            sx0 = x0 + float(seg["x0"]) * (x1 - x0)
            sx1 = x0 + float(seg["x1"]) * (x1 - x0)
            col = resolve_color(seg.get("color", "teal"), int(seg.get("alpha", 220)))
            d.rounded_rectangle([sx0, cy0, sx1, cy1], radius=max(2, (cy1 - cy0) * 0.35), fill=col)
            for tick in seg.get("ticks", []):
                tx = x0 + float(tick["x"]) * (x1 - x0)
                tc = resolve_color(tick.get("color", "coral"), 245)
                tw = float(tick.get("w", 0.008)) * (x1 - x0)
                d.rectangle([tx - tw / 2, cy0, tx + tw / 2, cy1], fill=tc)
    canvas.alpha_composite(layer)


def draw_graph(canvas: Image.Image, rect: tuple[float, float, float, float], panel: dict[str, Any], s: int) -> None:
    x0, y0, x1, y1 = rect
    bw, bh = x1 - x0, y1 - y0
    nodes = panel["nodes"]
    pos = {n["id"]: (x0 + float(n["x"]) * bw, y0 + float(n["y"]) * bh) for n in nodes}

    edge_layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ed = ImageDraw.Draw(edge_layer)
    for e in panel.get("edges", []):
        p1 = pos[e["src"]]
        p2 = pos[e["dst"]]
        col = resolve_color(e.get("color", "alabaster"), int(e.get("alpha", 130)))
        ed.line([p1, p2], fill=col, width=max(2, int(float(e.get("width", 2.2)) * s)))
    canvas.alpha_composite(edge_layer)

    glow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    node_layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    nd = ImageDraw.Draw(node_layer)
    for n in nodes:
        px, py = pos[n["id"]]
        r = float(n.get("r", 22)) * s
        col = resolve_color(n.get("color", "teal"), int(n.get("alpha", 240)))
        gd.ellipse([px - r * 1.9, py - r * 1.9, px + r * 1.9, py + r * 1.9], fill=(col[0], col[1], col[2], 90))
        nd.ellipse([px - r, py - r, px + r, py + r], fill=col)
        nd.ellipse([px - r * 0.45, py - r * 0.55, px + r * 0.12, py - r * 0.05], fill=(255, 255, 255, 70))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=14 * s))
    canvas.alpha_composite(glow)
    canvas.alpha_composite(node_layer)


def draw_stack(canvas: Image.Image, rect: tuple[float, float, float, float], panel: dict[str, Any], s: int) -> None:
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    x0, y0, x1, y1 = rect
    bw, bh = x1 - x0, y1 - y0
    for box in panel["boxes"]:
        bx0 = x0 + float(box["x0"]) * bw
        by0 = y0 + float(box["y0"]) * bh
        bx1 = x0 + float(box["x1"]) * bw
        by1 = y0 + float(box["y1"]) * bh
        col = resolve_color(box.get("color", "teal"), int(box.get("alpha", 210)))
        rad = float(box.get("radius", 10)) * s
        d.rounded_rectangle([bx0, by0, bx1, by1], radius=rad, fill=col)
        if box.get("outline", False):
            oc = resolve_color("alabaster", 110)
            d.rounded_rectangle([bx0, by0, bx1, by1], radius=rad, outline=oc, width=max(1, int(1.5 * s)))
    for arr in panel.get("arrows", []):
        ax0 = x0 + float(arr["x0"]) * bw
        ay0 = y0 + float(arr["y0"]) * bh
        ax1 = x0 + float(arr["x1"]) * bw
        ay1 = y0 + float(arr["y1"]) * bh
        col = resolve_color(arr.get("color", "alabaster"), int(arr.get("alpha", 180)))
        d.line([(ax0, ay0), (ax1, ay1)], fill=col, width=max(2, int(2.4 * s)))
        ang = math.atan2(ay1 - ay0, ax1 - ax0)
        hl = 9 * s
        d.polygon(
            [
                (ax1, ay1),
                (ax1 - hl * math.cos(ang - 0.5), ay1 - hl * math.sin(ang - 0.5)),
                (ax1 - hl * math.cos(ang + 0.5), ay1 - hl * math.sin(ang + 0.5)),
            ],
            fill=col,
        )
    canvas.alpha_composite(layer)


def draw_heatmap(canvas: Image.Image, rect: tuple[float, float, float, float], panel: dict[str, Any], s: int) -> None:
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    x0, y0, x1, y1 = rect
    grid = np.array(panel["values"], dtype=float)
    rows, cols = grid.shape
    cw = (x1 - x0) / cols
    ch = (y1 - y0) / rows
    gap = min(cw, ch) * 0.14
    low_c = np.array(resolve_color(panel.get("low_color", "#142024"))[:3], dtype=float)
    mid_c = np.array(resolve_color(panel.get("mid_color", "teal"))[:3], dtype=float)
    hi_c = np.array(resolve_color(panel.get("high_color", "coral"))[:3], dtype=float)
    vmin = float(panel.get("vmin", grid.min()))
    vmax = float(panel.get("vmax", grid.max()))
    for r in range(rows):
        for c in range(cols):
            t = max(0.0, min(1.0, (grid[r, c] - vmin) / max(1e-9, vmax - vmin)))
            if t < 0.5:
                u = t * 2.0
                rgb = (1.0 - u) * low_c + u * mid_c
            else:
                u = (t - 0.5) * 2.0
                rgb = (1.0 - u) * mid_c + u * hi_c
            alpha = int(120 + 135 * t)
            d.rounded_rectangle(
                [x0 + c * cw + gap / 2, y0 + r * ch + gap / 2, x0 + (c + 1) * cw - gap / 2, y0 + (r + 1) * ch - gap / 2],
                radius=max(2, min(cw, ch) * 0.22),
                fill=(int(rgb[0]), int(rgb[1]), int(rgb[2]), alpha),
            )
    canvas.alpha_composite(layer)


def draw_scatter(canvas: Image.Image, rect: tuple[float, float, float, float], panel: dict[str, Any], s: int) -> None:
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    draw_axes(d, rect, panel, s)
    xlim = panel.get("xlim", [0.0, 1.0])
    ylim = panel.get("ylim", [0.0, 1.0])
    for vec in panel.get("arrows", []):
        p0 = map_xy([vec["x0"]], [vec["y0"]], rect, xlim, ylim)[0]
        p1 = map_xy([vec["x1"]], [vec["y1"]], rect, xlim, ylim)[0]
        col = resolve_color(vec.get("color", "coral"), int(vec.get("alpha", 190)))
        d.line([p0, p1], fill=col, width=max(2, int(2.2 * s)))
        ang = math.atan2(p1[1] - p0[1], p1[0] - p0[0])
        hl = 8 * s
        d.polygon(
            [
                p1,
                (p1[0] - hl * math.cos(ang - 0.5), p1[1] - hl * math.sin(ang - 0.5)),
                (p1[0] - hl * math.cos(ang + 0.5), p1[1] - hl * math.sin(ang + 0.5)),
            ],
            fill=col,
        )
    for pt in panel.get("points", []):
        px, py = map_xy([pt["x"]], [pt["y"]], rect, xlim, ylim)[0]
        r = float(pt.get("r", 6)) * s
        col = resolve_color(pt.get("color", "teal"), int(pt.get("alpha", 220)))
        d.ellipse([px - r, py - r, px + r, py + r], fill=col)
    canvas.alpha_composite(layer)


DISPATCH = {
    "halftone": draw_halftone,
    "curves": draw_curves,
    "bars": draw_bars,
    "tracks": draw_tracks,
    "graph": draw_graph,
    "stack": draw_stack,
    "heatmap": draw_heatmap,
    "scatter": draw_scatter,
}


def render_spec(spec: dict[str, Any], out_path: str) -> None:
    w = int(spec["width"])
    h = int(spec["height"])
    s = int(spec.get("supersample", 2))
    bg = resolve_color(spec.get("bg", "bg_dark"))
    canvas = Image.new("RGBA", (w * s, h * s), bg)
    box = safe_box(w * s, h * s, spec)
    for panel in spec.get("panels", []):
        fn = DISPATCH[panel["type"]]
        rect = panel_rect(box, panel.get("rect"))
        fn(canvas, rect, panel, s)
    final = canvas.convert("RGB").resize((w, h), Image.Resampling.LANCZOS)
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    final.save(out_path, "PNG")
    print(f"Rendered plot base -> {out_path} ({w}x{h}, {os.path.getsize(out_path):,} B)")


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--spec", required=True)
    p.add_argument("--out", required=True)
    args = p.parse_args()
    with open(args.spec, "r", encoding="utf-8") as f:
        spec = json.load(f)
    render_spec(spec, args.out)


if __name__ == "__main__":
    main()
