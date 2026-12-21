#!/usr/bin/env python3
"""Camera: after an arrival, a meal or a build reveal, the camera goes back to following you."""
import asyncio
import sys

from playwright.async_api import async_playwright

sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent))
from play import serve, open_game, ev, tap_dialog_through  # noqa: E402

FAILS = []


def check(cond, msg):
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        FAILS.append(msg)


FOLLOWING = "(function(){ var t=camTarget(); return !cam.focus && Math.abs(t[0]-G.px)<1 && Math.abs(t[1]-(G.py-14))<1; })()"


async def walk_away(page):
    """move the player well away from the arrival spot and see where the camera settles"""
    await ev(page, "var p=nodePx(idx(8,34)); G.px=p[0]; G.py=p[1]; cancelTasks()")
    await page.wait_for_timeout(700)
    return await ev(page, "(function(){ var cx=cam.x+cvs.width/cam.k/2, cy=cam.y+cvs.height/cam.k/2; return [Math.round(cx), Math.round(cy), Math.round(G.px), Math.round(G.py), !!cam.focus]; })()")


async def main():
    srv = serve()
    url = "http://127.0.0.1:%d/test.html" % srv.server_address[1]
    errors = []
    async with async_playwright() as p:
        browser, page = await open_game(p, url, errors)
        await page.wait_for_timeout(600)
        await page.locator("#newgame").click()
        await page.locator("#cstart").click()
        await page.wait_for_timeout(700)
        await tap_dialog_through(page)

        for who in ["juniper", "cal"]:
            await ev(page, "closeSheet(); cancelTasks(); arrive('%s')" % who)
            await page.wait_for_timeout(500)
            check(await ev(page, "dlg.open"), "%s's arrival opens a conversation" % who)
            await tap_dialog_through(page)
            await page.wait_for_timeout(300)
            check(await ev(page, "!dlg.open && !sceneCam"), "%s's conversation ends" % who)
            check(await ev(page, FOLLOWING), "after %s moves in, the camera follows you again" % who)
            r = await walk_away(page)
            print("  camera centre", r[:2], "player", r[2:4])
            check(abs(r[0] - r[2]) < 40 and not r[4], "the camera keeps up when you walk off after %s arrives" % who)

        # a focus set while a conversation is open waits for it, then still lets go
        await ev(page, "runDialog('juniper', [S('One thing.')]); focusCam(20*TS, 20*TS); focusCam(null)")
        await tap_dialog_through(page)
        await page.wait_for_timeout(200)
        check(await ev(page, FOLLOWING), "a focus released mid-conversation stays released")

        # a build reveal whose release timer misses (a talk was open) still lets go on its own
        await ev(page, "focusCam(10*TS, 10*TS)")
        await page.wait_for_timeout(3400)
        check(await ev(page, "!cam.focus"), "a leftover focus lets go after a few seconds")

        await browser.close()
    srv.shutdown()
    print("ERRORS", errors)
    if errors:
        FAILS.append("page errors")
    print("FAILED: %d" % len(FAILS) if FAILS else "all passed")
    sys.exit(1 if FAILS else 0)


asyncio.run(main())
