#!/usr/bin/env python3
"""Manifest-driven WebP encoder and corner-RGB validator for Isomorphic Mineral plates.

Manifest JSON schema:
{
  "quality": 88,
  "method": 6,
  "corner_tolerance": 18,
  "plates": [
    {
      "src": "/abs/path/to/art.jpg",
      "dst": "static/images/blogs/example.webp",
      "width": 880,
      "height": 550,
      "target_bg": "#0d1214"
    }
  ]
}
"""

from __future__ import annotations

import argparse
import json
import os
import sys

import numpy as np
from PIL import Image


def hex_to_rgb(hex_str: str) -> np.ndarray:
    h = hex_str.lstrip("#")
    return np.array([int(h[i : i + 2], 16) for i in (0, 2, 4)], dtype=float)


def center_crop_to_aspect(im: Image.Image, target_w: int, target_h: int) -> Image.Image:
    sw, sh = im.size
    target_ratio = target_w / target_h
    src_ratio = sw / sh
    if abs(src_ratio - target_ratio) <= 1e-4:
        return im
    if src_ratio > target_ratio:
        nw = int(round(sh * target_ratio))
        left = (sw - nw) // 2
        return im.crop((left, 0, left + nw, sh))
    nh = int(round(sw / target_ratio))
    top = (sh - nh) // 2
    return im.crop((0, top, sw, top + nh))


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--manifest", required=True)
    p.add_argument("--strict-corners", action="store_true")
    args = p.parse_args()

    with open(args.manifest, "r", encoding="utf-8") as f:
        cfg = json.load(f)

    quality = int(cfg.get("quality", 88))
    method = int(cfg.get("method", 6))
    tol = float(cfg.get("corner_tolerance", 18))
    base_dir = cfg.get("base_dir", os.getcwd())
    warnings = 0

    print(f"{'DST':<72} {'SIZE':>10} {'BYTES':>9} {'CORNER_RGB':>16} {'MAX_Δ':>6}")
    print("-" * 119)

    for entry in cfg["plates"]:
        src = entry["src"]
        dst = entry["dst"] if os.path.isabs(entry["dst"]) else os.path.join(base_dir, entry["dst"])
        tw, th = int(entry["width"]), int(entry["height"])
        target_bg = entry.get("target_bg", "#0d1214")

        im = Image.open(src).convert("RGB")
        im = center_crop_to_aspect(im, tw, th)
        im = im.resize((tw, th), Image.Resampling.LANCZOS)

        arr = np.array(im, dtype=float)
        corners = np.concatenate(
            [
                arr[:8, :8].reshape(-1, 3),
                arr[:8, -8:].reshape(-1, 3),
                arr[-8:, :8].reshape(-1, 3),
                arr[-8:, -8:].reshape(-1, 3),
            ],
            axis=0,
        )
        med = np.median(corners, axis=0)
        delta = float(np.max(np.abs(med - hex_to_rgb(target_bg))))

        os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
        im.save(dst, "WEBP", quality=quality, method=method)
        nbytes = os.path.getsize(dst)

        flag = ""
        if delta > tol:
            warnings += 1
            flag = "  [WARN]"
        med_str = f"[{int(med[0])},{int(med[1])},{int(med[2])}]"
        print(f"{entry['dst']:<72} {tw}x{th:>4} {nbytes:>9,} {med_str:>16} {delta:>6.1f}{flag}")

    if warnings:
        print(f"\nCorner RGB warnings: {warnings} (tolerance={tol})", file=sys.stderr)
        if args.strict_corners:
            sys.exit(1)
    else:
        print(f"\nEncoded {len(cfg['plates'])} WebP plate(s) cleanly (quality={quality}, method={method}).")


if __name__ == "__main__":
    main()
