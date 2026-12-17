#!/usr/bin/env python3
"""Deeper phone-sized test: neighbors, gifts, hearts, courting, meals, decor, ruins, sheets, save and reload."""
import asyncio
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from play import serve, open_game, ev, shot, center, tap_dialog_through  # noqa: E402
from playwright.async_api import async_playwright  # noqa: E402


async def screen(page, wx, wy):
    return await ev(page, "[((%f)-cam.x)*cam.k/DPR, ((%f)-cam.y)*cam.k/DPR]" % (wx, wy))


async def click_world(page, wx, wy):
    x, y = await screen(page, wx, wy)
    await page.mouse.click(x, y)


async def settle(page, cond, timeout=12.0):
    for _ in range(int(timeout / 0.1)):
        if await ev(page, cond):
            return True
        await page.wait_for_timeout(100)
    return False


async def until_choices(page, limit=60):
    for _ in range(limit):
        if await ev(page, "$('choices').children.length") > 0:
            return True
        if not await ev(page, "dlg.open"):
            return False
        await page.locator("#dialog").click()
        await page.wait_for_timeout(70)
    return False


async def talk(page, who, pick=None, name=None):
    """Tap a neighbor, stop at the first choice list, optionally shoot it."""
    await ev(page, "cancelTasks(); closeSheet(); $('coach').classList.add('hidden'); coachQueue=[]")
    await ev(page, "cam.free=true; cam.x=G.npc.%s.x-cvs.width/cam.k/2; cam.y=G.npc.%s.y-cvs.height/cam.k/2; clampCam()" % (who, who))
    x = await ev(page, "G.npc.%s.x" % who)
    y = await ev(page, "G.npc.%s.y" % who)
    await click_world(page, x, y - 18)
    ok = await settle(page, "dlg.open")
    if not ok:
        print("  talk: no dialog with", who, await ev(page, "JSON.stringify([queue.length, P.path.length])"))
        return False
    await until_choices(page)
    if name:
        await shot(page, name)
    return True


async def main():
    srv = serve()
    url = "http://127.0.0.1:%d/test.html" % srv.server_address[1]
    errors = []
    async with async_playwright() as p:
        browser, page = await open_game(p, url, errors)
        await page.wait_for_timeout(1500)
        await page.click("#newgame")
        await page.wait_for_timeout(300)
        await page.click("#cstart")
        await settle(page, "dlg.open")
        await tap_dialog_through(page)

        # --- Juniper arrives ---
        await ev(page, "G.built.radio=true; G.builtDay.radio=0; G.day=2; G.stats.cleared=5")
        await settle(page, "dlg.open")
        await tap_dialog_through(page)
        await ev(page, "arrive('juniper')")
        await page.wait_for_timeout(600)
        await shot(page, "20_arrive")
        await tap_dialog_through(page)
        print("juniper", await ev(page, "JSON.stringify({here:G.npc.juniper.here,pts:G.npc.juniper.pts,flags:G.flags.j_hope})"))

        # talk and gift
        if await talk(page, "juniper", name="21_talk"):
            opts = await page.locator("#choices button").all_inner_texts()
            print("talk options", opts)
            await page.locator("#choices button").first.click()
            await page.wait_for_timeout(300)
            await shot(page, "22_gift")
            gives = page.locator("#sheet button", has_text="Give")
            if await gives.count():
                await gives.first.click()
                await settle(page, "dlg.open")
                await tap_dialog_through(page)
        print("after gift pts", await ev(page, "G.npc.juniper.pts"))

        # heart scenes and courting
        for lvl in (2, 4, 6):
            await ev(page, "G.npc.juniper.pts=%d" % (lvl * 100 + 5))
            if await talk(page, "juniper", name="23_hearts%d" % lvl):
                await tap_dialog_through(page, choose=0)
                await page.wait_for_timeout(200)
                if await ev(page, "!!sheetFn"):
                    await ev(page, "closeSheet()")
        print("seen", await ev(page, "JSON.stringify(G.npc.juniper.seen)"))
        await ev(page, "give('bouquet',1); G.npc.juniper.gift=0; courtWith('juniper')")
        await page.wait_for_timeout(200)
        await tap_dialog_through(page)
        print("court", await ev(page, "G.npc.juniper.court"))
        await ev(page, "G.npc.juniper.pts=830; G.day+=1")
        if await talk(page, "juniper"):
            await until_choices(page)
            await shot(page, "24_promise")
            await tap_dialog_through(page, choose=0)
            await page.wait_for_timeout(200)
            if await ev(page, "!!sheetFn"):
                await ev(page, "closeSheet()")
        print("partner", await ev(page, "G.npc.juniper.partner"))

        # --- Cal and Nettie ---
        await ev(page, "G.built.pump=true; G.builtDay.pump=0; G.built.fire=true; G.builtDay.fire=0; refreshSolid(); markAllDirty()")
        for who in ("cal", "nettie"):
            await ev(page, "arrive('%s')" % who)
            await page.wait_for_timeout(500)
            await tap_dialog_through(page)
            if await talk(page, who, name="25_%s" % who):
                await tap_dialog_through(page, choose=1)
                await page.wait_for_timeout(150)
        await ev(page, "give('bouquet',1); G.npc.nettie.gift=0; courtWith('nettie')")
        await page.wait_for_timeout(200)
        await tap_dialog_through(page)
        await ev(page, "give('bouquet',1); G.npc.cal.gift=0; G.npc.cal.pts=500; courtWith('cal')")
        await page.wait_for_timeout(200)
        await tap_dialog_through(page)
        print("cal court while partnered", await ev(page, "G.npc.cal.court"))
        await ev(page, "G.npc.cal.pts=420")
        for i in range(3):
            if await talk(page, "cal"):
                await tap_dialog_through(page, choose=1)
                await page.wait_for_timeout(150)
                if await ev(page, "!!sheetFn"):
                    await ev(page, "closeSheet()")

        # --- cook and share a meal ---
        await ev(page, "G.min=780; enterZone('street', 'home'); give('potato',3); give('bean',4); openFire()")
        await page.wait_for_timeout(200)
        await shot(page, "26_fire")
        await page.locator("#sheet button", has_text="Cook").first.click()
        await page.wait_for_timeout(150)
        await page.locator("#sheet button", has_text="Share").first.click()
        await settle(page, "dlg.open")
        await page.wait_for_timeout(900)
        await page.locator("#dialog").click()
        await page.wait_for_timeout(200)
        await shot(page, "27_meal")
        await tap_dialog_through(page)
        print("meal", await ev(page, "JSON.stringify({meals:G.stats.meals,dream:G.flags.dream,e:G.energy})"))

        # --- decor ---
        await ev(page, "G.min=200; enterZone('home', 'street'); give('wood',20); give('scrap',20); give('bloom',3); openWorkbench('decor')")
        await page.wait_for_timeout(200)
        await shot(page, "28_craft")
        await page.locator("#sheet button", has_text="Place").first.click()
        spots = await ev(page, "(function(){var pt=playerTile(),o=[];for(var dy=1;dy<7&&o.length<6;dy++)for(var dx=-4;dx<5&&o.length<6;dx++){var x=pt[0]+dx,y=pt[1]+dy,i=idx(x,y);if(farmable[i]&&!G.objs[i]&&!G.plots[i]&&!G.decor[i])o.push([x,y])}return o})()")
        await center(page, spots[0][0], spots[0][1])
        for sx, sy in spots:
            await click_world(page, (sx + 0.5) * 32, (sy + 0.5) * 32)
            await page.wait_for_timeout(100)
        await shot(page, "29_placing")
        print("placed", await ev(page, "Object.keys(G.decor).length"), "of", len(spots))
        await page.locator("#placedone").click()

        # --- ruins ---
        for ruin in ("pharmacy", "depot"):
            await ev(page, "G.min=200; G.energy=100; cancelTasks(); closeSheet(); $('coach').classList.add('hidden'); coachQueue=[]; askRuin('%s')" % ruin)
            await page.wait_for_timeout(150)
            await page.locator("#card button", has_text="Go in").click()
            await settle(page, "!!R && !fading")
            await page.wait_for_timeout(400)
            await ev(page, "$('coach').classList.add('hidden'); coachQueue=[]")
            await shot(page, "30_%s_f1" % ruin)
            for floor in (1, 2, 3):
                info = await ev(page, "JSON.stringify({floor:R.floor,crates:R.crates.length,foes:R.enemies.length,down:R.down})")
                print(ruin, info)
                tries = 0
                while await ev(page, "R && R.enemies.length") and tries < 30:
                    tries += 1
                    await ev(page, "G.hp=100; cam.free=false; snapCam()")
                    spot = await ev(page, "(function(){var e=R&&R.enemies[0];if(!e)return null;cam.free=true;cam.x=e.x-cvs.width/cam.k/2;cam.y=e.y-cvs.height/cam.k/2;clampCam();return [e.x,e.y]})()")
                    if not spot:
                        break
                    ex, ey = spot
                    await click_world(page, ex, ey - 8)
                    await page.wait_for_timeout(900)
                    if tries == 1 and floor == 2:
                        await ev(page, "cam.free=false; snapCam()")
                        await shot(page, "31_%s_fight" % ruin)
                left = await ev(page, "R ? R.enemies.length : -1")
                n = await ev(page, "R.crates.length")
                for c in range(n):
                    cx, cy = await ev(page, "[R.crates[%d].x, R.crates[%d].y]" % (c, c))
                    await ev(page, "G.hp=100; cam.free=true; cam.x=%f-cvs.width/cam.k/2; cam.y=%f-cvs.height/cam.k/2; clampCam()" % ((cx + 0.5) * 32, (cy + 0.5) * 32))
                    await click_world(page, (cx + 0.5) * 32, (cy + 0.6) * 32)
                    await settle(page, "R.crates[%d].open" % c, 7)
                    await page.wait_for_timeout(100)
                    if await ev(page, "cardOpen"):
                        await shot(page, "32_%s_quest" % ruin)
                        await page.locator("#card button").first.click()
                opened = await ev(page, "R.crates.filter(function(c){return c.open}).length")
                print("  enemies left", left, "crates opened", opened, "/", n, "bag", await ev(page, "JSON.stringify(R.bag)"))
                if floor < 3:
                    dx, dy = await ev(page, "R.down")
                    await ev(page, "G.hp=100; R.enemies.length=0; cam.free=true; cam.x=%f-cvs.width/cam.k/2; cam.y=%f-cvs.height/cam.k/2; clampCam()" % ((dx + 0.5) * 32, (dy + 0.5) * 32))
                    await click_world(page, (dx + 0.5) * 32, (dy + 0.6) * 32)
                    ok = await settle(page, "R && R.floor===%d && !fading" % (floor + 1), 9)
                    print("  went down", ok)
                    await page.wait_for_timeout(300)
            ux, uy = await ev(page, "R.up")
            await ev(page, "R.enemies.length=0; cam.free=true; cam.x=%f-cvs.width/cam.k/2; cam.y=%f-cvs.height/cam.k/2; clampCam()" % ((ux + 0.5) * 32, (uy + 0.5) * 32))
            await click_world(page, (ux + 0.5) * 32, (uy + 0.6) * 32)
            print("  left ruin", await settle(page, "!R", 9))
            await page.wait_for_timeout(700)

        # defeat
        await ev(page, "G.min=200; enterRuin('depot')")
        await settle(page, "!!R && !fading")
        await ev(page, "G.hp=1; var e=R.enemies[0]; e.x=G.rx; e.y=G.ry-10; e.awake=true; e.cd=0")
        print("defeat card", await settle(page, "cardOpen", 6), await ev(page, "$('card').innerText"))
        await shot(page, "33_defeat")
        await page.locator("#card button").first.click()

        # --- sheets ---
        await ev(page, "G.min=300; $('coach').classList.add('hidden'); coachQueue=[]")
        await page.click("#bagbtn")
        await page.locator("#sheet .slot").first.click()
        await page.wait_for_timeout(100)
        await shot(page, "34_bag")
        await page.click("#sheetx")
        await page.click("#jbtn")
        await shot(page, "35_journal")
        await page.locator("#sheet .tabs button", has_text="Neighbors").click()
        await shot(page, "36_neighbors")
        await page.click("#sheetx")
        await page.click("#menubtn")
        await shot(page, "37_menu")
        await page.click("#sheetx")
        await ev(page, "openWorkbench('build')")
        await shot(page, "38_projects")
        await page.click("#sheetx")

        # build the three shelters and the cabin, look at the homestead
        await ev(page, "give('wood',80); give('scrap',60); give('part',8); give('medkit',1); give('binder',1); give('seedjar',1); G.min=200; ['clinic','shop','shed','home'].forEach(function(k){build(k)})")
        await page.wait_for_timeout(2600)
        await tap_dialog_through(page)
        await ev(page, "enterZone('home', null); G.min=330; PIDS.forEach(function(id){var t=npcTarget(id);G.npc[id].zone=t.z;placeXY(G.npc[id],t.x,t.y)}); npcRun={}")
        await ev(page, "$('coach').classList.add('hidden'); coachQueue=[]; cancelTasks(); cam.free=true; cam.k=2; cam.x=19*TS-cvs.width/cam.k/2; cam.y=21*TS-cvs.height/cam.k/2; clampCam()")
        await page.wait_for_timeout(500)
        await shot(page, "39_homestead")
        await ev(page, "G.min=760; enterZone('street', 'home'); cancelTasks(); cam.free=true; cam.k=2; cam.x=22*TS-cvs.width/cam.k/2; cam.y=17*TS-cvs.height/cam.k/2; clampCam()")
        await page.wait_for_timeout(500)
        await shot(page, "39b_street")

        # --- save and reload ---
        before = await ev(page, "JSON.stringify({day:G.day,inv:G.inv,built:G.built,p:G.npc.juniper.partner,plots:Object.keys(G.plots).length,decor:Object.keys(G.decor).length})")
        await ev(page, "saveGame(true)")
        await page.wait_for_timeout(500)
        await page.reload()
        await page.wait_for_timeout(1500)
        await shot(page, "40_title_continue")
        vis = await page.locator("#continue").is_visible()
        print("continue visible", vis)
        if vis:
            await page.click("#continue")
            await page.wait_for_timeout(600)
            after = await ev(page, "JSON.stringify({day:G.day,inv:G.inv,built:G.built,p:G.npc.juniper.partner,plots:Object.keys(G.plots).length,decor:Object.keys(G.decor).length})")
            print("save round trip equal", before == after)
            if before != after:
                print(before)
                print(after)
        await browser.close()
    srv.shutdown()
    print("ERRORS:")
    for e in errors:
        if "ERR_TUNNEL" not in e and "ERR_FAILED" not in e:
            print(e)


asyncio.run(main())
