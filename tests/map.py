#!/usr/bin/env python3
"""The map: Walt's spots sit somewhere you can reach, the map fills in as you walk, the
travel button walks you to a place, finding spots pays out, Nettie knows the hand, and it
all survives a save and an old save."""
import asyncio
import json
import sys

from playwright.async_api import async_playwright

sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent))
from play import serve, open_game, ev, shot, tap_dialog_through  # noqa: E402

FAILS = []


def check(cond, msg):
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        FAILS.append(msg)


async def close_card(page):
    await ev(page, "(function(){ if (cardOpen) { var b=document.querySelector('#card button.go')||document.querySelector('#card button'); if (b) b.click(); } })()")


async def go(page, zone):
    await ev(page, "closeSheet(); goZone('%s')" % zone)
    await page.wait_for_timeout(900)
    await tap_dialog_through(page)
    return await ev(page, "Z")


async def map_shot(page, name):
    await ev(page, "openMap(); 0")
    await page.wait_for_timeout(250)
    await shot(page, name)
    await ev(page, "closeSheet(); 0")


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
        await ev(page, "$('coach').classList.add('hidden'); coachQueue=[]; 0")

        # every spot stands on open ground, clear of other things, and can be walked up to
        # the oak is over the creek: it needs the footbridge, like the fishing rock
        bad = await ev(page, """(function(){ var out=[], prev=Z; G.built.bridge=1; delete ZT.creek; MARKS.forEach(function(m){ useZone(m.z);
            var s=STRUCTS.filter(function(q){return q.mark===m.id})[0];
            for (var x=m.x;x<m.x+(m.w||1);x++){ var t=terrain[idx(x,m.y)]; if(t!==0&&t!==8) out.push(m.id+' terrain '+t); }
            STRUCTS.forEach(function(q){ if(q!==s && m.x<q.x+q.w && m.x+(m.w||1)>q.x && m.y<q.y+q.h && m.y+1>q.y) out.push(m.id+' overlaps '+q.id); });
            ZONE.links.forEach(function(l){ if(Math.abs(l.at[0]-m.x)<=1&&Math.abs(l.at[1]-m.y)<=1) out.push(m.id+' blocks a door'); });
            var goals=reachTiles(s.x,s.y,s.w,s.h,false), a=ZONE.start;
            if(!goals.length||!findPath(a[0],a[1],goals)) out.push(m.id+' unreachable'); });
            G.built.bridge=0; delete ZT.creek; useZone(prev); return out; })()""")
        check(not bad, "every spot is on open ground and reachable %s" % bad)

        # the map opens at the start, roads drawn, unknown places shaded
        await map_shot(page, "m_map_start")
        first = await ev(page, "openMap(); var t=$('sheetbody').textContent; closeSheet(); t")
        check("signed W." in first and "North road" not in first, "first open explains where the map came from")
        await ev(page, "openMap(); 0")
        sel = await ev(page, "(function(){ var cv=$('mapcv'), r=cv.getBoundingClientRect(), L=mapLayout(), k=r.width/L.W, o=L.district;"
                       " return [r.left+(o[0]+ZONES.district.w/2)*k, r.top+(o[1]+ZONES.district.h/2)*k]; })()")
        await page.mouse.click(sel[0], sel[1])
        await page.wait_for_timeout(150)
        panel = await ev(page, "document.querySelector('.row.mapsel').textContent")
        check(await ev(page, "mapSel") == "district" and "north road" in panel.lower(), "tapping the north of the map picks the north road (%s)" % panel[:60])
        await ev(page, "closeSheet(); 0")

        # head there: walk from the shack to the Old District without touching anything
        await ev(page, "G.min=60; startTravel('district'); 0")
        for _ in range(60):
            await page.wait_for_timeout(500)
            await tap_dialog_through(page)
            if await ev(page, "Z") == "district" and await ev(page, "!travel"):
                break
        await page.wait_for_timeout(500)
        check(await ev(page, "Z") == "district", "Head there walks you to the Old District")
        share = await ev(page, "seenShare('district')")
        check(0 < share < 100, "arriving reveals part of the district map (%d%%)" % share)
        await page.wait_for_timeout(400)
        await map_shot(page, "m_map_district")

        # a tap on the ground stops the walk
        await ev(page, "startTravel('post'); 0")
        await page.wait_for_timeout(300)
        await ev(page, "tapAt(G.px+TS*2, G.py); 0")
        check(await ev(page, "travel===null"), "tapping the ground cancels the walk")

        # each spot: walk there, look, find it
        found = []
        for mid in ["mural", "chalk", "oak", "tin", "stone"]:
            z = await ev(page, "MARK_BY['%s'].z" % mid)
            if await ev(page, "Z") != z:
                await go(page, z)
            await ev(page, "(function(){ var m=MARK_BY['%s']; placeXY(G, m.x, m.y+2); cam.focus=null; snapCam(); })()" % mid)
            await page.wait_for_timeout(300)
            await shot(page, "m_spot_%s_before" % mid)
            await ev(page, "G.energy=100; cancelTasks(); queue.push({kind:'use', s: STRUCTS.filter(function(q){return q.mark==='%s'})[0]}); 0" % mid)
            await page.wait_for_timeout(1500)
            card = await ev(page, "cardOpen ? $('card').textContent : ''")
            await shot(page, "m_spot_%s_card" % mid)
            await close_card(page)
            await page.wait_for_timeout(200)
            if await ev(page, "markHere('%s')" % mid):
                found.append(mid)
            print("   ", mid, card[:70])
        check(found == ["mural", "chalk", "oak", "tin", "stone"], "every spot can be found (%s)" % found)
        inv = await ev(page, "[count('musicbox'), count('coffee'), count('fieldbook'), count('s_bean')]")
        check(all(v > 0 for v in inv), "spots pay out %s" % inv)

        # the last one shows up at home only now
        await go(page, "home")
        shown = await ev(page, "structShown(STRUCTS.filter(function(q){return q.mark==='cache'})[0])")
        check(shown, "Walt's last spot appears once the others are found")
        await ev(page, "(function(){ var m=MARK_BY.cache; placeXY(G, m.x, m.y+2); snapCam(); queue.push({kind:'use', s: STRUCTS.filter(function(q){return q.mark==='cache'})[0]}); })()")
        await page.wait_for_timeout(1500)
        check("Walt" in await ev(page, "cardOpen ? $('card').textContent : ''"), "the last spot is Walt's note")
        await close_card(page)
        check(await ev(page, "marksFound()") == 6, "all six found")
        await map_shot(page, "m_map_found")

        # Nettie knows the hand
        await ev(page, "G.npc.nettie.here=true; G.npc.nettie.zone=Z; placeXY(G.npc.nettie, 18, 21); G.flags.waltNet=0; cancelTasks(); travel=null; mapTick(); 0")
        await page.wait_for_timeout(300)
        said = await ev(page, "dlg.open ? dlg.who : ''")
        check(said == "nettie", "Nettie recognizes Walt's map")
        await tap_dialog_through(page)
        check(await ev(page, "G.flags.waltNet") == 1, "she says it once")

        # save and load keep the spots and what you've seen
        rt = await ev(page, "(function(){ var a=serialize(G), b=deserialize(a); return [Object.keys(b.marks).length, (b.mapSeen.district||'').indexOf('1')>=0]; })()")
        check(rt == [6, True], "a save keeps spots and the map %s" % rt)
        old = await ev(page, "(function(){ var c=JSON.parse(serialize(G)); delete c.marks; delete c.mapSeen; var b=deserialize(JSON.stringify(c)); return [!!b, JSON.stringify(b.marks), JSON.stringify(b.mapSeen)]; })()")
        check(old == [True, "{}", "{}"], "a save from before the map loads %s" % old)

        bad = [e for e in errors if "ERR_" not in e]
        check(not bad, "no page errors %s" % bad)
        await browser.close()
    srv.shutdown()
    print("all passed" if not FAILS else "FAILED: %d" % len(FAILS))
    sys.exit(1 if FAILS else 0)


asyncio.run(main())
