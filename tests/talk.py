#!/usr/bin/env python3
"""Talk: line markup is well formed everywhere, lines type with beats and mood changes, openers notice
how you are, every heart-to-heart plays through, callbacks fire, and the camera comes back afterwards."""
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


# every string a person can say, wherever it lives
LINT = r"""(function(){
  var bad = [], seen = 0;
  function line(s, where) {
    if (typeof s !== 'string') return;
    seen++;
    var tags = s.match(/\[[^\]]*\]/g) || [];
    tags.forEach(function (t) { if (!MOODS[t.slice(1, -1)]) bad.push(where + ' bad tag ' + t); });
    if ((s.split('*').length - 1) % 2) bad.push(where + ' odd * in ' + s.slice(0, 40));
    var P = parseLine(s);
    if (!P.ch.length) bad.push(where + ' empty');
  }
  function walk(x, where) {
    if (!x) return;
    if (typeof x === 'string') { line(x, where); return; }
    if (typeof x === 'function') return;
    if (Array.isArray(x)) { x.forEach(function (y, i) { walk(y, where + '.' + i); }); return; }
    if (typeof x === 'object') Object.keys(x).forEach(function (k) { if (k !== 'e' && k !== 'who' && k !== 'item' && k !== 'project' && k !== 'flag' && k !== 'f') walk(x[k], where + '.' + k); });
  }
  walk(TALK, 'TALK'); walk(TALK_MORE, 'MORE'); walk(INTRO, 'INTRO'); walk(DOG_SCENE, 'DOG');
  BANTER.forEach(function (b, i) { b.lines.forEach(function (l) { line(l[1], 'BANTER' + i); }); });
  return [seen, bad.slice(0, 12)];
})()"""


async def wait_choices(page, limit=90):
    for _ in range(limit):
        if await ev(page, "$('choices').children.length > 0"):
            return True
        if await ev(page, "!dlg.open"):
            return False
        if not await ev(page, "dlg.typing"):
            await ev(page, "advanceDialog(); 0")
        await page.wait_for_timeout(120)
    return False


async def main():
    srv = serve()
    errors = []
    async with async_playwright() as p:
        browser, page = await open_game(p, "http://127.0.0.1:%d/test.html" % srv.server_address[1], errors)
        await page.wait_for_timeout(600)
        await page.click("#newgame")
        await page.click("#cstart")
        await page.wait_for_timeout(700)

        lint = await ev(page, LINT)
        check(lint[0] > 300 and not lint[1], "markup is well formed in all %d lines %s" % (lint[0], lint[1]))

        # parsing: beats and moods are events, not text
        P = await ev(page, "(function(){var P=parseLine('Hold still.|| [sad]You *went* back.'); return [P.ch.join(''), Object.keys(P.ev).length, P.lastMood, P.em.filter(Boolean).length]})()")
        check(P == ["Hold still. You went back.", 2, "sad", 4], "beats, moods and emphasis parse out of the text %s" % P)

        # the intro: narration has no portrait, your own line puts your face on the right
        narr = await ev(page, "[$('dialog').classList.contains('narr'), $('portrait').style.display]")
        check(narr == [True, "none"], "narration shows no portrait")
        for _ in range(20):
            if await ev(page, "$('dialog').classList.contains('you')"):
                break
            await ev(page, "advanceDialog(); 0")
            await page.wait_for_timeout(200)
        check(await ev(page, "$('dialog').classList.contains('you') && face.who==='you'"), "your own lines show your portrait")
        await tap_dialog_through(page)
        await ev(page, "$('coach').classList.add('hidden'); coachQueue=[]; 0")

        # a hurt opener: the face changes partway through the line, after a held beat
        await ev(page, """(function(){ var n=G.npc.juniper; n.here=true; n.arrived=1; n.zone='home'; n.pts=120; n.quest=4; G.built.clinic=1;
            n.talk=G.day-1; G.hp=40; placeXY(n,18,21); placeXY(G,16,21); cam.focus=null; talkTo('juniper'); })()""")
        await page.wait_for_timeout(500)
        early = await ev(page, "[face.mood, $('dtext').textContent]")
        check(early[0] == "surprised" and "ruins" not in early[1], "the line holds a beat before it turns %s" % early)
        await page.wait_for_timeout(2400)
        late = await ev(page, "[face.mood, $('dtext').textContent]")
        check(late[0] == "sad" and "ruins" in late[1], "then the face turns sad with the words %s" % late)
        check(await ev(page, "!!cam.focus && sceneCam && sceneCam.who==='juniper'"), "the camera frames the two of you")
        check(await ev(page, "G.npc.juniper.dir===1 && G.dir===2"), "you turn to face each other")
        await shot(page, "talk_open")

        # every heart-to-heart, for everyone, plays through to its choices and a reply
        played = []
        for who in ["juniper", "cal", "nettie", "theo", "odette", "ines"]:
            for k in range(3):
                await ev(page, "closeDialog(true); 0")
                await ev(page, """(function(){ var n=G.npc['%s']; n.here=true; n.arrived=1; n.zone=Z; n.quest=9; n.seen={2:1,4:1,6:1}; for(var i=0;i<%d;i++) n.seen['d'+i]=1;
                    n.pts=[100,300,500][%d]+10; n.asked=0; n.talk=G.day; G.hp=100; G.energy=100; G.min=300; placeXY(n,18,21); placeXY(G,16,21);
                    talkTo('%s'); })()""" % (who, k, k, who))
                ok = await wait_choices(page)
                labels = await ev(page, "Array.prototype.map.call($('choices').children,function(b){return b.textContent})")
                if not ok or "Got a minute?" not in labels:
                    played.append("%s%d: no ask %s" % (who, k, labels))
                    continue
                await page.locator("#choices button", has_text="Got a minute?").click()
                ok = await wait_choices(page)
                n_opts = await ev(page, "$('choices').children.length")
                if not ok or n_opts < 2:
                    played.append("%s%d: no scene choices" % (who, k))
                    continue
                await page.locator("#choices button").first.click()
                ok = await wait_choices(page)
                back = await ev(page, "Array.prototype.map.call($('choices').children,function(b){return b.textContent})")
                if not ok or "See you around." not in back or "Got a minute?" in back:
                    played.append("%s%d: bad ending %s" % (who, k, back))
        check(not played, "all 18 heart-to-hearts play through and end on goodbye %s" % played)
        await ev(page, "closeDialog(true); 0")

        # with nothing deeper today, asking gets a short honest answer
        await ev(page, "(function(){ var n=G.npc.theo; n.seen={2:1,4:1,6:1,d0:1,d1:1,d2:1}; n.asked=0; talkTo('theo'); })()")
        await wait_choices(page)
        lab = await ev(page, "Array.prototype.map.call($('choices').children,function(b){return b.textContent})")
        check("How are you holding up?" in lab, "the ask is gentler when there's nothing deeper (%s)" % lab)
        await page.locator("#choices button", has_text="How are you holding up?").click()
        await wait_choices(page)
        again = await ev(page, "Array.prototype.map.call($('choices').children,function(b){return b.textContent})")
        check("How are you holding up?" not in again, "you only ask once a day")
        await ev(page, "closeDialog(true); 0")

        # callbacks: a choice from before comes back up
        hit = await ev(page, """(function(){ G.flags.dove='landing'; var n=G.npc.theo, got=0; for (var i=0;i<60 && !got;i++){ n.seen.r0=0; var l=recallLine('theo'); if(l && l.indexOf('dove')>=0) got=1; } return got; })()""")
        check(hit == 1, "Theo brings up the dove you named")

        # after the talk the camera goes back to following you
        await ev(page, "(function(){ var n=G.npc.cal; n.seen={2:1,4:1,6:1}; n.talk=G.day; cam.focus=null; talkTo('cal'); })()")
        await page.wait_for_timeout(200)
        await ev(page, "closeDialog(); 0")
        check(await ev(page, "cam.focus===null && sceneCam===null"), "the camera lets go when the talk ends")

        bad = [e for e in errors if "ERR_" not in e]
        check(not bad, "no page errors %s" % bad)
        await browser.close()
    srv.shutdown()
    print("all passed" if not FAILS else "FAILED: %d" % len(FAILS))
    sys.exit(1 if FAILS else 0)


asyncio.run(main())
