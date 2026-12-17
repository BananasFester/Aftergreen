#!/usr/bin/env python3
"""Phone-sized smoke test: serve dist/, play through the opening with taps, save screenshots."""
import asyncio
import functools
import http.server
import json
import os
import pathlib
import sys
import threading

from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = ROOT / "tests" / "shots"
SHOTS.mkdir(exist_ok=True)


def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT / "dist"))

    class Quiet(handler.func):
        def log_message(self, *a):
            pass

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT / "dist")))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


async def launch(p, **kw):
    """Playwright's Chromium, or your installed Chrome. CHROME_PATH picks a specific binary."""
    path = os.environ.get("CHROME_PATH")
    if path:
        return await p.chromium.launch(executable_path=path, **kw)
    try:
        return await p.chromium.launch(**kw)
    except Exception:
        return await p.chromium.launch(channel="chrome", **kw)


async def open_game(p, url, errors):
    browser = await launch(p, args=["--autoplay-policy=no-user-gesture-required"])
    ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=3, has_touch=True, is_mobile=True)
    page = await ctx.new_page()
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e) + "\n" + (e.stack or "")))
    page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" and "favicon" not in m.text and "404" not in m.text else None)
    await page.route("**/fonts.g*", lambda r: r.abort())
    await page.goto(url)
    return browser, page


async def ev(page, code):
    return await page.evaluate("c => window.__t.ev(c)", code)


async def shot(page, name):
    await page.screenshot(path=str(SHOTS / (name + ".png")), scale="css")


async def center(page, x, y):
    await ev(page, "cam.free=true; cam.x=%f*TS-cvs.width/cam.k/2; cam.y=%f*TS-cvs.height/cam.k/2; clampCam()" % (x, y))


async def tap_tile(page, x, y, dy=0.5):
    await center(page, x + 0.5, y + 0.5)
    pos = await ev(page, "(function(){return [((%f+0.5)*TS-cam.x)*cam.k/DPR, ((%f+%f)*TS-cam.y)*cam.k/DPR]})()" % (x, y, dy))
    await page.mouse.click(pos[0], pos[1])


async def tap_dialog_through(page, choose=0, limit=60):
    for _ in range(limit):
        if not await ev(page, "dlg.open"):
            return
        n = await ev(page, "$('choices').children.length")
        if n:
            await page.locator("#choices button").nth(min(choose, n - 1)).click()
        else:
            await page.locator("#dialog").click()
        await page.wait_for_timeout(60)


async def main():
    srv = serve()
    url = "http://127.0.0.1:%d/test.html" % srv.server_address[1]
    errors = []
    async with async_playwright() as p:
        browser, page = await open_game(p, url, errors)
        await page.wait_for_timeout(2600)
        await shot(page, "01_title")
        await page.click("#newgame")
        await page.wait_for_timeout(500)
        await shot(page, "02_creator")
        await page.click("#cstart")
        await page.wait_for_timeout(1400)
        await shot(page, "03_intro")
        await tap_dialog_through(page)
        await page.wait_for_timeout(600)
        await shot(page, "04_start")
        print("state", await ev(page, "JSON.stringify({day:G.day,green:G.green,farm:farmCount,pt:playerTile(),k:cam.k,dpr:DPR})"))
        # clear the debris nearest the shack
        for tx, ty in [(14, 20), (19, 20), (13, 22), (20, 22)]:
            await tap_tile(page, tx, ty)
            await page.wait_for_timeout(4300)
        await shot(page, "05_cleared")
        print("after clearing", await ev(page, "JSON.stringify({c:G.stats.cleared,inv:G.inv,e:G.energy,goal:G.goal,dog:!!G.dog,dlg:dlg.open})"))
        await tap_dialog_through(page)
        # choose seeds and drag a row
        await page.click("#tools button[data-tool=seed]")
        await ev(page, "G.px=20.5*TS; G.py=27*TS+22; snapCam()")
        await page.wait_for_timeout(200)
        await center(page, 20.5, 28.5)
        a = await ev(page, "[(17.5*TS-cam.x)*cam.k/DPR,(28.5*TS-cam.y)*cam.k/DPR]")
        b = await ev(page, "[(23.5*TS-cam.x)*cam.k/DPR,(28.5*TS-cam.y)*cam.k/DPR]")
        await page.mouse.move(a[0], a[1])
        await page.mouse.down()
        await page.mouse.move(b[0], b[1], steps=14)
        await page.mouse.up()
        await page.wait_for_timeout(5500)
        await shot(page, "06_planted")
        print("planted", await ev(page, "JSON.stringify({p:G.stats.planted,e:G.energy,q:queue.length,seed:G.inv.s_mustard})"))
        await page.click("#tools button[data-tool=water]")
        await center(page, 20.5, 28.5)
        a = await ev(page, "[(17.5*TS-cam.x)*cam.k/DPR,(28.5*TS-cam.y)*cam.k/DPR]")
        b = await ev(page, "[(23.5*TS-cam.x)*cam.k/DPR,(28.5*TS-cam.y)*cam.k/DPR]")
        await page.mouse.move(a[0], a[1])
        await page.mouse.down()
        await page.mouse.move(b[0], b[1], steps=14)
        await page.mouse.up()
        print("water queue", await ev(page, "JSON.stringify(queue.map(q=>q.kind+':'+q.tx+','+q.ty))"), await ev(page, "G.tool"), a, b)
        await page.wait_for_timeout(5000)
        await shot(page, "07_watered")
        print("watered", await ev(page, "JSON.stringify({w:G.stats.watered,can:G.can,goal:G.goal})"))
        # radio via workbench
        await ev(page, "G.inv.scrap=Math.max(G.inv.scrap||0,4); openWorkbench('build')")
        await page.wait_for_timeout(300)
        await shot(page, "08_workbench")
        await page.locator("#sheetbody button:has-text('Build')").first.click()
        await page.wait_for_timeout(1800)
        await shot(page, "09_radio")
        await tap_dialog_through(page)
        await page.wait_for_timeout(300)
        # sleep
        await ev(page, "askSleep()")
        await page.wait_for_timeout(200)
        await page.locator("#card button:has-text('Sleep')").click()
        await page.wait_for_timeout(1600)
        await shot(page, "10_night")
        await page.locator("#card button:has-text('Get up')").click()
        await page.wait_for_timeout(600)
        await shot(page, "10b_cabin")
        # walk out of the cabin door
        await tap_tile(page, 5, 7)
        await page.wait_for_timeout(3200)
        await shot(page, "11_juniper")
        await tap_dialog_through(page)
        await page.wait_for_timeout(500)
        await shot(page, "12_day2")
        print("day2", await ev(page, "JSON.stringify({day:G.day,w:G.weather,green:G.green,j:G.npc.juniper,goal:G.goal,save:!!localStorage.getItem('aftergreen-save-v1')})"))
        await browser.close()
    srv.shutdown()
    print("ERRORS:" if errors else "no errors")
    for e in errors[:20]:
        print(e)


if __name__ == "__main__":
    asyncio.run(main())
