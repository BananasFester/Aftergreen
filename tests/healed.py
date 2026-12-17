#!/usr/bin/env python3
"""Screenshot the homestead after the bot has farmed for a while, to judge how the healed land looks."""
import asyncio, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from play import serve, open_game, ev, shot, tap_dialog_through
from balance import BOT
from playwright.async_api import async_playwright

async def main():
    srv = serve()
    errors = []
    async with async_playwright() as p:
        browser, page = await open_game(p, "http://127.0.0.1:%d/test.html" % srv.server_address[1], errors)
        await page.wait_for_timeout(1200)
        await page.click("#newgame")
        await page.wait_for_timeout(200)
        await page.click("#cstart")
        await page.wait_for_timeout(900)
        await tap_dialog_through(page)
        for days in (12, 40):
            await ev(page, BOT + "(%d, 0.6, 8)" % days)
            await ev(page, "G.built={radio:true,fire:true,pump:true,home:true}; G.npc.juniper.here=true; G.dog={x:0,y:0}; placeAt(G.dog,21,26); ['juniper'].forEach(function(id){placeAt(G.npc[id],23,28)}); G.stats.cleared=20; G.goal=10; G.min=240; G.weather='clear'; refreshSolid(); updateGreen(); markAllDirty(); chunks=[]; startGame(false); $('toasts').textContent=''; coachQueue=[]; $('coach').classList.add('hidden')")
            for k, name in ((4, "a"), (2, "b")):
                await ev(page, "cam.k=%d; cam.free=true; cam.x=20*TS-cvs.width/cam.k/2; cam.y=29*TS-cvs.height/cam.k/2; clampCam()" % k)
                await page.wait_for_timeout(700)
                await ev(page, "$('toasts').textContent=''")
                await shot(page, "50_healed%d_%s" % (days, name))
            print(days, await ev(page, "G.green"))
        # night and weather looks
        await ev(page, "G.min=900; cam.k=4; cam.free=true; cam.x=20*TS-cvs.width/cam.k/2; cam.y=28*TS-cvs.height/cam.k/2; clampCam(); G.decor[idx(18,27)]='lamp'; G.decor[idx(23,26)]='lamp'; markAllDirty()")
        await page.wait_for_timeout(700)
        await shot(page, "51_night")
        for w in ("rain", "dust", "acid"):
            await ev(page, "G.min=300; G.weather='%s'; hudLast=''" % w)
            await page.wait_for_timeout(800)
            await shot(page, "52_%s" % w)
        await browser.close()
    srv.shutdown()
    print([e for e in errors if "ERR_" not in e])

asyncio.run(main())
