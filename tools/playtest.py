"""Play the real game with mouse and keyboard in headless Chromium (a dev tool; the game does not use it).

Usage: ~/workspace/tools/pw-venv/bin/python tools/playtest.py
Starts a charter from the title, builds a Fish Stall and a Net Shed by clicking plots, opens each panel
tab, inspects and upgrades a building, opens help, runs the clock at top speed, and saves a frame of
each step to /tmp/saltmark-*.png. Prints every console error; exits 1 if there were any.
"""
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent
PORT = 8767

# Slot centres in logical pixels: x = 38 + col * 100 + 50; terrace front edges step 86 px up from 596.
def plot(row: int, col: int) -> tuple:
    return (38 + col * 100 + 50, 596 - row * 86 - 30)


def main() -> int:
    errors = []
    server = subprocess.Popen(["node", str(REPO / "serve.ts"), "--port", str(PORT)], stdout=subprocess.DEVNULL)
    time.sleep(0.8)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            page = browser.new_page(viewport={"width": 1280, "height": 720})
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(f"http://localhost:{PORT}/")
            page.wait_for_timeout(1500)
            page.screenshot(path="/tmp/saltmark-1-title.png")
            page.keyboard.press("Enter")
            page.wait_for_timeout(300)
            # The stall tool is chosen at the start; build it on the Net Row, then a Net Shed on the Low Quay.
            page.mouse.click(*plot(2, 3))
            page.keyboard.press("1")
            page.mouse.click(*plot(1, 1))
            page.keyboard.press("4")
            page.mouse.click(*plot(3, 3))
            page.wait_for_timeout(300)
            page.screenshot(path="/tmp/saltmark-2-built.png")
            page.keyboard.press("]")
            page.keyboard.press("]")
            page.wait_for_timeout(6000)
            page.screenshot(path="/tmp/saltmark-3-running.png")
            page.mouse.click(*plot(2, 3))
            page.keyboard.press("h")
            page.keyboard.press("u")
            page.wait_for_timeout(300)
            page.screenshot(path="/tmp/saltmark-4-inspect.png")
            for tab, key in (("market", "m"), ("hands", "k"), ("ledger", "l")):
                page.keyboard.press(key)
                page.wait_for_timeout(400)
                page.screenshot(path=f"/tmp/saltmark-5-{tab}.png")
            page.keyboard.press("?")
            page.wait_for_timeout(300)
            page.screenshot(path="/tmp/saltmark-6-help.png")
            page.keyboard.press("Escape")
            page.keyboard.press("]")
            page.wait_for_timeout(15000)
            page.screenshot(path="/tmp/saltmark-7-later.png")
            browser.close()
    finally:
        server.terminate()
    for e in errors:
        print("BROWSER ERROR:", e)
    print("ok" if not errors else f"{len(errors)} errors")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
