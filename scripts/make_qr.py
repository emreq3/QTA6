"""QR codes for the published game: one for the game, one for the Quick Demo (deep link #/demo).

Writes frontend/public/brand/qr-game.{svg,png} and qr-demo.{svg,png}, then DECODES every file again and fails unless it decodes to exactly the expected URL.
SVG files are rasterised first (Playwright's Chromium via frontend/scripts/render_svg.cjs), because an SVG cannot be decoded as it is.

Needs: segno, zxing-cpp, pillow (not part of the game's runtime; only for regenerating the codes).
    python -m venv /tmp/qrenv && /tmp/qrenv/bin/pip install segno zxing-cpp pillow && /tmp/qrenv/bin/python scripts/make_qr.py
"""
from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

import segno
import zxingcpp
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "frontend" / "public" / "brand"
GAME_URL = "https://emreq3.github.io/QTA6/"
CODES = {"qr-game": (GAME_URL, "Play QTA6 — Quantum City"), "qr-demo": (GAME_URL + "#/demo", "Quick Demo of QTA6 — Quantum City")}
DARK, LIGHT = "#1b1340", "#ffffff"


def decode(png: Path) -> list[str]:
    img = Image.open(png).convert("RGB")
    return [r.text for r in zxingcpp.read_barcodes(img)]


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    report = {"expected": {}, "decoded": {}, "ok": True}
    for name, (url, title) in CODES.items():
        qr = segno.make(url, error="m", micro=False)
        qr.save(OUT / f"{name}.svg", scale=10, border=4, dark=DARK, light=LIGHT, title=title, desc=url, xmldecl=False)
        qr.save(OUT / f"{name}.png", scale=12, border=4, dark=DARK, light=LIGHT)
        report["expected"][name] = url
    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        svgs = [str(OUT / f"{n}.svg") for n in CODES]
        subprocess.run(["node", str(ROOT / "frontend" / "scripts" / "render_svg.cjs"), str(tmp_dir), *svgs], check=True, cwd=ROOT / "frontend")
        for name, (url, _) in CODES.items():
            for kind, path in (("png", OUT / f"{name}.png"), ("svg", tmp_dir / f"{name}.png")):
                got = decode(path)
                report["decoded"][f"{name}.{kind}"] = got
                if got != [url]:
                    report["ok"] = False
    (ROOT / "results" / "deployment" / "qr_verification.json").write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    for k, v in report["decoded"].items():
        print(("OK  " if v == [report["expected"][k.split(".")[0]]] else "FAIL"), k, "->", v)
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
