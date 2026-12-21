#!/usr/bin/env python3
"""Fishing: cast, nibbles that spook, striking the bite, reeling against the line, what bites where, the log, Theo, Mossback."""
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


async def tap(page):
    await page.mouse.move(195, 430)
    await page.mouse.down()
    await page.mouse.up()


async def wait_state(page, st, ms=8000):
    for _ in range(ms // 40):
        if await ev(page, "fishing && fishing.st") == st:
            return True
        await page.wait_for_timeout(40)
    return False


async def cast_for(page, kind, wait=0.8):
    """cast for real, then fix what bites and how soon, so the test isn't at the mercy of the dice"""
    await wait_state(page, "aim")
    await tap(page)
    await ev(page, "fishing.kind='%s'" % kind)
    ok = await wait_state(page, "wait")
    await ev(page, "fishing.waitFor=%f; fishing.nibbles=[]" % wait)
    return ok


async def play_reel(page, limit=20000):
    """hold while it rests, let go when it turns or runs"""
    held = False
    for _ in range(limit // 30):
        s = await ev(page, "fishing ? [fishing.st, fishing.phase] : null")
        if not s or s[0] != "reel":
            break
        want = s[1] == "rest"
        if want and not held:
            await page.mouse.down()
            held = True
        elif not want and held:
            await page.mouse.up()
            held = False
        await page.wait_for_timeout(30)
    if held:
        await page.mouse.up()
    return await ev(page, "$('fishmsg').textContent")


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
        await ev(page, "$('coach').classList.add('hidden'); coachQueue=[]; G.seen.fish=1; G.energy=100; G.min=120; G.weather='clear'; 0")

        # tapping the dock walks you there and starts fishing
        await ev(page, "closeSheet(); goZone('creek')")
        await page.wait_for_timeout(900)
        await ev(page, "var d=STRUCTS.filter(function(s){return s.id==='dock'})[0]; placeXY(G, d.x+1, d.y-1); cancelTasks(); tapAt((d.x+0.5)*TS, (d.y+0.5)*TS)")
        kind = await ev(page, "queue[0] && queue[0].kind")
        check(kind == "fish", "tapping the dock is a fishing task (%s)" % kind)
        started = await wait_state(page, "aim", 6000)
        check(started, "you walk to the dock and pick up the rod")
        ui = await ev(page, "[!$('fishui').classList.contains('hidden'), $('tools').classList.contains('hidden'), $('fishmsg').textContent]")
        check(ui[0] and ui[1] and "cast" in ui[2].lower(), "the fishing panel replaces the toolbar %s" % ui)
        await page.wait_for_timeout(500)
        await shot(page, "fish_aim")

        # the cast gauge swings
        a = await ev(page, "fishing.pow")
        await page.wait_for_timeout(300)
        b = await ev(page, "fishing.pow")
        check(a != b, "the cast gauge moves (%.2f then %.2f)" % (a, b))

        # tapping before the bite spooks it
        e0 = await ev(page, "G.energy")
        await cast_for(page, "fish", wait=4)
        check(await ev(page, "G.energy") == e0 - 3, "a cast costs 3 energy")
        await page.wait_for_timeout(300)
        await tap(page)
        msg = await ev(page, "[fishing.st, $('fishmsg').textContent]")
        check(msg[0] == "end" and "Too soon" in msg[1], "tapping while it waits spooks the fish %s" % msg)

        # missing the bite
        await cast_for(page, "fish", wait=0.3)
        await wait_state(page, "bite")
        await page.wait_for_timeout(1300)
        msg = await ev(page, "$('fishmsg').textContent")
        check("bait" in msg or "Too slow" in msg, "waiting too long after the bite loses it (%s)" % msg)

        # a clean catch: strike on the bite, then reel by the fish's rhythm
        before = await ev(page, "count('fish')")
        await cast_for(page, "fish", wait=0.6)
        check(await wait_state(page, "bite"), "the bobber goes under")
        await tap(page)
        check(await ev(page, "fishing.st") == "reel", "tapping on the bite sets the hook")
        await page.mouse.down()
        await page.wait_for_timeout(250)
        await shot(page, "fish_reel")
        await page.mouse.up()
        msg = await play_reel(page)
        after = await ev(page, "count('fish')")
        print("  ", msg)
        check(after == before + 1 and "New to your log" in msg, "reeling with the fish lands a trout, new to the log")
        log = await ev(page, "G.ev.fishLog.fish")
        check(log and log["n"] == 1 and 7 <= log["best"] <= 15, "the log keeps the count and the biggest (%s)" % log)

        # holding straight through a run snaps the line
        await cast_for(page, "eel", wait=0.4)
        await wait_state(page, "bite")
        await tap(page)
        await page.mouse.down()
        for _ in range(200):
            if await ev(page, "fishing.st") != "reel":
                break
            await page.wait_for_timeout(30)
        await page.mouse.up()
        msg = await ev(page, "$('fishmsg').textContent")
        check("Snap" in msg, "holding through a run snaps the line (%s)" % msg)

        # what bites depends on the water, the hour and the weather
        odds = await ev(page, """(function(){ var r={};
            G.min=100; G.weather='clear'; r.day=Object.keys(fishOdds('pool',0.5));
            G.min=800; r.night=Object.keys(fishOdds('pool',0.5));
            G.weather='rain'; G.min=100; r.rain=Object.keys(fishOdds('creek',0.5));
            G.weather='clear'; r.pond=Object.keys(fishOdds('pond',0.5));
            G.green=40; r.moss=Object.keys(fishOdds('pool',0.9));
            var lo=fishOdds('creek',0.5).junk; G.green=5; var hi=fishOdds('creek',0.5).junk; r.junk=[lo,hi];
            G.green=0; G.min=120; return r; })()""")
        check("catfish" not in odds["day"] and "catfish" in odds["night"], "catfish bite in the deep pool after dark")
        check("eel" in odds["rain"], "eels come up the creek in the rain")
        check("perch" in odds["pond"], "perch live in the pond")
        check("mossback" in odds["moss"], "Old Mossback can bite once the valley is 35% green")
        check(odds["junk"][0] < odds["junk"][1], "a greener valley means less junk on the line %s" % odds["junk"])

        # stop fishing
        await page.locator("#fishstop").click()
        await page.wait_for_timeout(200)
        st = await ev(page, "[fishing===null, $('tools').classList.contains('hidden'), $('fishui').classList.contains('hidden')]")
        check(st == [True, False, True], "Stop fishing puts the toolbar back %s" % st)

        # Theo notices the trout
        await ev(page, """(function(){ var n=G.npc.theo; n.here=true; n.arrived=1; n.zone=Z; n.pts=120; n.quest=4; G.built.bridge=1; n.seen={2:1,4:1,6:1};
            n.talk=G.day; placeXY(n,22,27); talkTo('theo'); })()""")
        await page.wait_for_timeout(2500)
        await ev(page, "finishTyping(); 0")
        line = await ev(page, "$('dtext').textContent")
        check("trout" in line, "Theo remarks on your first trout (%s)" % line)
        await ev(page, "closeDialog(true); 0")

        # Old Mossback: land him and decide
        await ev(page, "var r=STRUCTS.filter(function(s){return s.id==='rock'})[0]; placeXY(G, r.x+1, r.y); startFishing(r)")
        await cast_for(page, "mossback", wait=0.3)
        await wait_state(page, "bite")
        await tap(page)
        await ev(page, "fishing.prog=0.995; fishing.phase='rest'; fishing.phaseT=5")
        await page.mouse.down()
        await page.wait_for_timeout(300)
        await page.mouse.up()
        await page.wait_for_timeout(300)
        check(await ev(page, "dlg.open"), "landing Mossback opens a scene")
        for _ in range(20):
            if await ev(page, "$('choices').children.length"):
                break
            await ev(page, "advanceDialog(); 0")
            await page.wait_for_timeout(150)
        await page.locator("#choices button", has_text="Let it go.").click()
        await tap_dialog_through(page)
        res = await ev(page, "[G.flags.mossback, G.ev.fishLog.mossback && G.ev.fishLog.mossback.n, count('mossback'), 'mossback' in fishOdds('pool', 1)]")
        check(res == ["free", 1, 0, False], "letting him go logs him, keeps nothing, and he never bites again %s" % res)
        await ev(page, "stopFishing()")

        # the daily limit
        await ev(page, "var d=STRUCTS.filter(function(s){return s.id==='rock'})[0]; G.ev.fishDay=G.day; G.ev.fishN=FISH_DAILY; startFishing(d)")
        check(await ev(page, "fishing===null"), "after the daily limit the fish have gone quiet")

        # the pond spot appears once the pump is fixed, and casts into the pond
        await ev(page, "closeSheet(); goZone('home')")
        await page.wait_for_timeout(900)
        shown = await ev(page, "!!fishSpotAt(STRUCTS.filter(function(s){return s.id==='pondbank'})[0])")
        check(not shown, "no pond fishing before the pump is fixed")
        await ev(page, "G.built.pump=1; G.ev.fishN=0")
        pond = await ev(page, """(function(){ var s=STRUCTS.filter(function(s){return s.id==='pondbank'})[0]; placeXY(G, s.x+1, s.y); startFishing(s);
            var w=fishing && fishing.wt; var r=[!!fishing, w && terrain[idx(w.x,w.y)], fishing && fishing.spot.water]; stopFishing(); return r; })()""")
        check(pond == [True, 2, "pond"], "the pond bank casts into the pond %s" % pond)

        # cooking the new fish, and the catch log in the journal
        await ev(page, "give('perch',1); give('catfish',1); give('potato',1); cook('panfish'); cook('chowder')")
        check(await ev(page, "[count('panfish'), count('chowder')]") == [1, 1], "perch and catfish cook into new meals")
        await ev(page, "openJournal(3)")
        page_text = await ev(page, "$('sheetbody').textContent")
        check("Creek trout" in page_text and "Old Mossback" in page_text and "???" in page_text, "the journal's Fish tab shows the log")
        await shot(page, "fish_log")
        await ev(page, "closeSheet()")

        # the log survives a save and reload
        kept = await ev(page, "(function(){ var s=deserialize(serialize(G)); return s && s.ev.fishLog.fish && s.ev.fishLog.fish.n; })()")
        check(kept == 1, "the catch log is saved")
        old = await ev(page, "(function(){ var o=JSON.parse(serialize(G)); delete o.ev.fishLog; var s=deserialize(JSON.stringify(o)); return s && typeof s.ev.fishLog; })()")
        check(old == "object", "an older save gets an empty catch log")

        await browser.close()
    srv.shutdown()
    bad = [e for e in errors if "favicon" not in e]
    check(not bad, "no page errors %s" % bad)
    print("FAILED: %d" % len(FAILS) if FAILS else "all passed")
    sys.exit(1 if FAILS else 0)


asyncio.run(main())
