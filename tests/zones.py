#!/usr/bin/env python3
"""Zones: walk every place, go inside every house, move neighbors between places, run the events, save and reload."""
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


async def settle(page, ms=500):
    await page.wait_for_timeout(ms)
    await tap_dialog_through(page)
    await ev(page, "(function(){ if (cardOpen) { var b=document.querySelector('#card button.go')||document.querySelector('#card button'); if (b) b.click(); } })()")


async def go(page, zone):
    await ev(page, "closeSheet(); goZone('%s')" % zone)
    await page.wait_for_timeout(900)
    await tap_dialog_through(page)
    return await ev(page, "Z")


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
        await settle(page)

        info = await ev(page, "[Z, MW, MH, farmCount, G.v, Object.keys(G.zones).join(',')]")
        print("start", info)
        check(info[0] == "home" and info[4] == 2, "a new game starts on the homestead with a v2 state")
        check(1650 <= info[3] <= 1900, "homestead farmland is about the old size (%d tiles)" % info[3])
        await shot(page, "z_home")

        # every zone and every room can be reached, and its exits lead somewhere real
        bad = await ev(page, """(function(){ var out=[]; Object.keys(ZONES).forEach(function(id){ ZONES[id].links.forEach(function(l){
            if(!ZONES[l.to]) out.push(id+'->'+l.to); else if(!linkTo(l.to,id)) out.push('no way back '+l.to+'->'+id); }); }); return out; })()""")
        check(not bad, "every link has a way back %s" % bad)
        reach = await ev(page, """(function(){ var out=[]; var prev=Z; Object.keys(ZONES).forEach(function(id){ useZone(id);
            ZONE.links.forEach(function(l){ var a=l.arrive; if(!passable(a[0],a[1])) out.push(id+' arrive '+a); });
            var s=ZONE.start; if(!passable(s[0],s[1])) out.push(id+' start'); }); useZone(prev); return out; })()""")
        check(not reach, "every arrival tile is walkable %s" % reach)
        paths = await ev(page, """(function(){ var out=[]; var prev=Z; Object.keys(ZONES).forEach(function(id){ useZone(id);
            var s=ZONE.links[0].arrive; ZONE.links.forEach(function(l){ var p=findPath(s[0],s[1],[l.arrive]); if(p===null) out.push(id+': '+l.to); }); });
            useZone(prev); return out; })()""")
        check(not paths, "every exit can be walked to from the zone's first entrance %s" % paths)

        for z in ["home_in", "home", "street", "shop_in", "street", "home", "district", "home", "creek", "home", "post", "store_in"]:
            got = await go(page, z)
            check(got == z, "went to " + z)
            await shot(page, "z_" + z)
        await go(page, "post")
        await go(page, "home")

        # the edge exits work by walking onto them
        await ev(page, "placeXY(G, 43, 21); cancelTasks(); queue.push({kind:'walk', tx:45, ty:21})")
        await page.wait_for_timeout(2500)
        await tap_dialog_through(page)
        check(await ev(page, "Z") == "street", "walking east off the lane reaches Harlow Street")

        # neighbors: arrive, then travel between places over a day
        await ev(page, "PIDS.forEach(function(id){ var n=G.npc[id]; n.here=true; n.arrived=1; n.pts=150; n.zone='home'; })")
        await ev(page, "G.built.radio=1; G.built.fire=1; G.built.pump=1; G.builtDay.fire=0; G.day=6")
        zones = {}
        for m in [0, 200, 330, 500, 730, 950]:
            await ev(page, "G.min=%d; settleNpcs(); PIDS.forEach(function(id){ var t=npcTarget(id); G.npc[id].zone=t.z; placeXY(G.npc[id], t.x, t.y); })" % m)
            spots = await ev(page, """(function(){ var out=[]; PIDS.forEach(function(id){ var t=npcTarget(id); var prev=Z; useZone(t.z);
                if(!passable(t.x,t.y)) out.push(id+'@'+t.z+' '+t.x+','+t.y); useZone(prev); }); return out; })()""")
            check(not spots, "minute %d: every neighbor's spot is walkable %s" % (m, spots))
            zones[m] = await ev(page, "PIDS.map(function(id){return id+':'+G.npc[id].zone}).join(' ')")
        print(zones)
        check("clinic_in" in zones[0] and "street" in zones[730], "neighbors sleep at home and eat on the street")

        # walking a neighbor across zones while you watch
        await go(page, "street")
        await ev(page, "G.min=320; var jn=G.npc.juniper; jn.zone='street'; placeXY(jn, 6, 14); npcRun={};")
        for _ in range(40):
            await ev(page, "updateNpcs(0.05*10)")
        jz = await ev(page, "G.npc.juniper.zone")
        check(jz == "home", "Juniper walks off Harlow Street to the homestead (now %s)" % jz)

        # gathering in the square
        await ev(page, "G.green=11; G.ev.due=''; var r={notes:[]}; eventsMorning(r); G.min=730")
        due = await ev(page, "G.ev.due")
        check(due in ("water", "green10"), "a gathering is due (%s)" % due)
        await ev(page, "settleNpcs(); runGathering()")
        await page.wait_for_timeout(300)
        await shot(page, "z_gathering")
        await tap_dialog_through(page)
        check(await ev(page, "!G.ev.due && !!G.ev.done['%s']" % due), "the gathering happened")

        # notice board
        await ev(page, "G.ev.req=[]; freshRequest(); freshRequest(); var q=REQUESTS[G.ev.req[0].k]; Object.keys(q.need).forEach(function(k){give(k,q.need[k])}); openBoard()")
        await page.wait_for_timeout(200)
        await shot(page, "z_board")
        n0 = await ev(page, "G.ev.req.length")
        await ev(page, "deliver(0); closeSheet()")
        check(await ev(page, "G.ev.req.length") == n0 - 1, "a request was delivered")

        # trading post: Hollis, a drifter, Odette's counter
        await ev(page, "G.day=8; G.min=100; G.ev.drifter='bea'; G.ev.driftDay=8; visCache.day=-1")
        await go(page, "post")
        vis = await ev(page, "visitorsHere().map(function(v){return v.id}).join(',')")
        check("hollis" in vis and "bea" in vis, "Hollis and a drifter are at the post (%s)" % vis)
        await shot(page, "z_post_visitors")
        await ev(page, "give('scrap', 20); talkVisitor(visitorsHere()[0])")
        await tap_dialog_through(page)
        await page.wait_for_timeout(200)
        await shot(page, "z_trader")
        check(await ev(page, "!!sheetFn"), "Hollis's cart opens")
        await ev(page, "closeSheet(); give('potato', 2); talkVisitor(visitorsHere()[1])")
        await tap_dialog_through(page)
        await page.wait_for_timeout(200)
        await tap_dialog_through(page)
        check(await ev(page, "!!G.ev.drift.bea"), "the drifter scene played")
        await go(page, "store_in")
        await ev(page, "G.min=60; settleNpcs(); openCounter()")
        check(await ev(page, "!!sheetFn"), "Odette's counter opens when she's behind it")
        await ev(page, "closeSheet()")

        # fishing at the dock
        await go(page, "post")
        await go(page, "home")
        await go(page, "creek")
        await ev(page, "G.energy=100; G.ev.fishN=0; var d=STRUCTS.filter(function(s){return s.id==='dock'})[0]; placeXY(G, d.x+1, d.y-1); startFishing(d)")
        check(await ev(page, "!!fishing && fishing.spot.water==='creek'"), "the dock is a fishing spot on the creek (tests/fish.py plays it)")
        await ev(page, "stopFishing()")

        # bridge: building it opens the far bank
        before = await ev(page, "passable(15, 20) || passable(16,20)")
        await ev(page, "give('wood',12); give('scrap',4); build('bridge')")
        after = await ev(page, "terrain[idx(creekX(20),20)]")
        check(after == 7, "building the bridge lays the footbridge over the creek (before passable: %s)" % before)
        await tap_dialog_through(page)
        await shot(page, "z_creek_bridge")

        # storm night: everyone shelters
        await go(page, "home")
        await go(page, "street")
        await ev(page, "G.ev.storm=G.day; G.ev.stormSeen=0; G.ev.due=''; G.min=860; G.weather='dust'; settleNpcs()")
        sh = await ev(page, "shelter()[0]")
        await ev(page, "goZone('%s')" % sh)
        await page.wait_for_timeout(1400)
        await shot(page, "z_storm")
        check(await ev(page, "dlg.open && G.ev.stormSeen === G.day"), "the storm scene plays in the shelter")
        await tap_dialog_through(page, choose=1)

        # a night's sleep: wake in your own bed
        await ev(page, "closeSheet(); goSleep(false)")
        await page.wait_for_timeout(1800)
        await settle(page, 300)
        check(await ev(page, "Z") == "home_in", "you wake up inside the shack")
        await shot(page, "z_morning")

        # save and reload
        snap = await ev(page, "(function(){ saveGame(); return [G.day, Z, Object.keys(G.zones).length, G.green, G.npc.theo.pts]; })()")
        await page.reload()
        await page.wait_for_timeout(700)
        await page.locator("#continue").click()
        await page.wait_for_timeout(700)
        await settle(page)
        back = await ev(page, "[G.day, Z, Object.keys(G.zones).length, G.green, G.npc.theo.pts]")
        check(back == snap, "save and reload keeps the day, place, zones, green and friendships %s %s" % (snap, back))

        # a save from before the zones still loads
        v1 = await ev(page, """(function(){ var o=JSON.parse(serialize(G)); o.v=1; o.tox=o.zones.home.tox; o.objs={}; o.plots={'500':{c:'mustard',w:1,a:2,r:0}};
            o.decor={'600':'lamp'}; o.green=20; o.pear=0; delete o.zones; delete o.ev; delete o.zone; delete o.seenZone;
            ['theo','odette','ines'].forEach(function(k){ delete o.npc[k]; }); return JSON.stringify(o); })()""")
        res = await ev(page, """(function(){ var s=deserialize(%s); if(!s) return null; G=s; startGame(false); return [G.v, G.zone, G.inv.s_mustard||0, G.green, !!G.npc.theo, G.flags.moved]; })()""" % json.dumps(v1))
        await page.wait_for_timeout(400)
        print("migrated", res)
        check(res is not None and res[0] == 2 and res[4], "a v1 save migrates to v2")
        check(res is not None and abs(res[3] - 20) < 4, "migration heals about as much ground as before (%s)" % (res and res[3]))
        await shot(page, "z_migrated")
        await settle(page)

        # wide looks at each place with everyone moved in and everything built
        await ev(page, "closeSheet(); cardOpen=false; $('card').classList.add('hidden'); PIDS.forEach(function(id){G.npc[id].here=true}); ['radio','fire','pump','clinic','shop','shed','home','bridge','rig','hall'].forEach(function(k){G.built[k]=1}); G.flags.lights=1; G.green=30; ZTOX={}")
        for z, x, y, m in [("street", 22, 17, 740), ("street", 22, 17, 880), ("post", 20, 13, 560), ("creek", 22, 20, 430), ("district", 22, 12, 300)]:
            await ev(page, "G.min=%d; enterZone('%s', null); cancelTasks(); $('coach').classList.add('hidden'); coachQueue=[]; $('toasts').textContent=''; cam.free=true; cam.k=2; cam.x=%d*TS-cvs.width/cam.k/2; cam.y=%d*TS-cvs.height/cam.k/2; clampCam()" % (m, z, x, y))
            await page.wait_for_timeout(500)
            await ev(page, "$('toasts').textContent=''")
            await shot(page, "z_over_%s_%d" % (z, m))
        await browser.close()
    srv.shutdown()
    print("ERRORS", errors)
    if errors:
        FAILS.append("page errors")
    print("FAILED: %d" % len(FAILS) if FAILS else "all passed")
    sys.exit(1 if FAILS else 0)


asyncio.run(main())
