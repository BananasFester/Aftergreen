#!/usr/bin/env python3
"""The installable app: the manifest and icons load, the service worker caches the game, cached music
answers byte ranges the way Safari asks, and with the network off the page reloads and a new game starts.
Run python3 tools/build.py first. Tests dist/index.html, the page players get; test.html never registers."""
import asyncio

from playwright.async_api import async_playwright

from play import launch, serve

res = []


def ok(cond, msg):
    res.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + msg)


async def main():
    srv = serve()
    base = "http://127.0.0.1:%d/" % srv.server_address[1]
    async with async_playwright() as p:
        b = await launch(p)
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        page = await ctx.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        await page.goto(base)
        await page.wait_for_timeout(500)

        man = await page.evaluate("""async () => { const r = await fetch(document.querySelector('link[rel=manifest]').href);
          return r.ok ? await r.json() : null; }""")
        ok(man and man["display"] == "standalone" and man["start_url"] == "./", "manifest loads and asks for a standalone app")
        sizes = sorted(i["sizes"] for i in (man or {}).get("icons", []))
        ok("192x192" in sizes and "512x512" in sizes and any(i.get("purpose") == "maskable" for i in man["icons"]),
           "manifest lists 192 and 512 icons and a maskable one %s" % sizes)
        icons = [i["src"] for i in man["icons"]] + ["icons/apple-touch-icon.png", "icons/favicon-32.png"]
        st = await page.evaluate("(l) => Promise.all(l.map(u => fetch(u).then(r => r.status + ' ' + r.headers.get('content-type'))))", icons)
        ok(all(s.startswith("200 image/png") for s in st), "every icon is served as a PNG %s" % st)

        ready = await page.evaluate("""() => Promise.race([navigator.serviceWorker.ready.then(r => !!r.active),
          new Promise(r => setTimeout(() => r(false), 20000))])""")
        ok(ready, "service worker installs and activates")
        await page.wait_for_timeout(500)
        cached = await page.evaluate("""async () => { const keys = (await caches.keys()).filter(k => k !== 'aftergreen-fonts');
          const c = await caches.open(keys[0]);
          return { keys: keys, n: (await c.keys()).length, page: !!(await c.match('./')),
                   song: !!(await c.match('music/home.mp3')), fx: !!(await c.match('sfx.json')) }; }""")
        ok(len(cached["keys"]) == 1 and cached["keys"][0].startswith("aftergreen-"), "one versioned cache %s" % cached["keys"])
        ok(cached["page"] and cached["song"] and cached["fx"] and cached["n"] >= 12, "page, music and effects are cached (%d files)" % cached["n"])

        # Safari's way of asking for audio: a byte range, answered with 206 from the cache
        await page.reload()
        await page.wait_for_timeout(800)
        rng = await page.evaluate("""async () => { const r = await fetch('music/dust.mp3', { headers: { Range: 'bytes=100-1099' } });
          return [r.status, r.headers.get('content-range'), (await r.arrayBuffer()).byteLength]; }""")
        ok(rng[0] == 206 and rng[1].startswith("bytes 100-1099/") and rng[2] == 1000, "a byte range of cached music comes back as 206 %s" % rng)
        tail = await page.evaluate("""async () => { const r = await fetch('music/title.mp3', { headers: { Range: 'bytes=-500' } });
          return [r.status, (await r.arrayBuffer()).byteLength]; }""")
        ok(tail == [206, 500], "a suffix range works too %s" % tail)

        # offline: the game still opens to the title and a new game starts
        await ctx.set_offline(True)
        await page.reload()
        await page.wait_for_timeout(1500)
        ok(await page.evaluate("() => !!document.getElementById('newgame')"), "with the network off the page reloads to the title screen")
        await page.click("#newgame")
        await page.wait_for_timeout(500)
        await page.click("#cstart")
        await page.wait_for_timeout(1200)
        started = await page.evaluate("() => document.getElementById('title').classList.contains('hidden') && document.getElementById('creator').classList.contains('hidden')")
        ok(started, "and a new game starts offline")
        await ctx.set_offline(False)

        # the test page never registers, so the other browser tests stay uncached
        p2 = await (await b.new_context()).new_page()
        await p2.goto(base + "test.html")
        await p2.wait_for_timeout(1200)
        ok(await p2.evaluate("() => navigator.serviceWorker.getRegistrations().then(r => r.length)") == 0, "test.html does not install the service worker")
        ok(not errs, "no page errors %s" % errs[:3])
        await b.close()
    srv.shutdown()
    print("\n%d passed, %d failed" % (sum(res), len(res) - sum(res)))
    raise SystemExit(0 if all(res) else 1)

asyncio.run(main())
