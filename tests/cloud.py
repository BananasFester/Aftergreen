#!/usr/bin/env python3
"""Cloud save against a stand-in for window.claude: writes, newest-wins, and no overwrite on an unconfirmed read."""
import asyncio, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from play import serve, open_game, ev, tap_dialog_through, launch
from playwright.async_api import async_playwright

MOCK = r"""
(() => {
  const mode = %r, store = JSON.parse(sessionStorage.getItem('cloudstore') || 'null');
  window.__writes = 0;
  const snap = (data, fromCache) => ({ exists: !!data, data: () => data || undefined, metadata: { fromCache } });
  let value = store;
  const doc = {
    onSnapshot(next) {
      if (mode === 'cacheonly') setTimeout(() => next(snap(null, true)), 200);
      else if (mode === 'slow') setTimeout(() => next(snap(value, false)), 6000);
      else { setTimeout(() => next(snap(null, true)), 100); setTimeout(() => next(snap(value, false)), 300); }
      return () => {};
    },
    set(d) { window.__writes++; value = d; sessionStorage.setItem('cloudstore', JSON.stringify(d)); return Promise.resolve(); }
  };
  window.claude = { use: (n) => Promise.resolve(n === 'db' ? { doc: (p) => { window.__path = p; return doc; } } : n === 'user' ? { id: () => Promise.resolve('u1') } : null) };
})();
"""

async def run(p, url, mode, errors, pre=None):
    browser = await launch(p)
    ctx = await browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    page = await ctx.new_page()
    page.on("pageerror", lambda e: errors.append(str(e)))
    await page.route("**/fonts.g*", lambda r: r.abort())
    await page.add_init_script(MOCK % mode)
    await page.goto(url)
    return browser, page

async def new_game(page):
    await page.click("#newgame")
    if await page.locator("#card:not(.hidden) button", has_text="Start over").count():
        await page.locator("#card button", has_text="Start over").click()
    await page.wait_for_timeout(200)
    await page.click("#cstart")
    await page.wait_for_timeout(900)
    await tap_dialog_through(page)

async def main():
    srv = serve()
    url = "http://127.0.0.1:%d/test.html" % srv.server_address[1]
    errors = []
    async with async_playwright() as p:
        browser, page = await run(p, url, "normal", errors)
        await page.wait_for_timeout(900)
        await new_game(page)
        await page.wait_for_timeout(5000)
        print("normal: path", await page.evaluate("window.__path"), "writes", await page.evaluate("window.__writes"), await ev(page, "saveNote()"))
        # same account on a phone with no local save: Continue should come from the cloud
        await ev(page, "G.day=9; saveGame()")
        await page.wait_for_timeout(5000)
        await page.evaluate("localStorage.clear()")
        await ev(page, "memSave=null; G=null")
        await page.reload()
        await page.wait_for_timeout(1200)
        print("fresh device: continue visible", await page.locator("#continue").is_visible())
        await page.click("#continue")
        await page.wait_for_timeout(400)
        print("fresh device: day", await ev(page, "G.day"))
        await browser.close()

        browser, page = await run(p, url, "cacheonly", errors)
        await page.wait_for_timeout(900)
        await new_game(page)
        await page.wait_for_timeout(5000)
        print("cache-only read: writes", await page.evaluate("window.__writes"), "|", await ev(page, "saveNote()"))
        await browser.close()

        browser, page = await run(p, url, "slow", errors)
        await page.evaluate("sessionStorage.setItem('cloudstore', JSON.stringify({at: 1, s: 'x'}))")
        await page.reload()
        await page.wait_for_timeout(700)
        await new_game(page)
        await page.wait_for_timeout(9000)
        await ev(page, "saveGame()")
        await page.wait_for_timeout(4500)
        print("new game before a slow read finished: writes", await page.evaluate("window.__writes"))
        await browser.close()
    srv.shutdown()
    print("errors", errors)

asyncio.run(main())
