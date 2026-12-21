/* world: map, state, soil, paths, nights */
var MW = 44, MH = 52, NT = MW * MH;
var DAY_END = 1080, MIN_SEC = 0.55;
var G = null;
var terrain = new Uint8Array(NT);   /* 0 soil, 1 road, 2 water, 3 ridge */
var farmable = new Uint8Array(NT);
var solidStruct = new Uint8Array(NT);
var farmCount = 0;

var STRUCTS = [];
var RUIN_DOORS = { pharmacy: [8, 8], depot: [35, 8], school: [16, 7] };
var HOME_POND = [10, 37];
var HOME_CLEAN = [17, 21];
var ARRIVE_SPOT = [22, 19];
var WAKE_SPOT = [3, 3];

function idx(x, y) { return y * MW + x; }
function inMap(x, y) { return x >= 0 && y >= 0 && x < MW && y < MH; }
function structShown(s) {
  if (s.show) return !G ? false : !!s.show();
  if (!s.need) return true;
  if (!G) return false;
  return !!G.built[s.need];
}
function shownStructs() { return STRUCTS.filter(structShown); }
function structAt(x, y) {
  for (var i = 0; i < STRUCTS.length; i++) {
    var s = STRUCTS[i];
    if (x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h && structShown(s)) return s;
  }
  return null;
}
function refreshSolid() {
  solidStruct.fill(0);
  shownStructs().forEach(function (s) {
    if (s.walk) return;
    for (var y = s.y; y < s.y + s.h; y++) for (var x = s.x; x < s.x + s.w; x++) solidStruct[idx(x, y)] = 1;
  });
}

/* ---------- new game ---------- */
function newNpc() { return { here: false, zone: 'home', x: 0, y: 0, dir: 0, pts: 0, talk: 0, gift: 0, seen: {}, court: false, partner: false, quest: 0, arrived: 0, asked: 0 }; }
function initialTox() {
  var tox = new Array(NT), x, y;
  for (y = 0; y < MH; y++) for (x = 0; x < MW; x++) {
    var v = 68 + vnoise(x / 5.5, y / 5.5, 21) * 30;
    var d = Math.sqrt((x - HOME_CLEAN[0]) * (x - HOME_CLEAN[0]) + (y - HOME_CLEAN[1]) * (y - HOME_CLEAN[1]) * 1.2);
    if (d < 10) v = lerp(50 + hash2(x, y, 4) * 8, v, clamp((d - 4) / 6, 0, 1));
    var pd = Math.sqrt((x - HOME_POND[0]) * (x - HOME_POND[0]) / 1.56 + (y - HOME_POND[1]) * (y - HOME_POND[1]));
    if (pd < 7) v += 8;
    tox[idx(x, y)] = clamp(Math.round(v), 44, 99);
  }
  return tox;
}
var FIRST_DEBRIS = [[14, 20, 1], [19, 20, 1], [13, 22, 1], [20, 22, 2], [15, 23, 1], [21, 16, 1], [22, 21, 2], [12, 20, 2], [21, 24, 3], [13, 25, 3], [23, 26, 4], [12, 17, 4]];
function scatterDebris(st) {
  var rng = makeRng(st.seed), x, y, i, objs = st.zones.home.objs;
  for (y = 2; y < MH - 2; y++) for (x = 1; x < MW - 1; x++) {
    i = idx(x, y);
    if (!farmable[i] || nearLinks(x, y)) continue;
    if (x >= 11 && x <= 24 && y >= 15 && y <= 27) continue;
    if (Math.abs(x - ARRIVE_SPOT[0]) <= 1 && Math.abs(y - ARRIVE_SPOT[1]) <= 1) continue;
    var r = rng(), type = 0;
    var grove = vnoise(x / 4, y / 4, 8), junk = vnoise(x / 4, y / 4, 9);
    if (grove > 0.66 && r < 0.3) type = OBJ.DEADTREE;
    else if (grove > 0.6 && r < 0.2) type = OBJ.LOG;
    else if (junk > 0.68 && r < 0.26) type = OBJ.SCRAP;
    else if (r < 0.03) type = OBJ.RUBBLE;
    else if (r < 0.05) type = OBJ.SCRAP;
    else if (r < 0.07) type = OBJ.LOG;
    else if (r < 0.083) type = OBJ.BOULDER;
    else if (r < 0.1) type = OBJ.DEADTREE;
    if (type) objs[i] = [type, OBJ_INFO[type].hp, Math.floor(rng() * 3)];
  }
  FIRST_DEBRIS.forEach(function (q) { objs[idx(q[0], q[1])] = [q[2], OBJ_INFO[q[2]].hp, q[0] % 3]; });
}
function newState(look, name, dogName) {
  var st = {
    v: 2, seed: 1 + Math.floor(Math.random() * 1e9), day: 1, min: 0, weather: 'clear', next: 'overcast',
    energy: 100, hp: 100, tool: 'hand', sel: 's_mustard', can: 12, barrel: 24,
    inv: { s_mustard: 14, s_scrub: 4, s_potato: 4, peaches: 1 },
    built: {}, builtDay: {}, zone: 'home', zones: {}, seenZone: { home: 1 }, marks: {}, mapSeen: {},
    npc: {}, flags: {}, stats: {}, seen: {}, goal: 0, ev: newEvents(),
    look: look, name: name, dogName: dogName,
    px: 16.5 * TS, py: 19 * TS + 22, dir: 0, dog: null,
    pond: 0, green: 0, meal: 0, pear: 0
  };
  PIDS.forEach(function (id) { st.npc[id] = newNpc(); });
  setZoneGeometry('home');
  st.zones.home = { tox: initialTox(), objs: {}, plots: {}, decor: {} };
  scatterDebris(st);
  return st;
}

/* ---------- inventory ---------- */
function count(id) { return G.inv[id] || 0; }
function give(id, n) { G.inv[id] = count(id) + (n === undefined ? 1 : n); }
function take(id, n) { n = n === undefined ? 1 : n; G.inv[id] = count(id) - n; if (G.inv[id] <= 0) delete G.inv[id]; }
function canPay(cost) { return Object.keys(cost).every(function (k) { return count(k) >= cost[k]; }); }
function pay(cost) { Object.keys(cost).forEach(function (k) { take(k, cost[k]); }); }
function maxEnergy() { return 100 + (G.built.clinic ? 20 : 0) + (G.built.home ? 10 : 0); }
function hearts(id) { return clamp(Math.floor(G.npc[id].pts / 100), 0, 10); }
function stat(k, n) { G.stats[k] = (G.stats[k] || 0) + (n === undefined ? 1 : n); }

/* ---------- tiles ---------- */
function passable(x, y) {
  if (!inMap(x, y)) return false;
  var i = idx(x, y);
  if (BLOCKS[terrain[i]] || solidStruct[i] || G.objs[i]) return false;
  var d = G.decor[i];
  if (d && DECOR[d].solid) return false;
  return true;
}
/* valley green is measured on the homestead's fields, wherever you are standing */
function greenCount() {
  var geo = zoneGeo('home'), tox = G.zones.home.tox, n = 0;
  for (var i = 0; i < tox.length; i++) if (geo.farmable[i] && tox[i] < 30) n++;
  return n;
}
function updateGreen() { G.green = Math.round(greenCount() / zoneGeo('home').farmCount * 1000) / 10; }
function neighbors(i, r, fn) {
  var x = i % MW, y = (i / MW) | 0;
  for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
    if (!dx && !dy) continue;
    if (inMap(x + dx, y + dy)) fn(idx(x + dx, y + dy));
  }
}
function canTill(i) { return farmable[i] === 1 && !G.objs[i] && !G.decor[i] && !G.plots[i]; }
function canPlant(i, cropId) {
  if (!farmable[i] || G.objs[i] || G.decor[i]) return false;
  var pl = G.plots[i];
  if (pl && pl.c) return false;
  return G.tox[i] <= CROPS[cropId].max;
}
function plotStage(pl) {
  if (!pl || !pl.c) return -1;
  if (pl.r) return 3;
  if (pl.a <= 0) return 0;
  return pl.a / CROPS[pl.c].days < 0.5 ? 1 : 2;
}
function sheltered(i) {
  var x = i % MW, y = (i / MW) | 0;
  for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
    if (inMap(x + dx, y + dy) && G.decor[idx(x + dx, y + dy)] === 'fence') return true;
  }
  return false;
}

/* ---------- paths (A*) ---------- */
function findPath(sx, sy, goals) {
  if (!goals.length) return null;
  var goalSet = {};
  goals.forEach(function (g) { goalSet[idx(g[0], g[1])] = 1; });
  var start = idx(sx, sy);
  if (goalSet[start]) return [];
  var gs = new Float64Array(NT), from = new Int32Array(NT), closed = new Uint8Array(NT), heap = [];
  gs.fill(1e9); from.fill(-1);
  function h(x, y) {
    var best = 1e9;
    for (var i = 0; i < goals.length; i++) {
      var dx = Math.abs(goals[i][0] - x), dy = Math.abs(goals[i][1] - y);
      var d = Math.max(dx, dy) + 0.414 * Math.min(dx, dy);
      if (d < best) best = d;
    }
    return best;
  }
  function push(i, f) {
    var n = heap.length; heap.push([f, i]);
    while (n > 0) { var p = (n - 1) >> 1; if (heap[p][0] <= heap[n][0]) break; var t = heap[p]; heap[p] = heap[n]; heap[n] = t; n = p; }
  }
  function pop() {
    var top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      var n = 0;
      for (;;) {
        var l = n * 2 + 1, r = l + 1, m = n;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === n) break;
        var t = heap[m]; heap[m] = heap[n]; heap[n] = t; n = m;
      }
    }
    return top[1];
  }
  gs[start] = 0; push(start, h(sx, sy));
  while (heap.length) {
    var cur = pop();
    if (closed[cur]) continue;
    closed[cur] = 1;
    if (goalSet[cur]) {
      var path = [];
      for (var c = cur; c !== start; c = from[c]) path.push(c);
      return path.reverse();
    }
    var cx = cur % MW, cy = (cur / MW) | 0;
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      var nx = cx + dx, ny = cy + dy;
      if (!passable(nx, ny)) continue;
      if (dx && dy && (!passable(cx + dx, cy) || !passable(cx, cy + dy))) continue;
      var ni = idx(nx, ny);
      var ng = gs[cur] + (dx && dy ? 1.414 : 1);
      if (ng < gs[ni]) { gs[ni] = ng; from[ni] = cur; push(ni, ng + h(nx, ny)); }
    }
  }
  return null;
}
/* passable tiles from which a rectangle can be reached */
function reachTiles(x, y, w, h, includeSelf) {
  var out = [];
  for (var yy = y - 1; yy <= y + h; yy++) for (var xx = x - 1; xx <= x + w; xx++) {
    var inside = xx >= x && xx < x + w && yy >= y && yy < y + h;
    if (inside && !includeSelf) continue;
    if (passable(xx, yy)) out.push([xx, yy]);
  }
  return out;
}

/* empty building lots take the colour of the land around them */
function settleLots() {
  for (var i = 0; i < NT; i++) {
    if (terrain[i] !== 0 || farmable[i]) continue;
    var sum = 0, n = 0;
    neighbors(i, 3, function (j) { if (farmable[j]) { sum += G.tox[j]; n++; } });
    if (n) G.tox[i] = Math.round(sum / n);
  }
}
/* ---------- weather and nights ---------- */
function rollWeather(day, green) {
  if (day <= 2) return day === 2 ? 'overcast' : 'clear';
  var r = Math.random();
  var dust = Math.max(0.05, 0.17 * (1 - green / 50)), acid = Math.max(0.02, 0.1 * (1 - green / 45));
  var rain = green >= 2 ? 0.14 + green / 300 : 0;
  if (r < dust) return 'dust'; r -= dust;
  if (r < acid) return 'acid'; r -= acid;
  if (r < rain) return 'rain'; r -= rain;
  return r < 0.18 ? 'overcast' : 'clear';
}
function nightPass() {
  var rep = { greenBefore: G.green, weather: G.weather, grew: 0, ripe: 0, stalled: 0, dusted: 0, trees: 0, notes: [] };
  withZone('home', function () { nightFarm(rep); });
  nightOutside(rep);
  return nightMorning(rep);
}
function nightFarm(rep) {
  var delta = new Float32Array(NT), i, keys = Object.keys(G.plots);
  keys.forEach(function (k) {
    var i = +k, pl = G.plots[i];
    if (!pl.c) return;
    var wet = pl.w || G.weather === 'rain';
    if (!wet) { rep.stalled++; return; }
    var c = CROPS[pl.c];
    delta[i] += c.clean[0];
    if (c.clean[1]) neighbors(i, 1, function (j) { delta[j] += c.clean[1]; });
    if (pl.r) return;
    if (G.weather === 'dust' && !sheltered(i) && Math.random() < 0.45) { rep.dusted++; return; }
    if (G.tox[i] > c.max + 8) { rep.stalled++; return; }
    pl.a++; rep.grew++;
    if (pl.a >= c.days) { pl.r = 1; rep.ripe++; }
  });
  Object.keys(G.decor).forEach(function (k) {
    if (G.decor[k] !== 'shroom') return;
    delta[+k] += 6;
    neighbors(+k, 2, function (j) { delta[j] += 4; });
  });
  if (G.built.pump) {
    G.pond = Math.min(1, G.pond + 0.12);
    for (i = 0; i < NT; i++) {
      var x = i % MW, y = (i / MW) | 0, dx = (x - HOME_POND[0]) / 5, dy = (y - HOME_POND[1]) / 4;
      if (dx * dx + dy * dy < 2.6) delta[i] += 4 * G.pond;
    }
  }
  Object.keys(G.objs).forEach(function (k) {
    if (G.objs[k][0] === OBJ.TREE) neighbors(+k, 1, function (j) { delta[j] += 2; });
  });
  if (G.pear) neighbors(G.pear, 2, function (j) { delta[j] += 3; });
  for (i = 0; i < NT; i++) {
    if (!farmable[i]) continue;
    if (delta[i] > 0) G.tox[i] = Math.max(0, G.tox[i] - Math.min(22, Math.round(delta[i])));
    if (G.weather === 'acid' && G.tox[i] >= 22) G.tox[i] = Math.min(99, G.tox[i] + 2);
  }
  var healthy = new Uint8Array(NT);
  for (i = 0; i < NT; i++) healthy[i] = farmable[i] && G.tox[i] < 30 ? 1 : 0;
  for (i = 0; i < NT; i++) {
    if (!farmable[i] || G.tox[i] < 8) continue;
    var n = 0;
    neighbors(i, 1, function (j) { n += healthy[j]; });
    if (n >= 5) G.tox[i] = Math.max(0, G.tox[i] - 8);
    else if (n >= 3) G.tox[i] = Math.max(0, G.tox[i] - 3);
  }
  Object.keys(G.objs).forEach(function (k) {
    var o = G.objs[k];
    if (o[0] === OBJ.DEADTREE && G.tox[+k] <= 24 && Math.random() < 0.35) { o[0] = OBJ.TREE; o[1] = OBJ_INFO[OBJ.TREE].hp; rep.trees++; }
  });
  if (G.weather === 'dust' || Math.random() < 0.3) {
    var drop = G.weather === 'dust' ? 4 : 2;
    for (var t = 0; t < 60 && drop > 0; t++) {
      var rx = 2 + Math.floor(Math.random() * (MW - 4)), ry = 3 + Math.floor(Math.random() * (MH - 6)), ri = idx(rx, ry);
      if (!farmable[ri] || G.objs[ri] || G.decor[ri] || G.plots[ri] || G.tox[ri] < 40) continue;
      var type = Math.random() < 0.55 ? OBJ.SCRAP : OBJ.LOG;
      G.objs[ri] = [type, OBJ_INFO[type].hp, Math.floor(Math.random() * 3)];
      drop--;
    }
  }
  settleLots();
  Object.keys(G.plots).forEach(function (k) {
    var pl = G.plots[k];
    pl.w = G.next === 'rain' ? 1 : 0;
    if (!pl.c && Math.random() < 0.2) delete G.plots[k];
  });
  Object.keys(G.decor).forEach(function (k) {
    if (G.decor[k] === 'sprinkler') neighbors(+k, 1, function (j) { if (G.plots[j]) G.plots[j].w = 1; });
  });
}
function nightMorning(rep) {
  G.day++;
  G.min = 0;
  G.weather = G.next;
  updateGreen();
  G.next = rollWeather(G.day + 1, G.green);
  G.barrel = G.weather === 'rain' ? 48 : Math.max(G.barrel, 24);
  G.hp = 100;
  if (G.built.shed && G.day % 3 === 0) {
    var bag = anyOf([['s_bean', 3], ['s_moon', 2], ['s_potato', 4], ['s_scrub', 4]]);
    give(bag[0], bag[1]);
    rep.notes.push('Nettie left ' + bag[1] + ' ' + ITEMS[bag[0]].n.toLowerCase() + ' on your step.');
  }
  if (G.pear && G.day - (G.flags.pearDay || 0) === 6) rep.notes.push("The pear sapling put out its first leaves.");
  if (G.day === 4 && !G.built.home) rep.notes.push("You've patched the worst holes in the shack.");
  if (rep.woods) rep.notes.push(rep.woods === 1 ? 'A dead tree by the creek put out leaves.' : rep.woods + ' dead trees by the creek put out leaves.');
  eventsMorning(rep);
  rep.greenAfter = G.green;
  return rep;
}

/* ---------- goals ---------- */
var GOALS = [
  { t: 'Clear 4 piles of debris', p: function () { return Math.min(4, G.stats.cleared || 0) + '/4'; }, done: function () { return (G.stats.cleared || 0) >= 4; } },
  { t: 'Plant 6 cleaning crops', p: function () { return Math.min(6, G.stats.planted || 0) + '/6'; }, done: function () { return (G.stats.planted || 0) >= 6; } },
  { t: 'Water 6 seedlings', p: function () { return Math.min(6, G.stats.watered || 0) + '/6'; }, done: function () { return (G.stats.watered || 0) >= 6; } },
  { t: 'Patch the radio at the workbench (4 scrap)', done: function () { return !!G.built.radio; } },
  { t: 'Go inside the shack and sleep', done: function () { return G.day >= 2; } },
  { t: 'Say hello to Juniper', done: function () { return G.npc.juniper.pts > 0; } },
  { t: 'Take the east lane to Harlow Street', done: function () { return !!(G.seenZone && G.seenZone.street); } },
  { t: 'Search the old pharmacy, up the north road', done: function () { return (G.stats.ruins || 0) >= 1; } },
  { t: 'Repair the water pump (8 scrap, 2 parts)', done: function () { return !!G.built.pump; } },
  { t: 'Build the cookfire on Harlow Street', done: function () { return !!G.built.fire; } },
  { t: 'Share an evening meal in the square (after 6 pm)', done: function () { return (G.stats.meals || 0) >= 1; } },
  { t: 'Follow the west path to the creek', done: function () { return !!(G.seenZone && G.seenZone.creek); } },
  { t: 'Walk the south road to the trading post', done: function () { return !!(G.seenZone && G.seenZone.post); } },
  { t: 'Turn 10% of the valley green', p: function () { return Math.floor(G.green) + '/10%'; }, done: function () { return G.green >= 10; } },
  { t: 'Reach 4 hearts with someone', done: function () { return PIDS.some(function (id) { return hearts(id) >= 4; }); } },
  { t: 'Rebuild the cabin', done: function () { return !!G.built.home; } },
  { t: 'Turn 35% of the valley green', p: function () { return Math.floor(G.green) + '/35%'; }, done: function () { return G.green >= 35; } },
  { t: 'Keep making it beautiful', done: function () { return false; } }
];
