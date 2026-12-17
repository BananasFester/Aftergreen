#!/usr/bin/env python3
"""Do taps place fences reliably? Tap a block of open ground and compare."""
import asyncio
import json
import pathlib
import sys

from playwright.async_api import async_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from play import serve, ev, shot, tap_dialog_through, open_game, center, tap_tile  # noqa: E402


async def main():
    srv = serve()
    errors = []
    async with async_playwright() as p:
        browser, page = await open_game(p, "http://127.0.0.1:%d/test.html" % srv.server_address[1], errors)
        await page.wait_for_timeout(1200)
        await page.click("#newgame")
        await page.click("#cstart")
        await page.wait_for_timeout(1400)
        await tap_dialog_through(page)
        await page.wait_for_timeout(500)
        await ev(page, "G.inv.wood=200; G.inv.scrap=200; $('coach').classList.add('hidden'); coachQueue=[]; startPlacing('fence'); 0")
        spots = json.loads(await ev(page, "JSON.stringify((function(){var o=[];for(var y=28;y<34&&o.length<12;y++)for(var x=14;x<20&&o.length<12;x++){var i=idx(x,y);if(farmable[i]&&!G.objs[i]&&!G.plots[i]&&!G.decor[i])o.push([x,y])}return o})())"))
        for x, y in spots:
            await tap_tile(page, x, y)
            await page.wait_for_timeout(150)
        got = await ev(page, "Object.keys(G.decor).length")
        print("tapped", len(spots), "open tiles, placed", got)
        await shot(page, "place")
        x, y = spots[0]
        await tap_tile(page, x, y)
        await page.wait_for_timeout(150)
        print("tap again takes it back:", await ev(page, "Object.keys(G.decor).length") == got - 1)
        print("errors", [e for e in errors if "ERR_" not in e])
        await browser.close()
    srv.shutdown()


asyncio.run(main())
