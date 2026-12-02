"""Build the self-contained animation page and render frames with headless Chrome.

Needs Python with Playwright, Google Chrome, and ffmpeg for the sound bed and the final encode.
The site and the server install nothing; this is a brand tool only.

Usage:
  python render.py stills 1.6 3.4 4.9 8.9 13.4 16.9   # a few PNG stills for review
  python render.py all                                 # every frame at 30 fps into frames/
"""
import base64
import os
import sys
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, "..", "..", "public", "assets")
FPS = 30
DURATION = 20.0


def data_uri(path, mime):
    with open(path, "rb") as f:
        return "data:%s;base64,%s" % (mime, base64.b64encode(f.read()).decode())


def build():
    html = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
    html = html.replace("__CINZEL__", data_uri(os.path.join(ASSETS, "fonts/cinzel.woff2"), "font/woff2"))
    html = html.replace("__TIGHT__", data_uri(os.path.join(ASSETS, "fonts/inter-tight.woff2"), "font/woff2"))
    html = html.replace("__PLEX__", data_uri(os.path.join(ASSETS, "fonts/ibm-plex-mono-500.woff2"), "font/woff2"))
    html = html.replace("__ART__", data_uri(os.path.join(ASSETS, "forge-1920.jpg"), "image/jpeg"))
    out = os.path.join(HERE, "page.html")
    with open(out, "w", encoding="utf-8") as f:
        f.write(html)
    return out


def main():
    mode = sys.argv[1]
    page_path = build()
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=True, args=["--force-color-profile=srgb", "--hide-scrollbars"])
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto("file://" + page_path)
        page.evaluate("document.fonts.ready.then(()=>true)")
        page.wait_for_function("document.getElementById('art').complete && document.fonts.status==='loaded'")
        if errors:
            print("PAGE ERRORS:", errors)
        if mode == "stills":
            os.makedirs(os.path.join(HERE, "stills"), exist_ok=True)
            for ts in sys.argv[2:]:
                t = float(ts)
                page.evaluate("t=>window.renderAt(t)", t)
                path = os.path.join(HERE, "stills", "still_%05.2f.png" % t)
                page.screenshot(path=path, type="png")
                print("still", path)
        elif mode == "all":
            n = int(round(DURATION * FPS))
            outdir = os.path.join(HERE, "frames")
            os.makedirs(outdir, exist_ok=True)
            for i in range(n):
                page.evaluate("t=>window.renderAt(t)", i / FPS)
                page.screenshot(path=os.path.join(outdir, "f%04d.png" % i), type="png")
                if i % 60 == 0:
                    print("frame", i, "/", n, flush=True)
            print("done", n)
        browser.close()
        if errors:
            print("PAGE ERRORS:", errors)


if __name__ == "__main__":
    main()
