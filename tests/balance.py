#!/usr/bin/env python3
"""Headless season: a tidy-minded bot farms for N days to check how fast the valley heals."""
import asyncio, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from play import serve, open_game, ev
from playwright.async_api import async_playwright

BOT = r"""
(function (days, share, pumpDay) {
  G = newState(look, 'Bot', 'Rex'); useZone('home');
  var order = [];
  for (var i = 0; i < NT; i++) if (farmable[i]) order.push(i);
  order.sort(function (a, b) { function d(i) { var x = i % MW, y = (i / MW) | 0; return Math.max(Math.abs(x - 17), Math.abs(y - 22)); } return d(a) - d(b) || a - b; });
  var out = [], planted = 0, dry = 0;
  for (var day = 1; day <= days; day++) {
    if (day === pumpDay) { G.built.pump = true; }
    var E = 100 * share, water = G.built.pump ? 9999 : 12 + G.barrel;
    Object.keys(G.plots).forEach(function (k) {
      var pl = G.plots[k];
      if (pl.r && E >= 1) { harvest(+k, 0, 0); E -= 1; }
    });
    var wet = G.weather === 'rain';
    Object.keys(G.plots).forEach(function (k) {
      var pl = G.plots[k];
      if (pl.c && !pl.w && !wet && E >= 1 && water > 0) { pl.w = 1; E -= 1; water--; }
    });
    for (var j = 0; j < order.length; j++) {
      var seed = count('s_scrub') > 0 ? 's_scrub' : count('s_mustard') > 0 ? 's_mustard' : null;
      if (!seed || E < 5 || (!wet && water <= 0)) break;
      var t = order[j];
      if (G.tox[t] < 34) continue;
      if (G.objs[t]) { if (E < 14) continue; delete G.objs[t]; E -= 6; }
      var cid = ITEMS[seed].seed;
      if (!canPlant(t, cid)) continue;
      var pl = G.plots[t];
      E -= pl ? 1 : 3;
      if (!pl) pl = G.plots[t] = { w: 0, c: 0, a: 0, r: 0 };
      pl.c = cid; pl.a = 0; pl.r = 0; pl.w = 1; take(seed, 1); planted++;
      if (!wet) { water--; E -= 1; }
    }
    nightPass();
    if ([3, 5, 8, 10, 15, 20, 25, 30, 40, 50].indexOf(day) >= 0) out.push('d' + day + ':' + G.green + '% seeds=' + (count('s_mustard') + count('s_scrub')) + ' inGround=' + Object.keys(G.plots).filter(function (k) { return G.plots[k].c; }).length);
  }
  return out.join(' | ') + ' | planted total ' + planted;
})
"""

async def main():
    srv = serve()
    errors = []
    async with async_playwright() as p:
        browser, page = await open_game(p, "http://127.0.0.1:%d/test.html" % srv.server_address[1], errors)
        await page.wait_for_timeout(1200)
        for share, pump in ((0.9, 8), (0.55, 12), (0.3, 99)):
            for run in range(2):
                r = await ev(page, BOT + "(50, %f, %d)" % (share, pump))
                print("energy used %d%%, pump day %d:" % (share * 100, pump), r)
        await browser.close()
    srv.shutdown()
    print([e for e in errors if "ERR_" not in e])

if __name__ == "__main__":
    asyncio.run(main())
