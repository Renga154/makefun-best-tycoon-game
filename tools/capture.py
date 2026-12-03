"""Capture the screenshots named in shots.json from the running game (a dev tool; the game does not use it).

Usage: ~/workspace/tools/pw-venv/bin/python tools/capture.py [name ...]
Serves game/ with serve.ts on port 8766, opens each ?shot= scene in headless Chromium at 1280x720,
waits for window.__shotReady, and saves a JPEG of the canvas at the best quality under 256 KiB.
Console errors are printed, so a broken scene is caught here.
"""
import json
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent
SHOTS_DIR = REPO / "screenshots"
MAX_BYTES = 256 * 1024
PORT = 8766


def capture(only: set) -> list:
    scenes = json.loads((REPO / "shots.json").read_text())
    SHOTS_DIR.mkdir(exist_ok=True)
    problems = []
    server = subprocess.Popen(["node", str(REPO / "serve.ts"), "--port", str(PORT)], stdout=subprocess.DEVNULL)
    time.sleep(0.8)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            page = browser.new_page(viewport={"width": 1280, "height": 720}, device_scale_factor=1)
            page.on("console", lambda msg: problems.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: problems.append(str(err)))
            for scene in scenes:
                if only and scene["name"] not in only:
                    continue
                started = time.time()
                page.goto(f"http://localhost:{PORT}/{scene['query']}")
                page.wait_for_function("window.__shotReady === true", timeout=60000)
                shot = None
                for quality in (93, 90, 87, 84, 80, 76, 72, 68, 62):
                    shot = page.locator("#game").screenshot(type="jpeg", quality=quality)
                    if len(shot) <= MAX_BYTES:
                        break
                (SHOTS_DIR / scene["name"]).write_bytes(shot)
                print(f"{scene['name']}: {len(shot):,} bytes at q{quality}, {time.time() - started:.1f}s")
            browser.close()
    finally:
        server.terminate()
    return problems


if __name__ == "__main__":
    errors = capture(set(sys.argv[1:]))
    for error in errors:
        print("BROWSER ERROR:", error)
    sys.exit(1 if errors else 0)
