"""Render this post card (template.html with font placeholders) to PNG with headless Chrome.

Needs Python Playwright and Google Chrome.
Usage: python render_card.py template.html forge-log-0.png 1080 1350 2
"""
import base64
import os
import sys
import tempfile
from playwright.sync_api import sync_playwright

ASSETS = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "public", "assets"))


def data_uri(path, mime):
    with open(path, "rb") as f:
        return "data:%s;base64,%s" % (mime, base64.b64encode(f.read()).decode())


def main():
    tpl, out = sys.argv[1], sys.argv[2]
    w = int(sys.argv[3]) if len(sys.argv) > 3 else 1080
    h = int(sys.argv[4]) if len(sys.argv) > 4 else 1350
    scale = float(sys.argv[5]) if len(sys.argv) > 5 else 2
    html = open(tpl, encoding="utf-8").read()
    html = html.replace("__CINZEL__", data_uri(os.path.join(ASSETS, "fonts/cinzel.woff2"), "font/woff2"))
    html = html.replace("__TIGHT__", data_uri(os.path.join(ASSETS, "fonts/inter-tight.woff2"), "font/woff2"))
    html = html.replace("__PLEX__", data_uri(os.path.join(ASSETS, "fonts/ibm-plex-mono-500.woff2"), "font/woff2"))
    page_path = os.path.join(tempfile.mkdtemp(prefix="card-"), "page.html")
    with open(page_path, "w", encoding="utf-8") as f:
        f.write(html)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=True, args=["--force-color-profile=srgb", "--hide-scrollbars"])
        page = browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=scale)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto("file://" + page_path)
        page.wait_for_function("document.fonts.status==='loaded'")
        overflow = page.evaluate("""() => {
            const wrap = document.querySelector('.wrap');
            if (!wrap) return null;
            return {scrollH: wrap.scrollHeight, clientH: wrap.clientHeight};
        }""")
        page.screenshot(path=out, type="png")
        browser.close()
    print("rendered", out, "overflow-check", overflow, "errors", errors)


if __name__ == "__main__":
    main()
