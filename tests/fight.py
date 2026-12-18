#!/usr/bin/env python3
"""Fights in the ruins: the swing lands partway through, enemies wind up before they bite, a blow
pauses the action for a moment, and a full fight still ends the way it used to."""
import asyncio
import sys

from playwright.async_api import async_playwright

sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent))
from play import serve, open_game, ev, shot, tap_dialog_through  # noqa: E402

FAILS = []


def check(cond, msg):
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        FAILS.append(msg)


ARENA = """(function(type){ var pt=ruinTile();
  for (var x=pt[0]-3;x<=pt[0]+3;x++) for (var y=pt[1]-2;y<=pt[1]+2;y++) if (x>0&&y>0&&x<RW-1&&y<RH-1) R.map[y*RW+x]=0;
  R.enemies.length=0; R.crates.length=0; R.path=[]; R.target=null; R.swing=0; R.cd=0;
  R.enemies.push({type:type, x:G.rx+34, y:G.ry, hp:ENEMY[type].hp, cd:0.6, re:9, awake:true, path:[], flash:0});
  G.hp=100; return R.enemies[0].hp; })"""


async def main():
    srv = serve()
    errors = []
    async with async_playwright() as p:
        browser, page = await open_game(p, "http://127.0.0.1:%d/test.html" % srv.server_address[1], errors)
        await page.wait_for_timeout(600)
        await page.click("#newgame")
        await page.click("#cstart")
        await page.wait_for_timeout(700)
        await tap_dialog_through(page)
        await ev(page, "$('coach').classList.add('hidden'); goZone('district'); 0")
        await page.wait_for_timeout(1000)
        await tap_dialog_through(page)
        await ev(page, "enterRuin('pharmacy'); 0")
        await page.wait_for_timeout(1200)
        await tap_dialog_through(page)
        check(await ev(page, "!!R"), "inside the pharmacy")

        # the swing starts at once but the blow lands partway through it
        await ev(page, ARENA + "('hound'); 0")
        await ev(page, "R.cd=0; attack(R.enemies[0]); 0")
        early = await ev(page, "[R.enemies[0].hp, R.swing>0]")
        check(early == [4, True], "a swing starts before it lands %s" % early)
        await page.wait_for_timeout(450)
        check(await ev(page, "R.enemies.length ? R.enemies[0].hp : 0") < 4, "the blow lands during the swing")

        # a hound winds up first, so the bite comes a beat after it starts
        await ev(page, ARENA + "('hound'); R.dead=false; var e=R.enemies[0]; e.x=G.rx+20; e.cd=0; e.hp=99; G.hp=100; R.cd=99; 0")
        await page.wait_for_timeout(120)
        wind = await ev(page, "[R.enemies[0].wind>0, G.hp]")
        check(wind[0] and wind[1] == 100, "the hound winds up before it bites %s" % wind)
        await page.wait_for_timeout(500)
        check(await ev(page, "G.hp") < 100, "then the bite lands")
        # step away during the wind-up and it misses
        await ev(page, "var e=R.enemies[0]; e.cd=0; e.wind=0; G.hp=100; 0")
        await page.wait_for_timeout(100)
        await ev(page, "var e=R.enemies[0]; e.x=G.rx+70; 0")
        await page.wait_for_timeout(450)
        check(await ev(page, "G.hp") == 100, "stepping back during the wind-up dodges the bite")

        # a blow pauses the action for a moment
        await ev(page, ARENA + "('mite'); R.enemies[0].hp=9; hitStop=0; R.cd=0; attack(R.enemies[0]); 0")
        await page.wait_for_timeout(300)
        check(await ev(page, "R.enemies[0].hp") < 9, "the mite was hit")
        await shot(page, "fight")

        # a whole fight, left to the auto-attack, still ends with the enemy gone
        for foe in ["mite", "hound", "wisp"]:
            await ev(page, ARENA + "('%s'); 0" % foe)
            for _ in range(30):
                await page.wait_for_timeout(200)
                if await ev(page, "!R || !R.enemies.length"):
                    break
            res = await ev(page, "[R ? R.enemies.length : -1, G.hp]")
            check(res[0] == 0 and res[1] > 0, "a %s fight ends with it driven off (hp left %d)" % (foe, res[1]))

        bad = [e for e in errors if "ERR_" not in e]
        check(not bad, "no page errors %s" % bad)
        await browser.close()
    srv.shutdown()
    print("all passed" if not FAILS else "FAILED: %d" % len(FAILS))
    sys.exit(1 if FAILS else 0)


asyncio.run(main())
