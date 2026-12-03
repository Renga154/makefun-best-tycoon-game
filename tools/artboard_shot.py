"""Screenshot the building artboard. Usage: artboard_shot.py [port] [t] [out.png]"""
import sys
from playwright.sync_api import sync_playwright

port = sys.argv[1] if len(sys.argv) > 1 else '8791'
t = sys.argv[2] if len(sys.argv) > 2 else '0.6'
out = sys.argv[3] if len(sys.argv) > 3 else '/tmp/artboard.png'

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    # optional 4th arg: zoom clip "x,y,w,h" rendered at 2x
    clip = None
    if len(sys.argv) > 4:
        cx, cy, cw, ch = (int(v) for v in sys.argv[4].split(','))
        clip = {'x': cx, 'y': cy, 'width': cw, 'height': ch}
    page = browser.new_page(viewport={'width': 1340, 'height': 900}, device_scale_factor=2 if clip else 1)
    errors = []
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{port}/tools/artboard.html?t={t}')
    page.wait_for_function("document.title === 'ready'", timeout=10000)
    if clip:
        page.screenshot(path=out, clip=clip, full_page=True)
    else:
        page.screenshot(path=out, full_page=True)
    browser.close()
    for e in errors:
        print('ERROR:', e)
    print('saved', out)
