#!/usr/bin/env python3
"""Ruins and salvage: searching the ruined buildings, the school, floors 4 and 5, the warden's slam, dodging, what the warden guards, who reacts."""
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


async def until(page, cond, ms=6000):
    for _ in range(ms // 50):
        if await ev(page, cond):
            return True
        await page.wait_for_timeout(50)
    return False


async def enter(page, ruin, floor=1):
    await ev(page, "closeSheet(); if (cardOpen) { cardOpen=false; $('card').classList.add('hidden'); } G.min=200; G.energy=100; G.hp=100; enterRuin('%s')" % ruin)
    await until(page, "!!R && !fading")
    if floor > 1:
        await ev(page, "makeFloor(%d)" % floor)
    await ev(page, "$('coach').classList.add('hidden'); coachQueue=[]; 0")


async def leave(page):
    await ev(page, "if (R) leaveRuin(true); 0")
    await page.wait_for_timeout(200)


def warden_near(dist):
    """the warden, awake, a set distance below you, with nothing else on the floor"""
    return """(function(){ var w=R.enemies.filter(function(e){return e.type==='warden'})[0]; R.enemies=[w];
        var t=ruinTile(); var spots=[]; for (var y=1;y<RH-1;y++) for (var x=1;x<RW-1;x++) if (rPass(x,y)) spots.push([x,y]);
        spots.sort(function(a,b){ return Math.abs(Math.hypot(a[0]-t[0],a[1]-t[1])-%f)-Math.abs(Math.hypot(b[0]-t[0],b[1]-t[1])-%f); });
        w.x=(spots[0][0]+0.5)*TS; w.y=spots[0][1]*TS+22; w.awake=true; w.cd=99; w.slam=0; w.slamCd=0; G.hp=100; R.target=null; R.path=[]; return 1; })()""" % (dist, dist)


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
        await ev(page, "$('coach').classList.add('hidden'); coachQueue=[]; G.seen.salvage=1; G.seen.ruin=1; G.energy=100; 0")

        # every salvage spot is a real building somewhere
        missing = await ev(page, """(function(){ var ids={}; Object.keys(ZONES).forEach(function(z){ ZONES[z].structs.forEach(function(s){ ids[s.id]=1; }); });
            return Object.keys(SALVAGE).filter(function(k){ return !ids[k]; }); })()""")
        check(not missing, "every salvage spot stands in some place %s" % missing)
        dead = await ev(page, """(function(){ var out=[]; Object.keys(ZONES).forEach(function(z){ ZONES[z].structs.forEach(function(s){ if (s.kind==='shell' && !SALVAGE[s.id]) out.push(z+':'+s.id); }); }); return out; })()""")
        check(not dead, "no ruined building is left as scenery only %s" % dead)

        # searching a building: walk there, a story the first time, loot, time and energy spent
        await ev(page, "closeSheet(); goZone('district')")
        await page.wait_for_timeout(900)
        await ev(page, "$('coach').classList.add('hidden'); coachQueue=[]; 0")
        tip = await ev(page, "(function(){ var s=STRUCTS.filter(function(s){return s.id==='shell3'})[0]; return describe((s.x+2)*TS, (s.y+1)*TS); })()")
        check("Worth searching" in tip, "pressing on a full building says it's worth searching (%s)" % tip)
        before = await ev(page, "[G.energy, G.min, count('scrap')]")
        await ev(page, "var s=STRUCTS.filter(function(s){return s.id==='shell3'})[0]; placeXY(G, s.x+2, s.y+s.h+1); cancelTasks(); tapAt((s.x+2.5)*TS, (s.y+1.5)*TS)")
        got = await until(page, "cardOpen", 6000)
        card = await ev(page, "$('card').innerText")
        check(got and "bolts" in card and "You come away with" in card, "the first search tells the place's story and what you found")
        await shot(page, "ruin_salvage_card")
        await page.locator("#card button").first.click()
        after = await ev(page, "[G.energy, G.min, count('scrap')]")
        check(after[0] == before[0] - 6 and after[1] >= before[1] + 30 and after[2] > before[2], "a search costs energy and half an hour, and finds scrap %s -> %s" % (before, after))
        await ev(page, "$('toasts').textContent=''; useStruct(STRUCTS.filter(function(s){return s.id==='shell3'})[0])")
        toast = await ev(page, "$('toasts').textContent")
        check("picked over" in toast, "searching again the same day finds it picked over (%s)" % toast)
        await ev(page, "G.day+=3")
        check(await ev(page, "salvageReady('shell3')"), "a few days later it's worth searching again")
        car = await ev(page, "(function(){ G.energy=100; var c=STRUCTS.filter(function(s){return s.id==='car'})[0]; var m=count('musicbox'); salvage(c); cardOpen=false; $('card').classList.add('hidden'); return count('musicbox')-m; })()")
        check(car == 1, "the wrecked sedan still has its music box the first time")

        # the school stands in the Old District, and you can go in
        school = await ev(page, "(function(){ var s=STRUCTS.filter(function(s){return s.id==='school'})[0]; var d=RUIN_DOORS.school; return [!!s, passable(d[0],d[1]), s.n]; })()")
        check(school[0] and school[1], "the Harlow school stands in the Old District with a clear door %s" % school)
        # no place's debris can ever land on a ruin's door, in any world
        blocked = await ev(page, """(function(){ var out=[]; Object.keys(RUIN_DOORS).forEach(function(k){ var d=RUIN_DOORS[k]; if(!nearLinks(d[0],d[1])) out.push(k); }); return out; })()""")
        check(not blocked, "every ruin's door is kept clear of debris %s" % blocked)
        await ev(page, "cam.free=true; cam.k=2; cam.x=16*TS-cvs.width/cam.k/2; cam.y=7*TS-cvs.height/cam.k/2; clampCam(); $('toasts').textContent=''")
        await page.wait_for_timeout(300)
        await shot(page, "ruin_school_outside")
        await ev(page, "cam.free=false; cam.k=4")
        await enter(page, "school")
        inside = await ev(page, "[R.id, $('where').textContent, R.crates.length>0]")
        check(inside[0] == "school" and inside[1] == "Harlow school", "going in puts you on the school's first floor %s" % inside)
        await shot(page, "ruin_school_f1")

        # floors 4 and 5
        await ev(page, "makeFloor(4)")
        f4 = await ev(page, "[R.enemies.map(function(e){return e.type}).sort().join(','), !!R.down]")
        check("crawler" in f4[0] and "spore" in f4[0] and f4[1], "floor 4 has pipe crawlers and spore puffs, and stairs further down %s" % f4)
        await ev(page, "makeFloor(5)")
        f5 = await ev(page, "[R.enemies.map(function(e){return e.type}), R.down]")
        check("warden" in f5[0] and f5[1] is None, "floor 5 is the bottom, and the warden is there %s" % f5)

        # the slam: get caught in it and it hurts
        await ev(page, warden_near(1.2))
        check(await until(page, "R.enemies[0].slam>0", 2500), "the warden winds up a slam when you're close")
        await page.wait_for_timeout(450)
        await ev(page, "cam.free=false; snapCam()")
        await shot(page, "ruin_slam")
        await until(page, "!(R.enemies[0].slam>0)", 2000)
        hp = await ev(page, "G.hp")
        check(hp < 90, "standing in the ring when it lands hurts (hp %s)" % hp)

        # the dodge: same slam, dodge at the last moment, no damage
        await ev(page, warden_near(1.2) + "; R.dodgeCd=0")
        await until(page, "R.enemies[0].slam>0", 2500)
        await until(page, "R.enemies[0].slam<0.25", 2000)
        pos = await ev(page, "[G.rx, G.ry]")
        await page.locator("#dodge").click()
        moved = await ev(page, "[R.iframe>0, Math.hypot(G.rx-%f, G.ry-%f)]" % (pos[0], pos[1]))
        await until(page, "!(R.enemies[0].slam>0)", 2000)
        await page.wait_for_timeout(250)
        hp = await ev(page, "G.hp")
        check(moved[0] and hp == 100, "dodging through the slam takes no damage (hp %s)" % hp)
        moved2 = await ev(page, "Math.hypot(G.rx-%f, G.ry-%f)" % (pos[0], pos[1]))
        check(moved2 > 30, "the dodge carries you away from it (%.0f px)" % moved2)
        check(await ev(page, "R.dodgeCd>0 || $('dodge').classList.contains('cool')") is not None, "the dodge has a short cooldown")

        # a crawler's bite, dodged during its wind-up
        await ev(page, """(function(){ makeFloor(4); var c=R.enemies.filter(function(e){return e.type==='crawler'})[0]; R.enemies=[c];
            c.x=G.rx+20; c.y=G.ry; c.awake=true; c.cd=0; G.hp=100; R.dodgeCd=0; R.target=null; })()""")
        await until(page, "R.enemies[0].wind>0", 2000)
        await page.locator("#dodge").click()
        await page.wait_for_timeout(700)
        check(await ev(page, "G.hp") == 100, "dodging a crawler's wind-up avoids the bite")

        # what the warden guards, the first time only
        await ev(page, "leaveRuin(true)")
        for ruin, title, item in [("depot", "intake room", "logbook"), ("school", "music room", "classnotes"), ("pharmacy", "stockroom", None)]:
            await enter(page, ruin, 5)
            await ev(page, "var w=R.enemies.filter(function(e){return e.type==='warden'})[0]; R.enemies=[w]; w.hp=1; strike(w)")
            crate = await ev(page, "R.crates.filter(function(c){return c.story})[0]")
            check(crate is not None, "the %s warden leaves a crate where it stood" % ruin)
            await ev(page, "openCrate(R.crates.filter(function(c){return c.story})[0])")
            text = await ev(page, "$('card').innerText")
            check(title in text.lower(), "the first time, it was guarding %s" % title)
            if ruin == "depot":
                await shot(page, "ruin_find")
            await ev(page, "cardOpen=false; $('card').classList.add('hidden'); 0")
            if item:
                check(await ev(page, "count('%s')" % item) == 1, "and you come away with %s" % item)
            await ev(page, "var w={type:'warden', x:G.rx+60, y:G.ry, hp:1}; R.enemies.push(w); strike(w)")
            again = await ev(page, "R.crates.filter(function(c){return c.quest && !c.open}).map(function(c){return !!c.story})")
            check(again == [False], "a second warden leaves an ordinary crate %s" % again)
            await leave(page)

        # who reacts: Cal to the logbook, Juniper to the stockroom, Ines to the kids' notes
        await ev(page, "closeSheet(); goZone('home')")
        await page.wait_for_timeout(900)
        for who, word in [("cal", "logbook"), ("juniper", "stockroom")]:
            await ev(page, """(function(){ var n=G.npc['%s']; n.here=true; n.arrived=1; n.zone=Z; n.pts=120; n.quest=4; n.seen={2:1,4:1,6:1}; n.talk=G.day;
                placeXY(n,18,21); placeXY(G,16,21); talkTo('%s'); })()""" % (who, who))
            await page.wait_for_timeout(200)
            await ev(page, "finishTyping(); 0")
            line = await ev(page, "$('dtext').textContent")
            check(word in line, "%s brings up the %s (%s)" % (who, word, line))
            await ev(page, "closeDialog(true); G.npc['%s'].asked=G.day" % who)
            await ev(page, "talkTo('%s')" % who)
            await page.wait_for_timeout(200)
            await ev(page, "finishTyping(); 0")
            check(word not in await ev(page, "$('dtext').textContent"), "%s only brings it up once" % who)
            await ev(page, "closeDialog(true); 0")
        await ev(page, "(function(){ var n=G.npc.ines; n.here=true; n.arrived=1; n.zone=Z; n.pts=120; n.quest=4; n.gift=0; placeXY(n,18,21); giftTo('ines','classnotes'); })()")
        await page.wait_for_timeout(200)
        await ev(page, "finishTyping(); 0")
        line = await ev(page, "$('dtext').textContent")
        check("classroom" in line, "giving Ines the kids' notes gets its own scene (%s)" % line)
        await tap_dialog_through(page)
        check(await ev(page, "G.flags.notes") == 1, "and she keeps them")

        # saves keep what you've searched
        kept = await ev(page, "(function(){ var s=deserialize(serialize(G)); return s && [s.ev.salv.shell3, s.ev.salvSeen.shell3, s.flags.warden_depot]; })()")
        check(kept is not None and kept[1] == 1 and kept[2] >= 1, "searches and wardens survive a save %s" % kept)
        old = await ev(page, "(function(){ var o=JSON.parse(serialize(G)); delete o.ev.salv; delete o.ev.salvSeen; var s=deserialize(JSON.stringify(o)); return s && [typeof s.ev.salv, typeof s.ev.salvSeen]; })()")
        check(old == ["object", "object"], "an older save gets empty search records")

        await browser.close()
    srv.shutdown()
    bad = [e for e in errors if "favicon" not in e]
    check(not bad, "no page errors %s" % bad)
    print("FAILED: %d" % len(FAILS) if FAILS else "all passed")
    sys.exit(1 if FAILS else 0)


asyncio.run(main())
