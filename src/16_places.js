/* places art: houses, ruins, furniture and the props of the new zones, all drawn in code */
var placeCache = {};
function cached(key, w, h, draw) {
  if (!placeCache[key]) placeCache[key] = sprite(w, h, draw);
  return placeCache[key];
}
function spriteFor(s) {
  if (s.kind === 'house') return houseSprite(s, houseState(s));
  if (s.kind === 'shell') return shellSprite(s.v, s.w);
  if (s.kind === 'furn') return furnSprite(s);
  if (s.kind === 'mark') return markSprite(s);
  if (PROP_DRAW[s.id]) return propSprite(s.id, structState(s.id));
  return structSprite(s.id, structState(s.id));
}

/* ---------- houses ---------- */
function doorOffset(s) {
  var z = ZONES[Z], l = z && z.links.filter(function (q) { return q.to === s.door; })[0];
  return l ? l.at[0] - s.x : 1;
}
function houseSprite(s, state) {
  var dx = doorOffset(s), key = 'house:' + s.id + ':' + state + ':' + dx, W = s.w * TS + 8;
  return cached(key, W, 128, function (p) { drawHouse(p, s, state, W, dx * TS + 4); });
}
function drawHouse(p, s, state, W, doorX) {
  var o = s.look, boarded = state === 'boarded', built = state === 'built';
  var wall = boarded ? tint(o.wall, -0.32) : o.wall, roof = boarded ? tint(o.roof, -0.3) : o.roof, trim = tint(wall, -0.3);
  if (s.cabin) {
    for (var ly = 62; ly < 124; ly += 7) { p.r(6, ly, W - 12, 6, ly % 14 ? wall : tint(wall, -0.12)); p.r(6, ly + 6, W - 12, 1, tint(wall, -0.4)); p.e(6, ly + 3, 2, 3, tint(wall, 0.25)); p.e(W - 7, ly + 3, 2, 3, tint(wall, 0.25)); }
  } else {
    planks(p, 8, 62, W - 16, 62, wall, s.store ? 16 : 11);
    for (var yy = 70; yy < 124; yy += 9) p.r(8, yy, W - 16, 1, tint(wall, -0.16));
  }
  for (var i = 0; i < 40; i++) {
    var w = W - 40 + i, x = W / 2 - w / 2;
    p.r(x, 24 + i, w, 1, i % 8 < 2 ? tint(roof, -0.2) : roof);
  }
  for (var rx = 22; rx < W - 20; rx += 10) p.r(rx, 28, 1, 36, tint(roof, -0.3));
  p.r(2, 63, W - 4, 5, tint(roof, -0.35));
  if (s.cabin || s.who === 'nettie') { p.r(W - 40, 8, 10, 30, '#6d625a'); p.r(W - 42, 6, 14, 4, '#56504a'); }
  /* windows either side of the door */
  var slots = [];
  for (var wx = 16; wx + 22 < W - 10; wx += 30) if (Math.abs(wx + 11 - (doorX + 12)) > 26) slots.push(wx);
  slots.forEach(function (x) {
    if (boarded) {
      p.r(x, 80, 22, 18, '#1d1613'); p.l(x - 1, 82, x + 23, 92, '#8a6440', 3); p.l(x - 1, 94, x + 23, 84, tint('#8a6440', -0.15), 3);
    } else {
      p.r(x, 80, 22, 18, s.store ? '#9fc0cc' : '#e4b45a'); p.r(x + 10, 80, 2, 18, trim); p.r(x, 88, 22, 2, trim); p.r(x - 2, 98, 26, 3, trim);
      if (!s.store) { p.r(x, 80, 5, 18, tint('#c8473a', built ? 0 : -0.2)); p.r(x + 17, 80, 5, 18, tint('#c8473a', built ? 0 : -0.2)); }
      if (built) { p.r(x, 101, 22, 5, '#6b4a2e'); for (var f = 0; f < 5; f++) p.e(x + 2 + f * 4, 101, 2, 2, ['#f49ac1', '#ffe15a', '#bfe0ff', '#ff8a4a'][f % 4]); }
    }
  });
  /* door */
  p.r(doorX, 88, 24, 36, boarded ? '#2a1f19' : o.door);
  if (boarded) { p.l(doorX - 2, 92, doorX + 26, 118, '#8a6440', 3); p.l(doorX - 2, 116, doorX + 26, 94, '#7a5634', 3); }
  else { p.r(doorX + 2, 90, 20, 2, tint(o.door, 0.2)); p.r(doorX + 18, 106, 3, 3, '#d8b45a'); for (var st = 0; st < 3; st++) p.r(doorX - 6 + st * 2, 124 - st * 2, 36 - st * 4, 2, '#8d877d'); }
  if (s.store) {
    for (var a = 0; a < W - 20; a += 12) { p.r(10 + a, 64, 6, 10, boarded ? '#6a5a4a' : '#c8473a'); p.r(16 + a, 64, 6, 10, boarded ? '#8a8274' : '#e9e0cc'); }
    p.r(W / 2 - 34, 30, 68, 16, '#3a2a20'); p.r(W / 2 - 32, 32, 64, 12, boarded ? '#8a8274' : '#e0d2ae');
    for (var c = 0; c < 7; c++) p.r(W / 2 - 28 + c * 8, 35, 5, 6, boarded ? '#5a5550' : '#7a3a2a');
  }
  if (boarded) {
    p.r(W / 2 + 10, 30, 22, 14, '#1b1411'); p.l(W / 2 + 6, 30, W / 2 + 34, 48, tint(roof, -0.4), 2);
    return;
  }
  if (built || s.store) {
    var sx = doorX + 12, sy = 70;
    p.r(sx - 13, sy - 2, 26, 15, '#3a2a20'); p.r(sx - 11, sy, 22, 11, '#e9e0cc');
    if (s.sign === 'cross') { p.r(sx - 2, sy + 1, 4, 9, '#c8473a'); p.r(sx - 6, sy + 4, 12, 3, '#c8473a'); }
    else if (s.sign === 'gear') { p.e(sx, sy + 5, 4, 4, '#7d868b'); p.e(sx, sy + 5, 1, 1, '#e9e0cc'); for (var g = 0; g < 6; g++) p.r(sx - 1 + Math.round(Math.cos(g) * 5), sy + 4 + Math.round(Math.sin(g) * 5), 2, 2, '#7d868b'); }
    else if (s.sign === 'note') { p.e(sx - 3, sy + 8, 2, 2, '#3a2a20'); p.r(sx - 2, sy + 1, 1, 7, '#3a2a20'); p.e(sx + 4, sy + 7, 2, 2, '#3a2a20'); p.r(sx + 5, sy, 1, 7, '#3a2a20'); p.r(sx - 2, sy, 8, 2, '#3a2a20'); }
    else if (s.sign === 'fish') { p.e(sx - 1, sy + 5, 6, 3, '#6f8aa0'); p.r(sx + 5, sy + 2, 3, 7, '#6f8aa0'); p.p(sx - 4, sy + 4, '#1e1713'); }
    else if (s.store) { p.r(sx - 7, sy + 3, 14, 5, '#d5a94a'); }
  }
  if (s.sign === 'note' && built) for (var b = 0; b < W - 20; b += 8) p.e(14 + b, 66 + (b % 16 ? 3 : 0), 3, 3, ['#c8473a', '#f2b447', '#4f8a4a', '#4a6a8a'][(b / 8) % 4]);
  if (s.cabin) { p.l(W - 22, 104, W - 10, 76, '#9a7048', 2); p.l(W - 16, 104, W - 8, 80, '#9a7048', 2); }
}
function shellSprite(v, w) {
  var W = w * TS + 8;
  return cached('shell:' + v + ':' + w, W, 112, function (p) {
    var cols = [['#8a4a38', '#6e3a2c'], ['#8c8a84', '#6c6a64'], ['#b09a74', '#8a7658']][v], c = cols[0], d = cols[1];
    for (var x = 4; x < W - 4; x += 4) {
      var top = 30 + Math.round(vnoise(x / 9, v, 61) * 40);
      p.r(x, top, 4, 108 - top, (x / 4) % 3 ? c : d);
      if (v === 0) for (var by = top + 2; by < 108; by += 6) p.r(x, by, 4, 1, d);
    }
    for (var k = 0; k < 3; k++) { var hx = 14 + k * Math.floor((W - 40) / 2); p.r(hx, 58, 20, 22, '#17120f'); p.r(hx + 2, 60, 16, 2, '#2a221c'); }
    p.r(W / 2 - 14, 84, 28, 24, '#120e0c');
    p.e(W / 2 + 10, 50, 16, 10, 'rgba(20,14,10,.45)');
    for (var r = 0; r < 6; r++) chunk(p, 6 + r * Math.floor((W - 20) / 6), 98 + (r % 2) * 3, 12, 9, r % 2 ? '#7c756c' : '#8c847a');
    p.l(10, 40, 30, 70, '#3a2a20', 2); p.l(W - 14, 46, W - 30, 80, '#3a2a20', 1);
  });
}

/* ---------- furniture ---------- */
function furnState(s) {
  if (s.id === 'bed') return G.built.home ? 'cozy' : G.day >= 4 ? 'plain' : 'roll';
  if (s.id === 'stove') return G.built.home ? 'warm' : 'cold';
  if (s.f === 'cabinet') return G.built.clinic ? 'full' : 'bare';
  if (s.f === 'stage') return G.built.hall ? 'dressed' : 'bare';
  if (s.f === 'stove') return 'warm';
  return '';
}
function furnSprite(s) {
  var st = furnState(s), W = s.w * TS, H = s.h * TS + 20;
  return cached('furn:' + s.f + ':' + st + ':' + s.w + 'x' + s.h, W, H, function (p) { (FURN[s.f] || FURN.crates)(p, W, H, st); });
}
var FURN = {
  bed: function (p, W, H, st) {
    if (st === 'roll') { p.r(6, H - 40, W - 12, 30, '#6a5a3e'); p.r(8, H - 38, 18, 10, '#c9b99a'); p.r(6, H - 22, W - 12, 4, '#5a4a30'); return; }
    p.r(4, 18, W - 8, H - 22, '#6a452c'); p.r(4, 14, W - 8, 10, '#7a5434');
    p.r(8, 24, W - 16, 14, '#e9e0cc');
    var q = st === 'cozy' ? ['#a4573e', '#c98a52', '#4f6a8a', '#e9e0cc'] : ['#6e7f46', '#5d6b3a'];
    for (var y = 38; y < H - 8; y += 8) for (var x = 6; x < W - 6; x += 8) p.r(x, y, 8, 8, q[((x + y) / 8) % q.length]);
    p.r(4, H - 8, W - 8, 4, '#4a3020');
  },
  cot: function (p, W, H) { p.r(4, 16, W - 8, H - 22, '#8d8a6a'); p.r(4, 16, W - 8, 3, '#a9a684'); p.r(6, 18, W - 12, 10, '#d9d2bc'); p.r(3, 18, 2, H - 22, '#6c6a5a'); p.r(W - 5, 18, 2, H - 22, '#6c6a5a'); p.r(6, H - 16, W - 12, 8, '#6e7f46'); },
  stove: function (p, W, H, st) {
    var iron = st === 'cold' ? '#6a4a3a' : '#3c3a38';
    p.r(W / 2 - 3, 0, 6, 14, '#56504a'); p.r(4, 14, W - 8, H - 18, iron); p.r(2, 12, W - 4, 4, tint(iron, 0.2));
    p.r(8, 22, W - 16, 12, st === 'cold' ? '#2a1c14' : '#ff9a3c'); if (st !== 'cold') p.r(10, 26, W - 20, 6, '#ffd27a');
    p.r(6, H - 6, 4, 4, iron); p.r(W - 10, H - 6, 4, 4, iron);
  },
  table: function (p, W, H) { planks(p, 2, 16, W - 4, 12, '#a07448', 16); p.r(6, 28, 4, H - 32, '#6c4a2e'); p.r(W - 10, 28, 4, H - 32, '#6c4a2e'); p.e(18, 18, 5, 2, '#c9c2b0'); p.r(W - 20, 12, 5, 7, '#8c959a'); p.r(-1, 30, 9, 8, '#7a5434'); p.r(W - 8, 30, 9, 8, '#7a5434'); },
  shelf: function (p, W, H) { p.r(3, 4, W - 6, H - 8, '#6c4a2e'); for (var y = 10; y < H - 8; y += 12) { p.r(5, y, W - 10, 2, '#8a6440'); p.r(7, y - 7, 5, 7, '#b5643a'); p.r(14, y - 6, 5, 6, '#8fa0a8'); p.r(21, y - 8, 4, 8, '#c9a35a'); } },
  plant: function (p, W, H) { p.r(10, H - 18, 12, 14, '#b5643a'); p.r(9, H - 19, 14, 3, '#c97a4a'); p.e(16, H - 26, 8, 7, '#4f8a34'); p.e(12, H - 30, 4, 4, '#6db14d'); p.e(20, H - 31, 4, 4, '#6db14d'); p.e(16, H - 35, 3, 3, '#ffe15a'); },
  cabinet: function (p, W, H, st) {
    p.r(2, 6, W - 4, H - 10, '#d8d0bc'); p.r(6, 10, W - 12, H - 20, '#9fc0cc'); p.r(W / 2 - 1, 10, 2, H - 20, '#b8b0a0');
    for (var y = 22; y < H - 10; y += 12) p.r(6, y, W - 12, 2, '#b8b0a0');
    if (st === 'full') for (var x = 8; x < W - 10; x += 6) { p.r(x, 15, 4, 7, x % 12 ? '#e9e0cc' : '#c8473a'); p.r(x + 1, 27, 3, 7, '#8fd09a'); }
    p.r(W / 2 - 6, 2, 12, 6, '#c8473a'); p.r(W / 2 - 2, 0, 4, 10, '#c8473a');
  },
  desk: function (p, W, H) { p.r(2, 16, W - 4, 12, '#7a5434'); p.r(2, 14, W - 4, 4, '#8a6440'); p.r(4, 28, 6, H - 30, '#5d4029'); p.r(W - 18, 28, 14, H - 30, '#6c4a2e'); p.r(10, 8, 18, 8, '#4f3a2c'); p.r(12, 9, 14, 6, '#d9c49a'); p.r(W - 16, 2, 6, 12, '#c9a35a'); p.e(W - 13, 2, 5, 3, '#f2d27a'); },
  workbench: function (p, W, H) { planks(p, 2, 16, W - 4, 10, '#9a6e44', 16); p.r(6, 26, 5, H - 28, '#6c4a2e'); p.r(W - 11, 26, 5, H - 28, '#6c4a2e'); p.r(10, 6, 14, 10, '#6d7478'); p.l(30, 14, 46, 6, '#9aa0a4', 2); p.r(52, 4, 10, 12, '#b5643a'); p.e(70, 12, 6, 4, '#8a4a2c'); p.r(W - 22, 0, 4, 16, '#7d868b'); },
  radioset: function (p, W, H) { p.r(4, 22, W - 8, 10, '#6c4a2e'); p.r(6, 32, 4, H - 34, '#5d4029'); p.r(W - 10, 32, 4, H - 34, '#5d4029'); p.r(10, 4, W - 20, 18, '#4f4a44'); p.r(14, 7, 20, 8, '#9fd36a'); p.e(42, 12, 4, 4, '#c9a35a'); p.e(52, 12, 3, 3, '#8d969a'); p.l(W - 12, 4, W - 6, -8, '#9aa0a4', 1); },
  pipes: function (p, W, H) { p.r(4, 4, 3, H - 6, '#5d4029'); p.r(W - 7, 4, 3, H - 6, '#5d4029'); for (var y = 10; y < H - 6; y += 8) p.r(2, y, W - 4, 5, y % 16 ? '#7d868b' : '#b5643a'); },
  jars: function (p, W, H) {
    p.r(2, 2, W - 4, H - 6, '#6c4a2e');
    var cs = ['#a9d0c2', '#d7c38a', '#c98a52', '#bfe0d8', '#e9c46a', '#a4c46a'];
    for (var y = 10; y < H - 8; y += 14) { p.r(4, y + 8, W - 8, 2, '#8a6440'); for (var x = 6; x < W - 8; x += 7) { p.r(x, y, 5, 8, cs[(x + y) % cs.length]); p.r(x, y - 1, 5, 2, '#b5643a'); } }
  },
  rocker: function (p, W, H) { p.r(8, 6, 16, 18, '#7a5434'); p.r(10, 8, 12, 14, '#a07448'); p.r(6, 24, 20, 6, '#8a6440'); p.l(4, H - 4, 28, H - 6, '#5d4029', 2); p.r(8, 30, 3, H - 34, '#5d4029'); p.r(21, 30, 3, H - 34, '#5d4029'); p.r(12, 10, 8, 6, '#765a78'); },
  stage: function (p, W, H, st) {
    planks(p, 0, 20, W, H - 24, '#8a6440', 24); p.r(0, H - 8, W, 6, '#5d4029'); p.r(0, 20, W, 3, '#a07448');
    p.r(W / 2 + 20, 0, 2, 26, '#3a3a3a'); p.r(W / 2 + 12, 0, 18, 4, '#3a3a3a');
    if (st === 'dressed') for (var x = 4; x < W; x += 10) p.e(x, 24, 4, 3, ['#c8473a', '#f2b447', '#4f8a4a', '#4a6a8a'][(x / 10 | 0) % 4]);
    else p.l(W / 2 - 20, 30, W / 2 - 4, 26, '#3a3a3a', 2);
  },
  piano: function (p, W, H) { p.r(2, 2, W - 4, H - 6, '#4a2e22'); p.r(4, 4, W - 8, 4, '#6a4030'); p.r(4, 24, W - 8, 8, '#f2ece0'); for (var x = 6; x < W - 6; x += 5) p.r(x, 24, 2, 5, '#1e1713'); p.r(6, 34, 4, H - 38, '#3a2418'); p.r(W - 10, 34, 4, H - 38, '#3a2418'); },
  pew: function (p, W, H) { planks(p, 2, 14, W - 4, 8, '#8a6440', 32); planks(p, 2, 26, W - 4, 8, '#9a7048', 32); p.r(4, 34, 4, H - 36, '#5d4029'); p.r(W - 8, 34, 4, H - 36, '#5d4029'); },
  carvings: function (p, W, H) {
    p.r(2, 18, W - 4, 4, '#8a6440'); p.r(4, 22, 3, H - 24, '#5d4029'); p.r(W - 7, 22, 3, H - 24, '#5d4029');
    [[8, '#b98452'], [20, '#d9b48a'], [34, '#a07448'], [48, '#c49e58']].forEach(function (b, i) { p.e(b[0], 13, 4, 3, b[1]); p.e(b[0] + 3, 10, 2, 2, b[1]); p.p(b[0] + 5, 10, '#1e1713'); if (i === 2) p.l(b[0] + 2, 10, b[0] + 2, 2, b[1], 1); });
  },
  rods: function (p, W, H) { p.l(6, H - 4, 14, 0, '#8a6440', 2); p.l(14, H - 4, 26, 2, '#a07448', 2); p.e(12, H - 18, 3, 3, '#7d868b'); p.r(4, H - 6, 24, 3, '#5d4029'); },
  counter: function (p, W, H) {
    p.r(0, 14, W, 14, '#8a6440'); planks(p, 0, 28, W, H - 30, '#7a5434', 20); p.r(0, 12, W, 4, '#a07448');
    p.r(10, 4, 20, 10, '#4f3a2c'); p.r(12, 5, 16, 8, '#e9e0cc'); p.e(W / 2, 10, 8, 3, '#8c959a'); p.r(W / 2 - 1, 2, 2, 8, '#8c959a');
    p.r(W - 30, 2, 12, 12, '#bfe0d8'); p.r(W - 28, 8, 8, 5, '#c9a35a'); p.r(W - 30, 0, 12, 3, '#b5643a');
  },
  goods: function (p, W, H) {
    p.r(2, 0, W - 4, H - 4, '#6c4a2e');
    var cs = ['#b8bfc2', '#c8473a', '#d9c49a', '#4f6a8a', '#e8a54a', '#6e7f46'];
    for (var y = 8; y < H - 8; y += 13) { p.r(4, y + 8, W - 8, 2, '#8a6440'); for (var x = 6; x < W - 8; x += 8) p.r(x, y, 6, 8, cs[(x * 3 + y) % cs.length]); }
  },
  crates: function (p, W, H) { p.r(4, H - 24, W - 8, 20, '#8a6440'); p.r(4, H - 24, W - 8, 4, '#a87c52'); p.l(6, H - 18, W - 6, H - 6, '#5d4029', 2); p.r(8, H - 38, W - 16, 14, '#9a7048'); p.l(10, H - 34, W - 10, H - 26, '#5d4029', 1); }
};

/* ---------- outdoor props ---------- */
var PROP_DRAW = {
  board: [72, 56, function (p) { p.r(8, 16, 5, 40, '#6c4a2e'); p.r(59, 16, 5, 40, '#6c4a2e'); p.r(2, 6, 68, 32, '#8a6440'); p.r(5, 9, 62, 26, '#b88a58'); p.r(0, 3, 72, 5, '#6f2f27'); [[9, 12, '#e9e0cc'], [26, 14, '#f2e7b0'], [44, 11, '#e9e0cc']].forEach(function (n) { p.r(n[0], n[1], 14, 16, n[2]); p.r(n[0] + 2, n[1] + 4, 9, 1, '#8a7a5a'); p.r(n[0] + 2, n[1] + 8, 7, 1, '#8a7a5a'); p.p(n[0] + 6, n[1] + 1, '#c8473a'); }); }],
  slamp: [32, 84, function (p, st) { p.r(14, 18, 4, 64, '#4f5458'); p.r(10, 78, 12, 5, '#6d7478'); p.r(14, 12, 14, 4, '#4f5458'); p.r(22, 14, 8, 6, st === 'lit' ? '#ffe8a8' : '#7d868b'); if (st === 'lit') p.r(23, 20, 6, 2, '#fff6d8'); }],
  pumps: [104, 64, function (p) { p.r(0, 52, 104, 10, '#8d877d'); [12, 64].forEach(function (x) { p.r(x, 10, 26, 42, '#c8473a'); p.r(x + 3, 14, 20, 12, '#e9e0cc'); p.r(x + 6, 17, 14, 6, '#2a2a2a'); p.r(x + 3, 30, 20, 4, '#a63a2a'); p.l(x + 26, 24, x + 34, 46, '#2a2a2a', 2); p.r(x + 31, 44, 6, 6, '#3a3a3a'); }); }],
  rig: [176, 112, function (p, st) {
    var paint = st === 'fixed' ? '#3f6189' : '#5a5f66', rust = st === 'fixed' ? '#3f6189' : '#8a4c30';
    p.r(60, 28, 112, 62, st === 'fixed' ? '#d9d2bc' : '#a59e8d'); for (var x = 64; x < 172; x += 12) p.r(x, 30, 1, 58, '#8d877d');
    p.r(4, 36, 58, 54, paint); p.r(10, 40, 30, 20, '#28333a'); p.l(12, 42, 26, 56, '#6b8a96', 1); p.r(44, 44, 14, 40, tint(paint, -0.2));
    p.r(0, 70, 22, 16, tint(paint, -0.15)); p.r(2, 72, 8, 6, st === 'fixed' ? '#fff3c8' : '#5a5550');
    p.r(40, 26, 6, 12, '#56504a'); p.p(30, 64, rust); p.r(50, 70, 8, 3, rust);
    [[20, 96], [52, 96], [120, 96], [150, 96]].forEach(function (w) { p.e(w[0], w[1], 11, st === 'fixed' ? 11 : 7, '#1c1918'); p.e(w[0], w[1], 4, 4, '#6d7478'); });
  }],
  pbench: [66, 40, function (p) { planks(p, 2, 12, 62, 7, '#a07448', 31); planks(p, 2, 22, 62, 7, '#8a6440', 31); p.r(6, 29, 5, 10, '#5d4029'); p.r(55, 29, 5, 10, '#5d4029'); }],
  cart: [104, 80, function (p) {
    p.r(10, 40, 84, 22, '#8a6440'); p.r(10, 38, 84, 4, '#a87c52');
    for (var i = 0; i < 26; i++) p.r(14 + i / 2, 12 + i, 76 - i, 1, i < 3 ? '#b8ad8f' : '#d9cfb4');
    p.r(20, 30, 10, 10, '#c8473a'); p.r(34, 28, 12, 12, '#d9c49a'); p.r(50, 30, 10, 10, '#6f8aa0'); p.r(64, 26, 10, 14, '#a4c46a');
    p.e(28, 66, 11, 11, '#5d4029'); p.e(28, 66, 3, 3, '#3a2a1e'); p.e(76, 66, 11, 11, '#5d4029'); p.e(76, 66, 3, 3, '#3a2a1e');
    p.l(94, 50, 104, 56, '#6c4a2e', 3);
  }],
  billboard: [168, 112, function (p) {
    p.r(30, 60, 8, 52, '#6c4a2e'); p.r(130, 60, 8, 52, '#6c4a2e');
    p.r(4, 6, 160, 62, '#3a2a20'); p.r(8, 10, 152, 54, '#9fb8c0'); p.e(70, 60, 60, 22, '#7aa04a'); p.e(130, 64, 46, 18, '#6a9040'); p.e(140, 22, 9, 9, '#f2d27a');
    p.r(16, 16, 80, 10, '#e9e0cc'); for (var c = 0; c < 9; c++) p.r(19 + c * 8, 18, 5, 6, '#7a3a2a');
    p.r(100, 40, 50, 12, 'rgba(40,30,20,.35)'); p.l(20, 52, 60, 40, '#3a2a20', 1); p.r(60, 10, 30, 20, 'rgba(160,150,130,.55)');
  }],
  dock: [112, 40, function (p) { for (var x = 4; x < 108; x += 9) { p.r(x, 10, 8, 16, x % 18 ? '#9a7048' : '#8a6440'); p.r(x, 10, 8, 2, '#b88a58'); } p.r(4, 26, 104, 3, '#5d4029'); [[8, 26], [52, 26], [100, 26]].forEach(function (q) { p.r(q[0], q[1], 5, 12, '#5d4029'); }); p.r(70, 2, 3, 10, '#6c4a2e'); }],
  bridge: [104, 44, function (p) { [[6, 8], [92, 8]].forEach(function (q) { p.r(q[0], q[1], 6, 32, '#5d4029'); }); [[44, 10], [56, 14]].forEach(function (q) { p.r(q[0], q[1], 5, 26, '#4a3322'); }); p.r(0, 18, 26, 8, '#8a6440'); p.r(80, 20, 24, 8, '#8a6440'); p.l(26, 22, 44, 34, '#7a5634', 3); p.r(60, 26, 12, 5, '#7a5634'); }],
  pondbank: [40, 28, function (p) { p.e(14, 18, 12, 6, '#6d6a64'); p.e(13, 16, 9, 4, '#86817b'); p.e(28, 20, 7, 4, '#5f5c57'); p.r(26, 6, 6, 9, '#4a5a6a'); p.r(25, 5, 8, 2, '#5f7080'); p.l(4, 4, 12, 15, '#6c4a2e', 2); }],
  rock: [40, 28, function (p) { p.e(20, 16, 17, 9, '#6d6a64'); p.e(18, 13, 13, 6, '#86817b'); p.p(12, 11, '#a9a49c'); }]
};
function propSprite(id, st) {
  var d = PROP_DRAW[id];
  return cached('prop:' + id + ':' + st, d[0], d[1], function (p) { d[2](p, st); });
}
