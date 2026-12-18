#!/usr/bin/env python3
"""Render the app icons from assets/app/icon.svg into the PNG sizes phones ask for.
   python3 tools/icons.py
   Needs Playwright for Python and a Chromium (see README); CHROME_PATH picks a specific browser.
   The PNGs are committed, so the build and the Pages deploy never run this. Run it again only after
   changing icon.svg."""
import asyncio
import os
import pathlib

from playwright.async_api import async_playwright

APP = pathlib.Path(__file__).resolve().parent.parent / "assets" / "app"
SIZES = {"icon-192.png": 192, "icon-512.png": 512, "apple-touch-icon.png": 180, "favicon-32.png": 32}


async def main():
    svg = (APP / "icon.svg").read_text(encoding="utf-8")
    async with async_playwright() as p:
        path = os.environ.get("CHROME_PATH")
        try:
            b = await p.chromium.launch(executable_path=path or None)
        except Exception:
            b = await p.chromium.launch(channel="chrome")
        for name, px in SIZES.items():
            page = await b.new_page(viewport={"width": px, "height": px})
            # only the root <svg> size: the sky <rect> carries the same attributes
            sized = svg.replace('width="512" height="512"', 'width="%d" height="%d"' % (px, px), 1)
            await page.set_content('<html><body style="margin:0">' + sized + "</body></html>")
            await page.screenshot(path=str(APP / name), clip={"x": 0, "y": 0, "width": px, "height": px})
            await page.close()
            print("wrote assets/app/" + name)
        await b.close()

asyncio.run(main())
