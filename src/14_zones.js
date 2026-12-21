/* zones: every place you can stand, how the places join up, and how neighbors walk between them.
   One zone is live at a time: its size, terrain and state sit in the shared globals (MW, terrain, G.objs...).
   Terrain: 0 soil, 1 road, 2 water, 3 ridge, 4 floor, 5 wall, 6 path, 7 bridge, 8 pavement. */
var Z = 'home', ZONE = null;
var ZT = {}, ZTOX = {};
var ground = new Uint8Array(0), exitAt = new Uint8Array(0);
var BLOCKS = [0, 0, 1, 1, 0, 1, 0, 0, 0];

function painter(w, h) {
  var t = new Uint8Array(w * h);
  return {
    w: w, h: h, t: t,
    set: function (x, y, v) { if (x >= 0 && y >= 0 && x < w && y < h) t[y * w + x] = v; },
    get: function (x, y) { return x < 0 || y < 0 || x >= w || y >= h ? 3 : t[y * w + x]; },
    rect: function (x0, y0, x1, y1, v) { for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) this.set(x, y, v); }
  };
}
function rimRidge(p, seed) {
  for (var y = 0; y < p.h; y++) for (var x = 0; x < p.w; x++) {
    if (x === 0 || y === 0 || x === p.w - 1 || y === p.h - 1 || ((x === 1 || x === p.w - 2 || y === 1) && hash2(x, y, seed) < 0.45)) p.set(x, y, 3);
  }
}
function roomPaint(p, z) {
  p.rect(0, 0, p.w - 1, p.h - 1, 4);
  p.rect(0, 0, p.w - 1, 1, 5);
  p.rect(0, 0, 0, p.h - 1, 5); p.rect(p.w - 1, 0, p.w - 1, p.h - 1, 5);
  p.rect(0, p.h - 1, p.w - 1, p.h - 1, 5);
  p.set(z.mat, p.h - 1, 4);
}
function isHomePond(x, y) {
  var dx = (x - 10) / 5, dy = (y - 37) / 4;
  return dx * dx + dy * dy + (vnoise(x * 0.7, y * 0.7, 3) - 0.5) * 0.35 < 1;
}
function creekX(y) { return Math.round(15 + 3 * Math.sin(y * 0.25)); }
function isPool(x, y) { var dx = (x - 6) / 3, dy = (y - 31) / 2.5; return dx * dx + dy * dy < 1; }
function soilNoise(x, y, s, base, spread) { return base + vnoise(x / 5.5, y / 5.5, s) * spread; }

/* ---------- the outdoor places ---------- */
var ZONES = {
  home: {
    n: 'Homestead', w: 46, h: 48, farm: true, seed: 11, start: [16, 19],
    paint: function (p) {
      rimRidge(p, 11);
      for (var y = 0; y < p.h; y++) for (var x = 0; x < p.w; x++) if (isHomePond(x, y)) p.set(x, y, 2);
      p.rect(38, 0, 39, 47, 1);
      p.rect(40, 20, 45, 21, 1);
      p.rect(0, 30, 4, 30, 6);
      p.rect(16, 16, 16, 18, 6); p.rect(17, 18, 37, 18, 6);
    },
    dash: [['v', 39, 0, 48], ['h', 21, 40, 46]],
    links: [
      { to: 'district', edge: true, tiles: [[38, 0], [39, 0]], at: [38, 0], arrive: [38, 2], label: 'Old District', side: 'n' },
      { to: 'post', edge: true, tiles: [[38, 47], [39, 47]], at: [39, 47], arrive: [39, 45], label: 'Trading post', side: 's' },
      { to: 'street', edge: true, tiles: [[45, 20], [45, 21]], at: [45, 21], arrive: [43, 21], label: 'Harlow Street', side: 'e' },
      { to: 'creek', edge: true, tiles: [[0, 30]], at: [0, 30], arrive: [2, 30], label: 'Creek and woods', side: 'w' },
      { to: 'home_in', at: [16, 16], arrive: [16, 17] }
    ],
    structs: [
      { id: 'shack', x: 15, y: 13, w: 4, h: 3, door: 'home_in', n: 'The shack' },
      { id: 'radio', x: 20, y: 10, w: 2, h: 2, n: 'Radio tower' },
      { id: 'bench', x: 20, y: 14, w: 2, h: 1, n: 'Workbench' },
      { id: 'barrel', x: 14, y: 15, w: 1, h: 1, n: 'Rain barrel' },
      { id: 'pump', x: 17, y: 36, w: 1, h: 1, n: 'Water pump' },
      { id: 'pondbank', x: 15, y: 39, w: 1, h: 1, n: 'Fishing spot on the pond', show: function () { return !!(G && G.built && G.built.pump); } }
    ]
  },

  street: {
    n: 'Harlow Street', w: 48, h: 34, seed: 23, start: [2, 16],
    paint: function (p) {
      rimRidge(p, 23);
      p.rect(1, 13, 46, 14, 8); p.rect(1, 17, 46, 18, 8);
      p.rect(16, 19, 30, 27, 8);
      p.rect(0, 15, 46, 16, 1);
    },
    dash: [['h', 16, 0, 47]],
    tox: function (x, y, g) { return Math.max(18, soilNoise(x, y, 24, 60, 24) - g * 0.6); },
    links: [
      { to: 'home', edge: true, tiles: [[0, 15], [0, 16]], at: [0, 16], arrive: [2, 16], label: 'Homestead', side: 'w' },
      { to: 'clinic_in', at: [4, 13], arrive: [4, 14] },
      { to: 'shop_in', at: [10, 13], arrive: [10, 14] },
      { to: 'hall_in', at: [19, 13], arrive: [19, 14] },
      { to: 'nettie_in', at: [26, 13], arrive: [26, 14] }
    ],
    structs: [
      { id: 'h_juniper', kind: 'house', who: 'juniper', proj: 'clinic', door: 'clinic_in', x: 3, y: 10, w: 4, h: 3, sign: 'cross', n: "Juniper's house", nb: "Juniper's clinic", look: { roof: '#8c3d32', wall: '#d8d0bc', door: '#7a3a2a' } },
      { id: 'h_cal', kind: 'house', who: 'cal', proj: 'shop', door: 'shop_in', x: 9, y: 10, w: 4, h: 3, sign: 'gear', n: "Cal's house", nb: "Cal's workshop", look: { roof: '#55626a', wall: '#8a7460', door: '#3f4c56' } },
      { id: 'h_hall', kind: 'house', who: 'ines', proj: 'hall', door: 'hall_in', x: 16, y: 10, w: 7, h: 3, sign: 'note', n: 'The old meeting hall', nb: 'Harlow meeting hall', look: { roof: '#6f2f27', wall: '#b89a6a', door: '#5a3422' } },
      { id: 'h_nettie', kind: 'house', who: 'nettie', door: 'nettie_in', x: 25, y: 10, w: 4, h: 3, n: "Nettie's house", look: { roof: '#5d4a6a', wall: '#a98e6a', door: '#4a3a52' } },
      { id: 'shed', x: 30, y: 11, w: 3, h: 2, need: 'shed', n: "Nettie's seed shed" },
      { id: 'h_empty1', kind: 'house', x: 35, y: 10, w: 4, h: 3, n: 'Empty house', look: { roof: '#6a5a4a', wall: '#8a8274', door: '#4a3a2c' } },
      { id: 'h_empty2', kind: 'house', x: 41, y: 10, w: 4, h: 3, n: 'Empty house', look: { roof: '#4f5a50', wall: '#9a8a70', door: '#3a3026' } },
      { id: 'ruin1', kind: 'shell', v: 0, x: 3, y: 20, w: 5, h: 3, n: 'Burned-out store' },
      { id: 'ruin2', kind: 'shell', v: 1, x: 9, y: 20, w: 5, h: 3, n: 'Collapsed bank' },
      { id: 'ruin3', kind: 'shell', v: 2, x: 33, y: 20, w: 5, h: 3, n: 'Gutted diner' },
      { id: 'ruin4', kind: 'shell', v: 0, x: 40, y: 20, w: 5, h: 3, n: 'Old laundromat' },
      { id: 'board', x: 18, y: 20, w: 2, h: 1, n: 'Notice board' },
      { id: 'fire', x: 22, y: 22, w: 1, h: 1, need: 'fire', n: 'Cookfire' },
      { id: 'table', x: 24, y: 22, w: 2, h: 1, need: 'fire', n: 'Long table' },
      { id: 'slamp', x: 7, y: 18, w: 1, h: 1, n: 'Streetlamp' },
      { id: 'slamp', x: 14, y: 18, w: 1, h: 1, n: 'Streetlamp' },
      { id: 'slamp', x: 32, y: 18, w: 1, h: 1, n: 'Streetlamp' },
      { id: 'slamp', x: 39, y: 18, w: 1, h: 1, n: 'Streetlamp' }
    ]
  },

  district: {
    n: 'Old District', w: 46, h: 32, seed: 37, start: [22, 29],
    paint: function (p) {
      rimRidge(p, 37);
      p.rect(22, 12, 23, 31, 1);
      p.rect(4, 12, 41, 13, 1);
      p.rect(8, 8, 9, 11, 1); p.rect(35, 8, 36, 11, 1);
    },
    dash: [['v', 23, 14, 32], ['h', 13, 4, 42]],
    tox: function (x, y, g) { return Math.max(40, soilNoise(x, y, 38, 76, 20) - g * 0.35); },
    links: [
      { to: 'home', edge: true, tiles: [[22, 31], [23, 31]], at: [22, 31], arrive: [22, 29], label: 'Homestead', side: 's' }
    ],
    structs: [
      { id: 'pharmacy', x: 6, y: 5, w: 5, h: 3, n: 'Old pharmacy' },
      { id: 'depot', x: 33, y: 5, w: 5, h: 3, n: 'Waterworks depot' },
      { id: 'car', x: 13, y: 16, w: 3, h: 2, n: 'Wrecked sedan' },
      { id: 'school', x: 14, y: 4, w: 5, h: 3, n: 'Harlow school' },
      { id: 'shell2', kind: 'shell', v: 2, x: 24, y: 3, w: 5, h: 3, n: 'Fallen theater' },
      { id: 'shell3', kind: 'shell', v: 0, x: 3, y: 18, w: 5, h: 3, n: 'Hardware store, picked clean' },
      { id: 'shell4', kind: 'shell', v: 1, x: 30, y: 18, w: 5, h: 3, n: 'Bus depot' },
      { id: 'shell5', kind: 'shell', v: 2, x: 38, y: 18, w: 5, h: 3, n: 'Apartment block' }
    ]
  },

  creek: {
    n: 'Creek and woods', w: 40, h: 40, seed: 53, start: [37, 29],
    paint: function (p) {
      rimRidge(p, 53);
      for (var y = 0; y < p.h; y++) {
        var cx = creekX(y);
        for (var x = cx - 1; x <= cx + 1; x++) p.set(x, y, 2);
        for (var x2 = 0; x2 < p.w; x2++) if (isPool(x2, y)) p.set(x2, y, 2);
      }
      if (G && G.built && G.built.bridge) { var bx = creekX(20); p.rect(bx - 1, 20, bx + 1, 20, 7); }
      p.rect(19, 29, 39, 29, 6);
      p.rect(25, 12, 25, 28, 6);
    },
    tox: function (x, y, g) { return Math.max(4, soilNoise(x, y, 54, 56, 22) + (x < creekX(y) ? 6 : 0) - g * 1.4); },
    links: [
      { to: 'home', edge: true, tiles: [[39, 29]], at: [39, 29], arrive: [37, 29], label: 'Homestead', side: 'e' },
      { to: 'theo_in', at: [25, 11], arrive: [25, 12] }
    ],
    structs: [
      { id: 'h_theo', kind: 'house', who: 'theo', door: 'theo_in', x: 24, y: 8, w: 4, h: 3, sign: 'fish', cabin: true, n: "Theo's cabin", look: { roof: '#4f4034', wall: '#7a5434', door: '#3a2a1e' } },
      { id: 'dock', x: 19, y: 28, w: 2, h: 1, n: 'Fishing dock' },
      { id: 'bridge', x: 11, y: 20, w: 3, h: 1, walk: true, show: function () { return !G.built.bridge; }, n: 'Broken footbridge' },
      { id: 'rock', x: 9, y: 31, w: 1, h: 1, n: 'Flat rock by the deep pool' }
    ]
  },

  post: {
    n: 'Trading post', w: 40, h: 30, seed: 71, start: [19, 2],
    paint: function (p) {
      rimRidge(p, 71);
      p.rect(8, 12, 31, 16, 8);
      p.rect(19, 0, 20, 16, 1);
      p.rect(1, 17, 38, 18, 1);
    },
    dash: [['v', 20, 0, 17], ['h', 18, 1, 39]],
    tox: function (x, y, g) { return Math.max(30, soilNoise(x, y, 72, 70, 18) - g * 0.4); },
    links: [
      { to: 'home', edge: true, tiles: [[19, 0], [20, 0]], at: [19, 0], arrive: [19, 2], label: 'Homestead', side: 'n' },
      { to: 'store_in', at: [14, 12], arrive: [14, 13] }
    ],
    structs: [
      { id: 'h_odette', kind: 'house', who: 'odette', door: 'store_in', x: 12, y: 9, w: 6, h: 3, store: true, n: "Odette's trading post", look: { roof: '#7a3a2a', wall: '#c2a878', door: '#4a3424' } },
      { id: 'pumps', x: 22, y: 11, w: 3, h: 1, n: 'Fuel pumps' },
      { id: 'rig', x: 26, y: 9, w: 5, h: 3, n: "Odette's rig" },
      { id: 'pbench', x: 9, y: 12, w: 2, h: 1, n: 'Bench' },
      { id: 'cart', x: 24, y: 20, w: 3, h: 2, show: function () { return traderHere(); }, n: "Hollis's cart" },
      { id: 'billboard', x: 4, y: 20, w: 5, h: 3, n: 'Faded billboard' }
    ]
  }
};

/* ---------- the rooms ---------- */
function room(id, o) {
  var mat = o.mat, h = o.h;
  ZONES[id] = {
    n: o.n, w: o.w, h: h, indoor: true, mat: mat, pal: o.pal, windows: o.windows || [], rugs: o.rugs || [], start: [mat, h - 2],
    paint: function (p, z) { roomPaint(p, z); },
    links: [{ to: o.out, edge: true, tiles: [[mat, h - 1]], at: [mat, h - 1], arrive: [mat, h - 2], label: 'Outside', side: 's' }],
    structs: o.furn.map(function (f) { f.kind = 'furn'; return f; })
  };
}
room('home_in', {
  n: 'Your cabin', out: 'home', w: 10, h: 8, mat: 5, windows: [3, 7], rugs: [{ x: 3, y: 4, w: 4, h: 2, show: function () { return G.built.home; } }],
  pal: { floor: [122, 90, 62], wall: [106, 76, 56] },
  furn: [
    { id: 'bed', f: 'bed', x: 1, y: 2, w: 2, h: 2, n: 'Your bed' },
    { id: 'stove', f: 'stove', x: 7, y: 2, w: 1, h: 1, n: 'Stove' },
    { id: 'htable', f: 'table', x: 4, y: 3, w: 2, h: 1, n: 'Table' },
    { id: 'hshelf', f: 'shelf', x: 8, y: 2, w: 1, h: 1, n: 'Shelf' },
    { id: 'hplant', f: 'plant', x: 8, y: 5, w: 1, h: 1, show: function () { return G.built.home; }, n: 'Potted mustard' }
  ]
});
room('clinic_in', {
  n: "Juniper's", out: 'street', w: 11, h: 8, mat: 4, windows: [6], rugs: [],
  pal: { floor: [168, 160, 140], wall: [196, 188, 166] },
  furn: [
    { id: 'cot1', f: 'cot', x: 1, y: 2, w: 1, h: 2, n: 'Cot' },
    { id: 'cot2', f: 'cot', x: 3, y: 2, w: 1, h: 2, n: 'Cot' },
    { id: 'cabinet', f: 'cabinet', x: 7, y: 2, w: 2, h: 1, n: 'Medicine cabinet' },
    { id: 'desk', f: 'desk', x: 6, y: 4, w: 2, h: 1, n: "Juniper's desk" },
    { id: 'cplant', f: 'plant', x: 9, y: 5, w: 1, h: 1, show: function () { return G.built.clinic; }, n: 'A real plant' }
  ]
});
room('shop_in', {
  n: "Cal's", out: 'street', w: 11, h: 8, mat: 5, windows: [4],
  pal: { floor: [112, 104, 96], wall: [120, 106, 92] },
  furn: [
    { id: 'wbench', f: 'workbench', x: 1, y: 2, w: 3, h: 1, n: "Cal's bench" },
    { id: 'radioset', f: 'radioset', x: 6, y: 2, w: 2, h: 1, n: 'Radio set' },
    { id: 'pipes', f: 'pipes', x: 9, y: 2, w: 1, h: 2, n: 'Pipe rack' },
    { id: 'cot3', f: 'cot', x: 9, y: 5, w: 1, h: 2, n: "Cal's cot" }
  ]
});
room('nettie_in', {
  n: "Nettie's", out: 'street', w: 10, h: 8, mat: 4, windows: [7], rugs: [{ x: 4, y: 4, w: 3, h: 2 }],
  pal: { floor: [130, 98, 72], wall: [132, 108, 128] },
  furn: [
    { id: 'jars1', f: 'jars', x: 1, y: 2, w: 3, h: 1, n: 'Seed jars' },
    { id: 'jars2', f: 'jars', x: 5, y: 2, w: 2, h: 1, n: 'More seed jars' },
    { id: 'ncot', f: 'cot', x: 8, y: 2, w: 1, h: 2, n: "Nettie's bed" },
    { id: 'rocker', f: 'rocker', x: 7, y: 5, w: 1, h: 1, n: 'Rocking chair' },
    { id: 'nstove', f: 'stove', x: 1, y: 5, w: 1, h: 1, n: 'Stove' }
  ]
});
room('hall_in', {
  n: 'The hall', out: 'street', w: 14, h: 9, mat: 7, windows: [2, 11],
  pal: { floor: [138, 104, 70], wall: [150, 120, 84] },
  furn: [
    { id: 'stage', f: 'stage', x: 4, y: 2, w: 6, h: 2, n: 'Stage' },
    { id: 'piano', f: 'piano', x: 11, y: 2, w: 2, h: 1, n: 'Upright piano' },
    { id: 'icot', f: 'cot', x: 1, y: 2, w: 1, h: 2, n: "Ines's cot" },
    { id: 'pew1', f: 'pew', x: 2, y: 5, w: 4, h: 1, n: 'Bench' },
    { id: 'pew2', f: 'pew', x: 8, y: 5, w: 4, h: 1, n: 'Bench' }
  ]
});
room('theo_in', {
  n: "Theo's", out: 'creek', w: 9, h: 7, mat: 4, windows: [2],
  pal: { floor: [116, 84, 56], wall: [96, 70, 48] },
  furn: [
    { id: 'tcot', f: 'cot', x: 1, y: 2, w: 1, h: 2, n: "Theo's bunk" },
    { id: 'carvings', f: 'carvings', x: 3, y: 2, w: 2, h: 1, n: 'Carved birds' },
    { id: 'rods', f: 'rods', x: 5, y: 2, w: 1, h: 1, n: 'Fishing rods' },
    { id: 'tstove', f: 'stove', x: 7, y: 2, w: 1, h: 1, n: 'Wood stove' }
  ]
});
room('store_in', {
  n: "Odette's", out: 'post', w: 12, h: 8, mat: 6, windows: [9],
  pal: { floor: [126, 104, 78], wall: [140, 112, 78] },
  furn: [
    { id: 'counter', f: 'counter', x: 3, y: 4, w: 5, h: 1, n: 'Counter' },
    { id: 'goods1', f: 'goods', x: 1, y: 2, w: 4, h: 1, n: 'Shelves' },
    { id: 'goods2', f: 'goods', x: 6, y: 2, w: 3, h: 1, n: 'Shelves' },
    { id: 'ocot', f: 'cot', x: 10, y: 2, w: 1, h: 2, n: "Odette's cot" },
    { id: 'crates', f: 'crates', x: 10, y: 5, w: 1, h: 1, n: 'Crates' }
  ]
});

/* ---------- terrain per zone ---------- */
function buildZoneTerrain(id) {
  var z = ZONES[id], w = z.w, h = z.h, n = w * h, i;
  var p = painter(w, h);
  z.paint(p, z);
  var reserved = new Uint8Array(n), ex = new Uint8Array(n), gr = new Uint8Array(n), fm = new Uint8Array(n), fc = 0;
  z.structs.forEach(function (s) { for (var y = s.y; y < s.y + s.h; y++) for (var x = s.x; x < s.x + s.w; x++) reserved[y * w + x] = 1; });
  for (i = 0; i < n; i++) {
    gr[i] = p.t[i] === 0 && !reserved[i] ? 1 : 0;
    fm[i] = z.farm && gr[i] ? 1 : 0;
    fc += fm[i];
  }
  z.links.forEach(function (l, k) { if (l.edge) l.tiles.forEach(function (t) { ex[t[1] * w + t[0]] = k + 1; }); });
  return { terrain: p.t, ground: gr, farmable: fm, farmCount: fc, exitAt: ex };
}
function zoneGeo(id) { return ZT[id] || (ZT[id] = buildZoneTerrain(id)); }
/* soil colour outside the farm: worked out from the valley's green, not saved */
function zoneTox(id) {
  var z = ZONES[id], g = G ? G.green : 0, seed = G ? G.seed : 0, c = ZTOX[id];
  if (c && c.g === g && c.seed === seed) return c.tox;
  var tox = new Array(z.w * z.h);
  for (var y = 0; y < z.h; y++) for (var x = 0; x < z.w; x++) tox[y * z.w + x] = z.tox ? clamp(Math.round(z.tox(x, y, g)), 0, 99) : 50;
  ZTOX[id] = { g: g, seed: seed, tox: tox };
  return tox;
}
function setZoneGeometry(id) {
  Z = id; ZONE = ZONES[id];
  MW = ZONE.w; MH = ZONE.h; NT = MW * MH;
  var t = zoneGeo(id);
  terrain = t.terrain; farmable = t.farmable; ground = t.ground; farmCount = t.farmCount; exitAt = t.exitAt;
  solidStruct = new Uint8Array(NT);
  STRUCTS = ZONE.structs;
  CH_W = Math.ceil(MW / CH_T); CH_H = Math.ceil(MH / CH_T);
  chunks = [];
}
function zoneState(id) {
  if (!G.zones) G.zones = {};
  var st = G.zones[id];
  if (!st) {
    st = G.zones[id] = { objs: {}, plots: {}, decor: {} };
    if (ZONES[id].debris) ZONES[id].debris(st, makeRng((G.seed ^ hash2(id.length, id.charCodeAt(0), 5) * 1e9) >>> 0));
  }
  return st;
}
function useZone(id) {
  setZoneGeometry(id);
  var st = zoneState(id);
  G.objs = st.objs; G.plots = st.plots; G.decor = st.decor;
  G.tox = st.tox || zoneTox(id);
  refreshSolid();
}
function withZone(id, fn) {
  var prev = Z;
  useZone(id);
  try { fn(); } finally { useZone(prev); }
}
function linkTo(from, to) {
  var ls = ZONES[from].links;
  for (var i = 0; i < ls.length; i++) if (ls[i].to === to) return ls[i];
  return null;
}
/* the next place to walk through on the way from one zone to another */
function nextHop(from, to) {
  if (from === to) return to;
  var prev = {}, q = [from], seen = {};
  seen[from] = 1;
  while (q.length) {
    var cur = q.shift();
    if (cur === to) break;
    ZONES[cur].links.forEach(function (l) { if (!seen[l.to]) { seen[l.to] = 1; prev[l.to] = cur; q.push(l.to); } });
  }
  if (!seen[to]) return null;
  var step = to;
  while (prev[step] !== from) step = prev[step];
  return step;
}
function zoneLabel(id) {
  var short = { home: 'Homestead', street: 'Harlow Street', district: 'Old District', creek: 'Creek and woods', post: 'Trading post' };
  return short[id] || ZONES[id].n;
}

/* ---------- debris and nightly changes away from the farm ---------- */
function scatter(st, rng, table, skip) {
  for (var i = 0; i < NT; i++) {
    if (!ground[i] || (skip && skip(i % MW, (i / MW) | 0))) continue;
    var r = rng(), acc = 0;
    for (var k = 0; k < table.length; k++) {
      acc += table[k][1];
      if (r < acc) { var type = table[k][0]; st.objs[i] = [type, type === OBJ.BUSH ? (rng() < 0.5 ? 1 : 0) : OBJ_INFO[type].hp, Math.floor(rng() * 3)]; break; }
    }
  }
}
/* keep paths, doors and the places people stand clear of junk */
function nearLinks(x, y) {
  return ZONE.links.some(function (l) { return Math.abs(l.at[0] - x) <= 1 && Math.abs(l.at[1] - y) <= 1 || Math.abs(l.arrive[0] - x) <= 1 && Math.abs(l.arrive[1] - y) <= 1; }) ||
    STRUCTS.some(function (s) { return x >= s.x - 1 && x <= s.x + s.w && y >= s.y - 1 && y <= s.y + s.h; }) ||
    PIDS.some(function (id) { return SCHEDULE[id].some(function (s) { return s[1] === Z && Math.abs(s[2] - x) <= 1 && Math.abs(s[3] - y) <= 1; }); });
}
ZONES.street.debris = function (st, rng) {
  scatter(st, rng, [[OBJ.RUBBLE, 0.07], [OBJ.SCRAP, 0.05], [OBJ.BOULDER, 0.015], [OBJ.DEADTREE, 0.02]], function (x, y) { return nearLinks(x, y) || (x >= 15 && x <= 31 && y >= 18 && y <= 28); });
};
ZONES.district.debris = function (st, rng) {
  scatter(st, rng, [[OBJ.RUBBLE, 0.14], [OBJ.SCRAP, 0.08], [OBJ.BOULDER, 0.03], [OBJ.DEADTREE, 0.02]], nearLinks);
};
ZONES.creek.debris = function (st, rng) {
  scatter(st, rng, [[OBJ.DEADTREE, 0.15], [OBJ.LOG, 0.05], [OBJ.BUSH, 0.035], [OBJ.BOULDER, 0.015]], function (x, y) { return nearLinks(x, y) || terrainNear(x, y, 6, 1) || terrainNear(x, y, 2, 1); });
};
ZONES.post.debris = function (st, rng) {
  scatter(st, rng, [[OBJ.RUBBLE, 0.04], [OBJ.SCRAP, 0.035], [OBJ.BOULDER, 0.02], [OBJ.DEADTREE, 0.02]], function (x, y) { return nearLinks(x, y) || (x >= 22 && x <= 28 && y >= 19 && y <= 23); });
};
function terrainNear(x, y, t, r) {
  for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) if (inMap(x + dx, y + dy) && terrain[idx(x + dx, y + dy)] === t) return true;
  return false;
}
/* overnight: the woods drop more deadwood and the bushes fruit, scavengers' leavings turn up in the old district */
function nightOutside(rep) {
  ['street', 'district', 'creek', 'post'].forEach(function (id) {
    if (!G.zones || !G.zones[id]) return;
    withZone(id, function () {
      var keys = Object.keys(G.objs), n = keys.length;
      keys.forEach(function (k) {
        var o = G.objs[k];
        if (o[0] === OBJ.DEADTREE && G.tox[+k] <= 24 && Math.random() < 0.3) { o[0] = OBJ.TREE; o[1] = OBJ_INFO[OBJ.TREE].hp; if (id === 'creek') rep.woods = (rep.woods || 0) + 1; }
        if (o[0] === OBJ.BUSH && !o[1] && Math.random() < 0.35) o[1] = 1;
      });
      var cap = id === 'district' ? 80 : id === 'creek' ? 150 : 0, drop = id === 'district' ? 3 : 2;
      for (var t = 0; t < 60 && drop > 0 && n < cap; t++) {
        var i = Math.floor(Math.random() * NT);
        if (!ground[i] || G.objs[i] || nearLinks(i % MW, (i / MW) | 0)) continue;
        var type = id === 'district' ? (Math.random() < 0.6 ? OBJ.SCRAP : OBJ.RUBBLE) : (Math.random() < 0.6 ? OBJ.LOG : OBJ.DEADTREE);
        G.objs[i] = [type, OBJ_INFO[type].hp, Math.floor(Math.random() * 3)];
        drop--; n++;
      }
    });
  });
}

/* ---------- moving between places ---------- */
/* the player keeps its position in px/py, everyone else in x/y */
function placeXY(a, tx, ty) { var x = (tx + 0.5) * TS, y = ty * TS + 22; if ('px' in a) { a.px = x; a.py = y; } else { a.x = x; a.y = y; } }
function goZone(to) {
  if (fading || !G || G.demo) return;
  var from = Z;
  cancelTasks();
  sfx(ZONES[to].indoor || ZONES[from].indoor ? 'door' : 'step');
  fadeDo(function () { enterZone(to, from); });
}
function enterZone(to, from) {
  useZone(to);
  G.zone = to;
  var back = from ? linkTo(to, from) : null, at = back ? back.arrive : ZONE.start;
  placeXY(G, at[0], at[1]);
  G.dir = back && back.side === 'n' ? 0 : back && back.side === 's' ? 3 : back && back.side === 'e' ? 1 : back && back.side === 'w' ? 2 : (ZONE.indoor ? 3 : 0);
  if (G.dog) { var opts = reachTiles(at[0], at[1], 1, 1, false); var d = opts[opts.length - 1] || at; placeXY(G.dog, d[0], d[1]); }
  npcRun = {}; critters.length = 0; floats.length = 0; parts.length = 0;
  settleNpcs();
  zoneView();
  snapCam();
  markAllDirty();
  if (!G.seenZone) G.seenZone = {};
  var first = !G.seenZone[to];
  G.seenZone[to] = 1;
  showHint(ZONE.indoor ? ZONE.n : zoneLabel(to));
  hudLast = '';
  updateHud();
  if (first) zoneFirstVisit(to);
}
function zoneFirstVisit(id) {
  var lines = {
    street: 'Harlow Street. Most of the town is boarded up, but the houses are sound. People could live here again, and the burned-out shops are still worth picking through.',
    district: 'The Old District. The pharmacy, the waterworks depot and the old school go deep, and things nest inside. The gutted buildings are worth picking through.',
    creek: 'The creek still runs. Dead woods on both banks, and a dock somebody has been keeping up.',
    post: 'The old trading post on the highway. There is smoke from the stovepipe.'
  };
  if (lines[id]) toast(lines[id]);
}
function takeExit() {
  var pt = playerTile(), k = exitAt[idx(pt[0], pt[1])];
  if (!k) return false;
  goZone(ZONE.links[k - 1].to);
  return true;
}
/* indoors the room is framed below the hud, like the ruins */
function zoneView() {
  if (ZONE.indoor) { if (!cam.vk) cam.vk = cam.k; cam.k = roomZoom(); }
  else if (cam.vk && !R) { cam.k = cam.vk; cam.vk = 0; }
}
function roomZoom() {
  var fit = Math.min(cvs.width / (MW * TS * 1.02), (cvs.height - (RUIN_TOP + 120) * DPR) / (MH * TS));
  return clamp(Math.max(Math.round(DPR), Math.floor(fit)), 1, zoomLimits()[1] + 1);
}

/* ---------- neighbors across zones ---------- */
function npcHere(id) { var n = G.npc[id]; return n.here && n.zone === Z; }
function hereIds() { return PIDS.filter(npcHere); }
function hopNpc(id, to) {
  var n = G.npc[id], from = n.zone, back = linkTo(to, from);
  n.zone = to; n.hopT = 0;
  var at = back ? back.arrive : ZONES[to].start;
  placeXY(n, at[0], at[1]);
  npcRun[id] = null;
}
/* when you walk into a place, whoever was headed there is already there */
function settleNpcs() {
  PIDS.forEach(function (id) {
    var n = G.npc[id];
    if (!n.here) return;
    var tg = npcTarget(id), guard = 0;
    if (n.zone === Z && tg.z !== Z) { while (n.zone !== tg.z && guard++ < 8) { var h = nextHop(n.zone, tg.z); if (!h) break; n.zone = h; } placeXY(n, tg.x, tg.y); }
    else if (tg.z === Z && n.zone !== Z) { n.zone = Z; placeXY(n, tg.x, tg.y); }
    else if (tg.z === Z) placeXY(n, tg.x, tg.y);
  });
}
