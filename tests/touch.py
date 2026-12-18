#!/usr/bin/env python3
"""Do taps land where the finger is?

Recreates the installed-iPhone case, where the canvas is shown taller than the window
height the page was told about, then taps rubble near the bottom of the screen. Also
checks that a near miss still clears the rubble."""
import asyncio
import json
import pathlib
import sys

from playwright.async_api import async_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from play import serve, ev, shot, tap_dialog_through, open_game  # noqa: E402

FAILS = []


def check(name, ok, extra=""):
    print(("ok   " if ok else "FAIL ") + name + (("  " + extra) if extra else ""))
    if not ok:
        FAILS.append(name)


# screen point (css px) of a world point, through the canvas exactly as it is shown
SCREEN = """(function(wx,wy){var r=cvs.getBoundingClientRect();
  return [r.left+(wx-cam.x)*cam.k*r.width/cvs.width, r.top+(wy-cam.y)*cam.k*r.height/cvs.height]})"""

# rubble on screen, low down, with an open tile to its right
FIND = """(function(minFrac){var r=cvs.getBoundingClientRect(),o=[];
  for(var k in G.objs){var i=+k,x=i%MW,y=(i/MW)|0,ob=G.objs[i];
    if(ob[0]===OBJ.TREE||ob[0]===OBJ.BUSH)continue;
    var j=idx(x+1,y);if(x+1>=MW||G.objs[j]||G.plots[j]||exitAt[j])continue;
    var s=__S((x+.5)*TS,(y+.5)*TS);
    if(s[0]>40&&s[0]<r.width-40&&s[1]>r.height*minFrac&&s[1]<r.height-120)o.push([x,y,s[1]]);}
  o.sort(function(a,b){return b[2]-a[2]});return JSON.stringify(o.slice(0,3))})"""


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
        await ev(page, "$('coach').classList.add('hidden'); coachQueue=[]; window.__S=" + SCREEN + "; 0")

        # the status bar case: the canvas is shown 50px taller than the page measured
        # hold off the remeasure so the tap meets the stretched picture
        await ev(page, "window.__sd=sizeDrifted; sizeDrifted=function(){return false}; cvs.style.height=(innerHeight+50)+'px'; cam.free=true; 0")
        stretched = await ev(page, "cvs.getBoundingClientRect().height - VH")
        check("canvas is stretched before the game notices", stretched > 40, "%.0fpx" % stretched)
        spots = json.loads(await ev(page, FIND + "(0.45)"))
        check("rubble low on screen to tap", len(spots) > 0)
        if spots:
            x, y, _ = spots[0]
            pos = await ev(page, "__S((%d+.5)*TS,(%d+.6)*TS)" % (x, y))
            await page.mouse.click(pos[0], pos[1])
            q = await ev(page, "queue.length?[queue[0].kind,queue[0].tx,queue[0].ty]:null")
            check("tap on stretched canvas hits the rubble under the finger", q == ["hit", x, y], "tile %d,%d got %s" % (x, y, q))
        await ev(page, "cancelTasks(); 0")

        # within a moment the game remeasures and draws at the shown size again
        await ev(page, "sizeDrifted=window.__sd; 0")
        await page.wait_for_timeout(800)
        sz = json.loads(await ev(page, "JSON.stringify([VH, cvs.getBoundingClientRect().height, cvs.height, Math.round(VH*DPR)])"))
        check("game remeasures the canvas", abs(sz[0] - sz[1]) <= 1 and sz[2] == sz[3], str(sz))
        await ev(page, "cam.free=true; 0")
        spots = json.loads(await ev(page, FIND + "(0.3)"))
        if spots:
            x, y, _ = spots[0]
            pos = await ev(page, "__S((%d+.5)*TS,(%d+.6)*TS)" % (x, y))
            await page.mouse.click(pos[0], pos[1])
            q = await ev(page, "queue.length?[queue[0].kind,queue[0].tx,queue[0].ty]:null")
            check("tap after remeasuring hits the rubble", q == ["hit", x, y], "tile %d,%d got %s" % (x, y, q))
            await ev(page, "cancelTasks(); 0")

            # near miss: a little past the rubble's right edge, on the open tile beside it
            q = await ev(page, "(function(){tapAt((%d+1.2)*TS,(%d+.5)*TS);return queue.length?[queue[0].kind,queue[0].tx,queue[0].ty]:null})()" % (x, y))
            check("near miss still clears the rubble", q == ["hit", x, y], str(q))
            await ev(page, "cancelTasks(); 0")
            q = await ev(page, "(function(){tapAt((%d+1.75)*TS,(%d+.5)*TS);return queue.length?queue[0].kind:null})()" % (x, y))
            check("a clear miss just walks", q == "walk", str(q))
            await ev(page, "cancelTasks(); 0")

        # the hoe still turns the exact tile next to rubble
        till = await ev(page, """(function(){for(var k in G.objs){var i=+k,x=i%MW,y=(i/MW)|0,ob=G.objs[i];
            if(ob[0]===OBJ.TREE)continue;var j=idx(x+1,y);if(x+1<MW&&canTill(j)){
            setTool('hoe');tapAt((x+1.2)*TS,(y+.5)*TS);var q=queue[0];cancelTasks();setTool('hand');
            return q?q.kind:null}}return 'none'})()""")
        check("hoe beside rubble tills, not clears", till == "till", str(till))

        await shot(page, "touch")
        bad = [e for e in errors if "ERR_" not in e]
        check("no page errors", not bad, str(bad))
        await browser.close()
    srv.shutdown()
    print("all passed" if not FAILS else "FAILED: " + ", ".join(FAILS))
    sys.exit(1 if FAILS else 0)


asyncio.run(main())
