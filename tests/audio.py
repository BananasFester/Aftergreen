#!/usr/bin/env python3
"""Audio check in a phone-sized Chrome: pack decodes, music plays and follows the game, effects start, sliders work."""
import asyncio
import json
import pathlib
import sys

from playwright.async_api import async_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from play import serve, ev, shot, tap_dialog_through, launch  # noqa: E402

fails = []


def check(name, ok, extra=""):
    print(("ok   " if ok else "FAIL ") + name + ("  " + str(extra) if extra else ""))
    if not ok:
        fails.append(name)


async def main():
    srv = serve()
    url = "http://127.0.0.1:%d/test.html" % srv.server_address[1]
    errors, fetched = [], []
    async with async_playwright() as p:
        browser = await launch(p)
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("response", lambda r: fetched.append((r.url.split("/", 3)[-1], r.status)))
        await page.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(status=200, content_type="text/css", body=""))
        await page.goto(url)
        await page.wait_for_timeout(1500)
        check("sfx.json fetched", ("sfx.json", 200) in fetched)
        check("no music before a tap", await ev(page, "musicEl === null"))
        await page.touchscreen.tap(195, 120)
        await page.wait_for_timeout(2500)
        check("context running after tap", await ev(page, "AC && AC.state") == "running", await ev(page, "AC && AC.state"))
        check("title theme starts on the title screen", await ev(page, "musicId") == "title", await ev(page, "musicId"))
        t0 = await ev(page, "musicEl.currentTime")
        await ev(page, "window.__an = AC.createAnalyser(); __an.fftSize = 2048; outGain.connect(__an); 0")
        await page.wait_for_timeout(1500)
        t1 = await ev(page, "musicEl.currentTime")
        check("music time advances", t1 > t0 + 0.8, "%.2f -> %.2f" % (t0, t1))
        rms = "(function(){var a=new Float32Array(2048);__an.getFloatTimeDomainData(a);var s=0;for(var i=0;i<a.length;i++)s+=a[i]*a[i];return Math.sqrt(s/a.length)})()"
        peak = 0
        for _ in range(20):
            peak = max(peak, await ev(page, rms))
            await page.wait_for_timeout(120)
        check("sound reaches the output", peak > 0.01, "rms %.3f" % peak)
        counts = json.loads(await ev(page, "JSON.stringify(Object.keys(sfxBuf).map(function(k){return [k,sfxBuf[k].length]}))"))
        pack = json.load(open(pathlib.Path(__file__).resolve().parent.parent / "dist" / "sfx.json"))
        check("every clip decoded", dict(counts) == {k: len(v) for k, v in pack.items()}, "%d kinds, %d clips" % (len(counts), sum(c for _, c in counts)))
        check("every mixed kind has a clip", await ev(page, "Object.keys(SFX_MIX).filter(function(k){return !(sfxBuf[k]||[]).length}).join()") == "")
        played = await ev(page, "(function(){var a=sfxPlayed;Object.keys(SFX_MIX).forEach(function(k){sfx(k)});return sfxPlayed-a})()")
        check("each effect starts a source", played == 27, played)
        # all six pieces load
        lengths = await page.evaluate("""() => Promise.all(['title','dust','green','home','night','ruins'].map(id => new Promise(res => {
            const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => res([id, Math.round(a.duration)]); a.onerror = () => res([id, -1]); a.src = 'music/' + id + '.mp3'; })))""")
        check("six pieces load", all(95 < d < 130 for _, d in lengths), dict(lengths))
        await page.click("#newgame")
        await page.wait_for_timeout(300)
        await page.click("#cstart")
        await page.wait_for_timeout(1500)
        await tap_dialog_through(page)
        await page.wait_for_timeout(500)
        check("theme carries into the new game", await ev(page, "musicId") == "title", await ev(page, "musicId"))
        await ev(page, "musicEl.dispatchEvent(new Event('ended'))")
        wait = await ev(page, "musicWait")
        check("quiet gap after a piece", 13 < wait < 37, "%.1f s" % wait)
        await ev(page, "musicEl.pause(); musicWait = 0.2")
        await page.wait_for_timeout(900)
        check("barren valley plays its own music", await ev(page, "musicId") in ("dust",), await ev(page, "musicId"))
        await ev(page, "G.min = 830")
        await page.wait_for_timeout(2400)
        check("night brings the lullaby", await ev(page, "musicId") == "night", await ev(page, "musicId"))
        await ev(page, "G.min = 300; G.green = 25")
        await page.wait_for_timeout(2600)
        check("morning brings the valley music", await ev(page, "musicId") in ("home", "green"), await ev(page, "musicId"))
        await ev(page, "enterRuin('depot')")
        await page.wait_for_timeout(2800)
        check("ruins have their own piece", await ev(page, "musicId") == "ruins", await ev(page, "musicId"))
        await ev(page, "leaveRuin()")
        await page.wait_for_timeout(2600)
        check("back to the valley after the ruin", await ev(page, "musicId") != "ruins", await ev(page, "musicId"))
        await page.click("#menubtn")
        await page.wait_for_timeout(400)
        await shot(page, "audio_menu")
        print("     sheet:", (await ev(page, "$('sheet').innerText")).replace("\n", " | ")[:220])
        sliders = page.locator("#sheet input[type=range]")
        check("two volume sliders", await sliders.count() == 2, await sliders.count())
        await ev(page, "setVol('music', 0)")
        check("music slider at zero pauses", await ev(page, "musicEl.paused"))
        await ev(page, "setVol('music', 0.7)")
        await page.wait_for_timeout(500)
        check("raising it resumes", await ev(page, "!musicEl.paused") or await ev(page, "musicId") == "")
        before = await ev(page, "musicId")
        await ev(page, "nextTrack()")
        await page.wait_for_timeout(700)
        after = await ev(page, "musicId")
        check("Next changes the piece", after != before and after != "", "%s -> %s" % (before, after))
        await ev(page, "audioHidden(true)")
        await page.wait_for_timeout(200)
        check("hidden page goes quiet", await ev(page, "musicEl.paused && AC.state === 'suspended'"))
        await ev(page, "audioHidden(false)")
        await page.wait_for_timeout(500)
        check("and comes back", await ev(page, "!musicEl.paused && AC.state === 'running'"))
        bad = [(u, s) for u, s in fetched if s >= 400 and "favicon" not in u]
        check("no missing files", not bad, bad)
        check("no errors", not [e for e in errors if "ERR_FAILED" not in e and "favicon" not in e], errors)
        await browser.close()
    srv.shutdown()
    print("FAILED:" if fails else "all audio checks passed", ", ".join(fails))


asyncio.run(main())
