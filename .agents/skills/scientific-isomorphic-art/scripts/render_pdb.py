#!/usr/bin/env python3
"""Headless PyMOL renderer for Isomorphic Mineral base plates.

Run via:
  /home/gnava/conda/bin/pymol -cq .agents/skills/scientific-isomorphic-art/scripts/render_pdb.py -- \
    --pdb 1GNG --out /tmp/renders/base/0009-boltz.png \
    --width 1200 --height 900 --bg 0d1214 \
    --chains A:teal,B:coral --ligands chartreuse --zoom-buffer 9.0
"""

from __future__ import annotations

import argparse
import os
import sys
import urllib.request

PALETTE = {
    "alabaster": [0.92, 0.94, 0.94],
    "teal": [0.16, 0.77, 0.74],
    "deep_teal": [0.04, 0.43, 0.42],
    "coral": [0.94, 0.36, 0.57],
    "peach": [0.96, 0.64, 0.52],
    "chartreuse": [0.86, 0.91, 0.40],
}


def hex_to_rgb_list(hex_str: str) -> list[float]:
    h = hex_str.lstrip("#")
    return [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]


def parse_args() -> argparse.Namespace:
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = argv[1:]
    p = argparse.ArgumentParser()
    p.add_argument("--pdb", required=True, help="4-character RCSB PDB ID")
    p.add_argument("--cif-dir", default="/tmp/spotlight-pdb-cache")
    p.add_argument("--out", required=True)
    p.add_argument("--width", type=int, default=1200)
    p.add_argument("--height", type=int, default=900)
    p.add_argument("--bg", default="0d1214")
    p.add_argument(
        "--chains",
        default="",
        help="Comma-separated chain:color_key pairs (e.g. A:teal,B:alabaster,C:coral)",
    )
    p.add_argument("--ligands", default="chartreuse")
    p.add_argument("--na-color", default="coral", help="Nucleic acid ribbon color")
    p.add_argument("--surface-chains", default="", help="Comma-separated chains to show surface on")
    p.add_argument("--cartoon-chains", default="", help="Comma-separated chains to show cartoon on")
    p.add_argument("--rotate", default="", help="Optional rotations e.g. y:18,x:-12,z:20")
    p.add_argument("--zoom-buffer", type=float, default=8.0)
    p.add_argument("--transparency", type=float, default=0.18)
    p.add_argument("--ray", action="store_true")
    p.add_argument("--dpi", type=int, default=200)
    args, _unknown = p.parse_known_args(argv)
    return args


def download_cif(pdb_id: str, cache_dir: str) -> str:
    os.makedirs(cache_dir, exist_ok=True)
    pid = pdb_id.upper()
    path = os.path.join(cache_dir, f"{pid}.cif")
    if not os.path.exists(path) or os.path.getsize(path) < 1024:
        url = f"https://files.rcsb.org/download/{pid}.cif"
        req = urllib.request.Request(url, headers={"User-Agent": "scientific-isomorphic-art/1.0"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = resp.read()
        with open(path, "wb") as f:
            f.write(data)
    return path


def main() -> None:
    from pymol import cmd

    args = parse_args()
    cif_path = download_cif(args.pdb, args.cif_dir)
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)

    cmd.reinitialize()
    cmd.load(cif_path, "mol")
    cmd.remove("solvent")
    cmd.remove("elem H")
    cmd.hide("everything", "all")

    for name, rgb in PALETTE.items():
        cmd.set_color(f"iso_{name}", rgb)
    cmd.set_color("iso_bg", hex_to_rgb_list(args.bg))
    cmd.bg_color("iso_bg")

    # Lighting tuned for soft frosted subsurface feel
    cmd.set("ray_opaque_background", 1)
    cmd.set("antialias", 2)
    cmd.set("ambient", 0.36)
    cmd.set("direct", 0.55)
    cmd.set("reflect", 0.18)
    cmd.set("specular", 0.18)
    cmd.set("shininess", 24)
    cmd.set("ray_shadow", 0)
    cmd.set("surface_quality", 1)
    cmd.set("cartoon_fancy_helices", 1)
    cmd.set("cartoon_smooth_loops", 1)
    cmd.set("cartoon_ring_mode", 3)
    cmd.set("transparency", args.transparency)
    cmd.set("depth_cue", 0)

    chains = sorted(cmd.get_chains("mol"))
    chain_colors: dict[str, str] = {}
    if args.chains:
        for item in args.chains.split(","):
            if ":" in item:
                ch, ck = item.split(":", 1)
                chain_colors[ch.strip()] = ck.strip()
    else:
        defaults = ["teal", "alabaster", "coral", "peach"]
        for i, ch in enumerate(chains):
            chain_colors[ch] = defaults[i % len(defaults)]

    surf_set = {c.strip() for c in args.surface_chains.split(",") if c.strip()}
    cart_set = {c.strip() for c in args.cartoon_chains.split(",") if c.strip()}

    for ch in chains:
        sel = f"mol and chain {ch} and polymer"
        if cmd.count_atoms(sel) == 0:
            continue
        ck = chain_colors.get(ch, "alabaster")
        color_name = f"iso_{ck}" if ck in PALETTE else ck
        is_na = cmd.count_atoms(f"({sel}) and (resn DA+DT+DG+DC+A+U+G+C)") > 0
        if is_na:
            cmd.show("cartoon", sel)
            cmd.color(f"iso_{args.na_color}", sel)
        else:
            if not surf_set and not cart_set:
                cmd.show("surface", sel)
                cmd.show("cartoon", sel)
            else:
                if ch in surf_set:
                    cmd.show("surface", sel)
                if ch in cart_set:
                    cmd.show("cartoon", sel)
            cmd.color(color_name, sel)

    # Ligands (organic small molecules)
    if args.ligands and args.ligands.lower() != "none":
        lig_sel = "mol and organic and not resn GOL+EDO+PEG+SO4+PO4+ACT+DMS+CL+NA+MG+ZN+CA+K"
        if cmd.count_atoms(lig_sel) > 0:
            cmd.show("spheres", lig_sel)
            cmd.set("sphere_scale", 0.52, lig_sel)
            cmd.color(f"iso_{args.ligands}", lig_sel)

    cmd.orient("mol")
    if args.rotate:
        for rot in args.rotate.split(","):
            if ":" in rot:
                axis, deg = rot.split(":", 1)
                cmd.turn(axis.strip(), float(deg.strip()))
    cmd.zoom("mol", buffer=args.zoom_buffer, complete=1)

    if args.ray:
        cmd.ray(args.width, args.height)
    cmd.png(args.out, width=args.width, height=args.height, dpi=args.dpi, ray=1 if args.ray else 0)
    print(f"Rendered PDB {args.pdb.upper()} (chains={chains}) -> {args.out} ({args.width}x{args.height})")


if __name__ in ("__main__", "pymol"):
    main()
