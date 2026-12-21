/* ruins: salvage floors with light combat */
var R = null;
var RW = 15, RH = 19;
/* wind: seconds of visible wind-up before a bite. The warden also slams the floor around it, which you have to get clear of */
var ENEMY = {
  mite: { hp: 2, spd: 50, dmg: 4 }, hound: { hp: 4, spd: 76, dmg: 9 }, wisp: { hp: 3, spd: 44, dmg: 6 },
  crawler: { hp: 6, spd: 34, dmg: 12, wind: 0.5 }, spore: { hp: 1, spd: 66, dmg: 3, wind: 0.22 },
  warden: { hp: 16, spd: 32, dmg: 14, wind: 0.45, boss: true }
};
var RUIN_FLOORS = 5, SLAM_R = 74, SLAM_WIND = 1.0;
var RUINS = { pharmacy: 'Old pharmacy', depot: 'Waterworks depot', school: 'Harlow school' };
var FOE_INFO = {
  mite: 'Rust mite. Small, quick, nippy.', hound: 'Scrap hound. Hits hard.', wisp: 'Glow wisp. A leak that learned to drift.',
  crawler: 'Pipe crawler. Slow to wind up, and it hurts when it lands.', spore: 'Spore puff. Pops at a touch, but they come in crowds.',
  warden: 'The warden. A heap of scrap that pulled itself together. Watch for the slam and get clear.'
};
/* the bottom floor: what you find behind the warden, the first time */
var WARDEN_FIND = {
  pharmacy: { title: 'The stockroom', loot: [['peaches', 2], ['s_moon', 3], ['compost', 3]],
    text: 'Behind where the warden stood, the stockroom door is still locked from the inside. Through the gap you can see a row of jars, labeled in careful handwriting: CLINIC. J.V. DO NOT TAKE. Somebody hid the last of the medicine down here and never came back for it. What is still good, you take.' },
  depot: { title: 'The intake room', loot: [['logbook', 1]],
    text: "The bottom of the depot is the old intake room. On the foreman's desk, under years of dust, sits a logbook. The last pages all record the same reading, circled harder every day: CONTAMINANT AT INTAKE. SOURCE UPSTREAM. DAM WORKS NOT ANSWERING. The final entry is a single line: Shut the valves. Tell people not to drink it." },
  school: { title: 'The music room', loot: [['classnotes', 1]],
    text: 'Past the warden is the music room. The chairs are still set in a half circle. On the wall hangs a row of construction-paper notes, one for every kid: WHAT I WANT TO BE. One of them says MUSIC TEACHER, LIKE MS. DUARTE, with a drawing of a guitar. You take them down carefully.' }
};

function ruinName(id) { return RUINS[id] || 'Ruin'; }
function askRuin(id) {
  if (G.min > DAY_END - 150) { showCard({ title: ruinName(id), text: "It's too late to go poking around in the dark. Try tomorrow.", buttons: [['Alright', null]] }); return; }
  showCard({
    title: ruinName(id),
    text: 'A search takes about an hour. Things nest in there. If they knock you down, you crawl back out and drop some of what you found.',
    buttons: [['Not now', null], ['Go in', function () { enterRuin(id); }, 'go']]
  });
}
function enterRuin(id) {
  cancelTasks();
  stat('ruins');
  G.min += 60;
  G.hp = 100;
  sfx('door');
  fadeDo(function () {
    R = { id: id, bag: {} };
    ruinView(true);
    makeFloor(1);
    updateHud();
    coachOn('ruin');
  });
}
function rBlocked(map, x, y) { return x < 0 || y < 0 || x >= RW || y >= RH || map[y * RW + x] !== 0; }
function rPass(x, y) {
  if (rBlocked(R.map, x, y)) return false;
  for (var i = 0; i < R.crates.length; i++) if (R.crates[i].x === x && R.crates[i].y === y) return false;
  return true;
}
function bfs(passFn, sx, sy, goalFn) {
  var from = new Int32Array(RW * RH), seen = new Uint8Array(RW * RH), q = [sy * RW + sx], head = 0;
  from.fill(-1); seen[sy * RW + sx] = 1;
  var order = [];
  while (head < q.length) {
    var cur = q[head++], cx = cur % RW, cy = (cur / RW) | 0;
    order.push([cx, cy]);
    if (goalFn && goalFn(cx, cy)) {
      var path = [];
      for (var c = cur; c !== sy * RW + sx; c = from[c]) path.push([c % RW, (c / RW) | 0]);
      return path.reverse();
    }
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (var d = 0; d < 8; d++) {
      var nx = cx + dirs[d][0], ny = cy + dirs[d][1];
      if (!passFn(nx, ny)) continue;
      if (d > 3 && (!passFn(cx + dirs[d][0], cy) || !passFn(cx, cy + dirs[d][1]))) continue;
      var ni = ny * RW + nx;
      if (seen[ni]) continue;
      seen[ni] = 1; from[ni] = cur; q.push(ni);
    }
  }
  return goalFn ? null : order;
}
function crateLoot(rng, floor, id) {
  var common = id === 'pharmacy'
    ? [['peaches', 1], ['s_potato', 3], ['s_bean', 3], ['wood', 3], ['scrap', 3], ['photo', 1], ['fieldbook', 1], ['compost', 2], ['s_moon', 2]]
    : id === 'school'
      ? [['wood', 3], ['wood', 2], ['photo', 1], ['musicbox', 1], ['s_moon', 2], ['fieldbook', 1], ['scrap', 2], ['peaches', 1], ['s_bean', 3]]
      : [['scrap', 4], ['scrap', 3], ['part', 1], ['coffee', 1], ['gear', 1], ['wood', 3], ['musicbox', 1], ['peaches', 1], ['s_scrub', 3]];
  if (floor >= 4 && rng() < 0.35) return [pick(rng, common), ['part', 1]];
  var a = pick(rng, common), got = [[a[0], a[1]]];
  if (rng() < 0.45 + floor * 0.1) got.push(rng() < 0.6 ? ['scrap', rint(rng, 1, 3)] : ['s_potato', 2]);
  return got;
}
function makeFloor(floor) {
  var rng = makeRng((G.seed ^ (G.day * 7919) ^ (floor * 131) ^ ({ depot: 77, school: 41 }[R.id] || 13)) >>> 0);
  var up = [7, RH - 2], down = null, map, spots = [], tries = 0;
  function set(x, y, v) { if (x > 0 && y > 0 && x < RW - 1 && y < RH - 1) map[y * RW + x] = v; }
  while (tries++ < 60) {
    map = new Uint8Array(RW * RH);
    var x, y, k, i;
    for (y = 0; y < RH; y++) for (x = 0; x < RW; x++) if (x === 0 || y === 0 || x === RW - 1 || y === RH - 1) map[y * RW + x] = 1;
    for (k = 0; k < 7; k++) {
      var horiz = rng() < 0.6, len = rint(rng, 3, 7), x0 = rint(rng, 1, RW - 4), y0 = rint(rng, 3, RH - 6);
      for (i = 0; i < len; i++) set(x0 + (horiz ? i : 0), y0 + (horiz ? 0 : i), 1);
    }
    for (k = 0; k < 11; k++) set(rint(rng, 1, RW - 2), rint(rng, 2, RH - 5), 2);
    for (var dy = -2; dy <= 0; dy++) for (var dx = -1; dx <= 1; dx++) set(up[0] + dx, up[1] + dy, 0);
    down = floor < RUIN_FLOORS ? [rint(rng, 2, RW - 3), 1] : null;
    if (down) { set(down[0], down[1], 0); set(down[0], 2, 0); }
    var reach = bfs(function (ax, ay) { return !rBlocked(map, ax, ay); }, up[0], up[1], null);
    if (down && !reach.some(function (t) { return t[0] === down[0] && t[1] === down[1]; })) continue;
    spots = reach.filter(function (t) { return Math.abs(t[0] - up[0]) + Math.abs(t[1] - up[1]) > 5 && !(down && t[0] === down[0] && Math.abs(t[1] - down[1]) < 2); });
    if (spots.length >= 50) break;
  }
  R.floor = floor; R.map = map; R.up = up; R.down = down;
  R.crates = []; R.enemies = [];
  R.path = []; R.target = null; R.crate = null; R.goal = null; R.cd = 0; R.shake = 0; R.swing = 0; R.recoil = 0; R.foe = null;
  var specials = [];
  if (floor === 1) specials.push([['part', 1], ['scrap', 2]]);
  if (floor === 2) {
    specials.push([['part', 1]]);
    if (R.id === 'pharmacy' && G.npc.juniper.here && !G.built.clinic && !count('medkit')) specials.push([['medkit', 1]]);
    if (R.id === 'depot' && G.npc.cal.here && !G.built.shop && !count('binder')) specials.push([['binder', 1]]);
    if (R.id === 'depot' && G.npc.nettie.here && !G.built.shed && !count('seedjar')) specials.push([['seedjar', 1]]);
    if (R.id === 'depot' && G.npc.odette.here && !G.built.rig && !count('fuelpump')) specials.push([['fuelpump', 1]]);
    if (R.id === 'pharmacy' && G.npc.ines.here && !G.built.hall && !count('songbook')) specials.push([['songbook', 1]]);
  }
  var n = Math.min(7, 2 + floor + specials.length), guard = 0;
  while (R.crates.length < n && guard++ < 200) {
    var s = spots[Math.floor(rng() * spots.length)];
    if (R.crates.some(function (c) { return Math.abs(c.x - s[0]) + Math.abs(c.y - s[1]) < 3; })) continue;
    var trial = { x: s[0], y: s[1], open: false, loot: specials[R.crates.length] || crateLoot(rng, floor, R.id), quest: !!(specials[R.crates.length] && ITEMS[specials[R.crates.length][0][0]].quest) };
    R.crates.push(trial);
    /* a crate must never wall off the stairs or another crate */
    var seenNow = bfs(rPass, up[0], up[1], null), ok = R.crates.every(function (c) {
      return seenNow.some(function (t) { return Math.max(Math.abs(t[0] - c.x), Math.abs(t[1] - c.y)) === 1; });
    }) && (!down || seenNow.some(function (t) { return t[0] === down[0] && t[1] === down[1]; }));
    if (!ok) R.crates.pop();
  }
  var kinds = [null, ['mite', 'mite', 'mite'], ['mite', 'hound', 'mite', 'wisp'], ['hound', 'wisp', 'hound', 'mite', 'wisp'],
    ['crawler', 'spore', 'spore', 'hound', 'spore', 'wisp'], ['warden', 'spore', 'spore', 'mite']][floor];
  if (floor === 1 && (G.stats.ruins || 0) <= 1) kinds = ['mite', 'mite'];
  var far = spots.filter(function (t) { return Math.abs(t[0] - up[0]) + Math.abs(t[1] - up[1]) > 8 && rPass(t[0], t[1]); });
  /* the warden waits as far from the ladder as it can get */
  far.sort(function (a, b) { return (Math.abs(b[0] - up[0]) + Math.abs(b[1] - up[1])) - (Math.abs(a[0] - up[0]) + Math.abs(a[1] - up[1])); });
  kinds.forEach(function (k) {
    if (!far.length) return;
    var t = ENEMY[k].boss ? far.shift() : far.splice(Math.floor(rng() * far.length), 1)[0];
    R.enemies.push({ type: k, x: (t[0] + 0.5) * TS, y: t[1] * TS + 22, hp: ENEMY[k].hp, cd: 0.8, path: [], re: 0, flash: 0, awake: false, slam: 0, slamCd: 3 });
  });
  R.dash = null; R.iframe = 0; R.dodgeCd = 0;
  G.rx = (up[0] + 0.5) * TS; G.ry = up[1] * TS + 22; G.dir = 3;
  paintRuin();
  snapCam();
}
function ruinTile() { return [Math.floor(G.rx / TS), Math.floor((G.ry - 4) / TS)]; }
function paintRuin() {
  var c = mkCanvas(RW * TS, RH * TS), g = c.getContext('2d'), p = pen(g), x, y;
  var phar = R.id === 'pharmacy', school = R.id === 'school';
  var rng = makeRng(R.floor * 991 + (phar ? 3 : school ? 5 : 4) + G.day);
  g.fillStyle = phar ? '#4a4c46' : school ? '#5a4634' : '#474240'; g.fillRect(0, 0, c.width, c.height);
  for (y = 0; y < RH; y++) for (x = 0; x < RW; x++) {
    var X = x * TS, Y = y * TS;
    if (phar) { p.r(X, Y, 16, 16, '#53564e'); p.r(X + 16, Y + 16, 16, 16, '#53564e'); }
    else if (school) { for (var b = 0; b < 4; b++) p.r(X, Y + b * 8 + 7, TS, 1, '#4a3a2a'); p.r(X + ((y * 13) % 24), Y, 1, TS, '#4a3a2a'); }
    else { p.r(X, Y + 15, TS, 1, '#3a3634'); p.r(X + 15, Y, 1, TS, '#3a3634'); }
    for (var k = 0; k < 5; k++) p.r(X + rng() * 30, Y + rng() * 30, 2, 2, rng() < 0.5 ? '#3b3b36' : '#5e5d55');
    if (rng() < 0.12) p.l(X + rng() * 32, Y + rng() * 32, X + rng() * 32, Y + rng() * 32, '#2c2b28', 1);
    if (rng() < 0.04) p.e(X + 16, Y + 16, 7, 4, '#3f4a36');
  }
  for (y = 0; y < RH; y++) for (x = 0; x < RW; x++) {
    if (R.map[y * RW + x] !== 1) continue;
    var X2 = x * TS, Y2 = y * TS, edge = x === 0 || y === 0 || x === RW - 1 || y === RH - 1;
    if (edge) { p.r(X2, Y2, TS, TS, '#262220'); p.r(X2 + 1, Y2 + 1, 30, 4, '#37312e'); p.r(X2 + 2 + (y % 2) * 14, Y2 + 9, 12, 8, '#302b28'); }
    else if (school) { p.r(X2, Y2, TS, TS, '#5f6a72'); p.r(X2 + 1, Y2 + 2, 14, 22, '#6f7c86'); p.r(X2 + 17, Y2 + 2, 14, 22, '#6f7c86'); p.r(X2 + 12, Y2 + 10, 2, 4, '#2c3236'); p.r(X2 + 28, Y2 + 10, 2, 4, '#2c3236'); if (rng() < 0.3) { p.r(X2 + 2, Y2 + 4, 28, 14, '#2f4a3a'); p.r(X2 + 6, Y2 + 8, 10, 1, '#cfd8c8'); p.r(X2 + 6, Y2 + 12, 16, 1, '#cfd8c8'); } }
    else if (phar) { p.r(X2, Y2, TS, TS, '#5b4632'); p.r(X2, Y2, TS, 8, '#7a6044'); p.r(X2 + 2, Y2 + 18, 28, 2, '#33261a'); p.r(X2 + 4 + rng() * 6, Y2 + 11, 5, 7, rng() < 0.5 ? '#9db6a0' : '#b9775a'); p.r(X2 + 18, Y2 + 22, 6, 8, rng() < 0.5 ? '#c9c2a8' : '#6f8aa0'); }
    else { p.r(X2, Y2, TS, TS, '#3c4447'); p.r(X2, Y2 + 4, TS, 10, '#7a5a44'); p.r(X2, Y2 + 6, TS, 2, '#a07a58'); p.r(X2, Y2 + 20, TS, 7, '#5f6d72'); p.r(X2 + 12, Y2 + 2, 5, 14, '#4f3a2c'); }
    p.r(X2, Y2 + 30, TS, 2, '#17130f');
  }
  var u = R.up;
  p.r(u[0] * TS + 4, u[1] * TS - 2, 24, 30, 'rgba(255,236,180,.28)');
  p.r(u[0] * TS + 8, u[1] * TS - 6, 3, 32, '#c49a62'); p.r(u[0] * TS + 21, u[1] * TS - 6, 3, 32, '#c49a62');
  for (var r = 0; r < 5; r++) p.r(u[0] * TS + 8, u[1] * TS - 2 + r * 6, 16, 3, '#a87c4a');
  if (R.down) {
    var d = R.down;
    p.r(d[0] * TS + 3, d[1] * TS + 4, 26, 24, '#0d0b0a'); p.r(d[0] * TS + 3, d[1] * TS + 4, 26, 3, '#6a6058');
    p.r(d[0] * TS + 9, d[1] * TS + 8, 3, 20, '#8a6a46'); p.r(d[0] * TS + 20, d[1] * TS + 8, 3, 20, '#8a6a46');
    for (var r2 = 0; r2 < 3; r2++) p.r(d[0] * TS + 9, d[1] * TS + 12 + r2 * 6, 14, 2, '#6d5236');
  }
  R.floorCv = c;
}
var crateCv = null;
function crateSprite(open, quest) {
  if (!crateCv) crateCv = {
    shut: sprite(28, 28, function (p) { p.r(3, 8, 22, 17, '#8a6440'); p.r(3, 8, 22, 4, '#a87c52'); p.l(5, 13, 22, 23, '#5d4029', 2); p.r(3, 24, 22, 2, '#5d4029'); p.r(12, 10, 4, 4, '#c9a35a'); }),
    open: sprite(28, 28, function (p) { p.r(3, 13, 22, 12, '#6a4c30'); p.r(5, 13, 18, 5, '#241a12'); p.l(3, 12, 12, 3, '#a87c52', 3); }),
    quest: sprite(28, 28, function (p) { p.r(3, 8, 22, 17, '#5f7a80'); p.r(3, 8, 22, 4, '#86a2a8'); p.r(3, 16, 22, 3, '#4f8a4a'); p.r(12, 10, 4, 5, '#f2d27a'); p.r(3, 24, 22, 2, '#3a4a4e'); })
  };
  return open ? crateCv.open : quest ? crateCv.quest : crateCv.shut;
}

function ruinTap(wx, wy) {
  var tx = Math.floor(wx / TS), ty = Math.floor(wy / TS), i;
  R.target = null; R.crate = null; R.goal = null;
  var pt = ruinTile();
  for (i = 0; i < R.enemies.length; i++) {
    var e = R.enemies[i];
    if (Math.abs(wx - e.x) < 22 && wy > e.y - 34 && wy < e.y + 10) { R.target = e; R.path = []; return; }
  }
  for (i = 0; i < R.crates.length; i++) {
    var c = R.crates[i];
    if (!c.open && c.x === tx && (c.y === ty || c.y === ty + 1)) {
      R.crate = c;
      R.path = bfs(rPass, pt[0], pt[1], function (x, y) { return Math.max(Math.abs(x - c.x), Math.abs(y - c.y)) === 1; }) || [];
      if (Math.max(Math.abs(pt[0] - c.x), Math.abs(pt[1] - c.y)) === 1) R.path = [];
      return;
    }
  }
  var isUp = Math.abs(tx - R.up[0]) === 0 && Math.abs(ty - R.up[1]) <= 1;
  var isDown = R.down && tx === R.down[0] && Math.abs(ty - R.down[1]) <= 1;
  if (isUp) { R.goal = 'up'; tx = R.up[0]; ty = R.up[1]; }
  else if (isDown) { R.goal = 'down'; tx = R.down[0]; ty = R.down[1]; }
  if (!rPass(tx, ty)) return;
  R.path = bfs(rPass, pt[0], pt[1], function (x, y) { return x === tx && y === ty; }) || [];
}
/* the swing starts now; the blow lands partway through it, in strike() */
function attack(e) {
  R.cd = 0.45;
  R.swing = SWING_T; R.foe = e; R.struck = false;
}
function strike(e) {
  if (!e || R.enemies.indexOf(e) < 0) return;
  e.hp -= G.built.shop ? 2 : 1;
  e.flash = 0.18; e.awake = true;
  var dx = e.x - G.rx, dy = e.y - G.ry, d = Math.sqrt(dx * dx + dy * dy) || 1;
  var nx = e.x + dx / d * 7, ny = e.y + dy / d * 7;
  if (rPass(Math.floor(nx / TS), Math.floor((ny - 4) / TS))) { e.x = nx; e.y = ny; }
  sfx('hit');
  var spark = e.type === 'wisp' ? '#a7ffcb' : '#ffd27a';
  impact(e.x - dx / d * 8, e.y - 12 - dy / d * 4, spark, e.hp <= 0 ? 0.1 : 0.055, e.hp <= 0);
  puff(e.x, e.y - 10, spark, 6, 60);
  if (e.hp <= 0) {
    if (ENEMY[e.type].boss) wardenDown(e);
    R.shake = Math.max(R.shake, 0.1);
    R.enemies.splice(R.enemies.indexOf(e), 1);
    R.target = null;
    sfx('poof');
    puff(e.x, e.y - 10, '#b8aa90', 16, 90);
    stat('foes');
    if (Math.random() < 0.5) ruinGain([['scrap', 1]], e.x, e.y);
  }
}
function ruinGain(list, x, y) {
  list.forEach(function (l) { R.bag[l[0]] = (R.bag[l[0]] || 0) + l[1]; });
  loot(list, x, y);
}
/* the warden falls: a crate is left where it stood, and the first time, what it was guarding */
function wardenDown(e) {
  var tx = Math.floor(e.x / TS), ty = Math.floor((e.y - 4) / TS), spot = null;
  for (var r = 0; r < 4 && !spot; r++) for (var dy = -r; dy <= r && !spot; dy++) for (var dx = -r; dx <= r && !spot; dx++) {
    var x = tx + dx, y = ty + dy, pt = ruinTile();
    if (rPass(x, y) && !(x === pt[0] && y === pt[1]) && !(x === R.up[0] && y === R.up[1])) spot = [x, y];
  }
  if (!spot) spot = [tx, ty];
  var flag = 'warden_' + R.id, first = !G.flags[flag], find = WARDEN_FIND[R.id];
  G.flags[flag] = (G.flags[flag] || 0) + 1;
  stat('wardens');
  R.shake = 0.35;
  impact(e.x, e.y - 20, '#ffd27a', 0.14, true);
  R.crates.push({ x: spot[0], y: spot[1], open: false, quest: true, story: first ? find : null,
    loot: first ? [['part', 2], ['scrap', 5]].concat(find.loot) : [['part', 1], ['scrap', 4]] });
  toast(first ? 'The warden comes apart. Something was behind it.' : 'The warden comes apart again. It always seems to pull itself back together.');
}
function openCrate(c) {
  c.open = true;
  sfx('crate');
  ruinGain(c.loot, (c.x + 0.5) * TS, (c.y + 0.6) * TS);
  if (c.story) { showCard({ title: c.story.title, text: c.story.text, buttons: [['Take it all', null, 'go']] }); return; }
  if (c.quest) { var it = ITEMS[c.loot[0][0]]; showCard({ title: it.n, text: it.d, icon: c.loot[0][0], buttons: [['Take it', null, 'go']] }); }
}
function hurt(e, big) {
  if (R.iframe > 0) { floatText(G.rx, G.ry - 40, 'Dodged', '#d8eef8'); return; }
  var dmg = Math.ceil((big || ENEMY[e.type].dmg) * (G.built.clinic ? 0.7 : 1));
  G.hp = Math.max(0, G.hp - dmg);
  R.shake = 0.22;
  var ax = G.rx - e.x, ay = G.ry - e.y, d = Math.sqrt(ax * ax + ay * ay) || 1;
  R.recoil = 0.16; R.rcx = ax / d; R.rcy = ay / d;
  burst(G.rx - ax / d * 6, G.ry - 18, '#ff8a70');
  sfx('hurt');
  floatText(G.rx, G.ry - 40, '-' + dmg, '#ff8a70');
  updateHud();
  if (G.hp <= 0) defeat();
}
function defeat() {
  if (R.dead) return;
  R.dead = true;
  var lost = [];
  Object.keys(R.bag).forEach(function (k) {
    if (ITEMS[k].quest) return;
    var n = Math.min(count(k), Math.floor(R.bag[k] / 2));
    if (n > 0) { take(k, n); lost.push(n + ' ' + ITEMS[k].n.toLowerCase()); }
  });
  fadeDo(function () {
    leaveRuin();
    G.hp = 40; G.energy = Math.max(10, G.energy - 20); G.min += 60;
    updateHud(); updateToolbar();
    showCard({ title: 'You crawl back out', text: lost.length ? 'You dropped ' + lost.join(', ') + ' on the way out.' : 'Bruised, but you kept what you found.', buttons: [['Alright', null, 'go']] });
  });
}
function leaveRuin(silent) {
  var id = R.id;
  R = null;
  ruinView(false);
  floats.length = 0; parts.length = 0;
  if (Z !== 'district') useZone('district');
  G.zone = 'district';
  var d = RUIN_DOORS[id];
  placeXY(G, d[0], d[1]); G.dir = 0;
  if (G.dog) placeXY(G.dog, d[0], d[1] + 1);
  snapCam();
  updateHud();
  if (!silent) saveGame();
}
/* dodge: a quick dash away from the closest threat, untouchable for a moment */
function dodge() {
  if (!R || R.dead || R.dodgeCd > 0 || R.dash) return;
  var near = null, nd = 1e9;
  R.enemies.forEach(function (e) { var d = Math.hypot(e.x - G.rx, e.y - G.ry); if (e.awake && d < nd) { nd = d; near = e; } });
  var dx, dy;
  if (near) { dx = G.rx - near.x; dy = G.ry - near.y; } else { var f = facing(G.dir); dx = -f[0]; dy = -f[1]; }
  /* straight away if it's open; otherwise the nearest angle that is, so a wall at your back doesn't eat the dodge */
  var base = Math.atan2(dy, dx), best = null;
  [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, Math.PI].some(function (off) {
    var a = base + off, cx = Math.cos(a), cy = Math.sin(a), run = 0;
    while (run < 68 && rPass(Math.floor((G.rx + cx * (run + 4)) / TS), Math.floor((G.ry + cy * (run + 4) - 4) / TS))) run += 4;
    if (!best || run > best.run) best = { cx: cx, cy: cy, run: run };
    return run >= 56;
  });
  R.dash = { t: 0.2, vx: best.cx * 340, vy: best.cy * 340 };
  R.iframe = 0.42; R.dodgeCd = 0.95;
  R.path = []; R.target = null; R.crate = null; R.goal = null;
  sfx('step', { vol: 0.8 });
  puff(G.rx, G.ry - 2, '#b8aa90', 6, 30);
}
function dashStep(dt) {
  var d = R.dash, nx = G.rx + d.vx * dt, ny = G.ry + d.vy * dt;
  var ok = function (x, y) { return rPass(Math.floor(x / TS), Math.floor((y - 4) / TS)); };
  if (ok(nx, ny)) { G.rx = nx; G.ry = ny; } else if (ok(nx, G.ry)) G.rx = nx; else if (ok(G.rx, ny)) G.ry = ny;
  P.dist += Math.hypot(d.vx, d.vy) * dt; P.moving = true;
  d.t -= dt;
  if (d.t <= 0) R.dash = null;
}
function slamHit(e) {
  R.shake = 0.35;
  sfx('break', { vol: 0.8 });
  for (var a = 0; a < 16; a++) puff(e.x + Math.cos(a / 16 * Math.PI * 2) * SLAM_R * 0.8, e.y + Math.sin(a / 16 * Math.PI * 2) * SLAM_R * 0.5, '#b8aa90', 1, 30);
  if (Math.hypot(G.rx - e.x, (G.ry - e.y) * 1.4) < SLAM_R) hurt(e, 22);
}
function updateRuin(dt) {
  if (!R || R.dead) return;
  P.moving = false;
  R.cd -= dt;
  if (R.iframe > 0) R.iframe -= dt;
  if (R.dodgeCd > 0) R.dodgeCd -= dt;
  $('dodge').classList.toggle('cool', R.dodgeCd > 0 || !!R.dash);
  if (R.dash) dashStep(dt);
  if (R.recoil > 0) R.recoil -= dt;
  if (R.swing > 0) {
    R.swing -= dt;
    if (!R.struck && 1 - R.swing / SWING_T >= SWING_HIT) { R.struck = true; strike(R.foe); if (!R || R.dead) return; }
  }
  if (R.shake > 0) R.shake -= dt;
  var pt = ruinTile(), i;
  if (R.target && R.enemies.indexOf(R.target) < 0) R.target = null;
  if (!R.dash && !R.target && !R.path.length && !R.crate) {
    for (i = 0; i < R.enemies.length; i++) {
      var q = R.enemies[i];
      if (Math.abs(q.x - G.rx) < 38 && Math.abs(q.y - G.ry) < 38) { R.target = q; break; }
    }
  }
  if (R.target && !R.dash) {
    var t = R.target, tdx = t.x - G.rx, tdy = t.y - G.ry;
    if (tdx * tdx + tdy * tdy < 44 * 44) {
      R.path = [];
      G.dir = dirOf(tdx, tdy);
      if (R.cd <= 0) attack(t);
    } else if (!R.path.length) {
      var ex = Math.floor(t.x / TS), ey = Math.floor((t.y - 4) / TS);
      R.path = bfs(rPass, pt[0], pt[1], function (x, y) { return Math.max(Math.abs(x - ex), Math.abs(y - ey)) <= 1; }) || [];
      if (!R.path.length) R.target = null;
    }
  }
  if (R.dash) { /* the dash moves you this frame */ }
  else if (R.path.length) {
    var spd = 118 * dt;
    P.moving = true;
    while (spd > 0 && R.path.length) {
      var nx = (R.path[0][0] + 0.5) * TS, ny = R.path[0][1] * TS + 22, dx = nx - G.rx, dy = ny - G.ry, d = Math.sqrt(dx * dx + dy * dy);
      if (d > 0.5) G.dir = dirOf(dx, dy);
      if (d <= spd) { G.rx = nx; G.ry = ny; spd -= d; P.dist += d; R.path.shift(); }
      else { G.rx += dx / d * spd; G.ry += dy / d * spd; P.dist += spd; spd = 0; }
    }
    var s = Math.floor(P.dist / 24);
    if (s !== P.step) { P.step = s; sfx('step', { vol: 0.45 }); }
  } else {
    pt = ruinTile();
    if (R.crate && Math.max(Math.abs(pt[0] - R.crate.x), Math.abs(pt[1] - R.crate.y)) === 1) {
      var c = R.crate; R.crate = null;
      G.dir = dirOf(c.x - pt[0], c.y - pt[1]);
      openCrate(c);
    } else if (R.goal === 'up' && pt[0] === R.up[0] && pt[1] === R.up[1]) {
      R.goal = null; sfx('door'); fadeDo(function () { if (R) leaveRuin(); }); R.dead = true;
    } else if (R.goal === 'down' && pt[0] === R.down[0] && pt[1] === R.down[1]) {
      R.goal = null; sfx('door'); R.dead = true;
      fadeDo(function () { if (!R) return; R.dead = false; makeFloor(R.floor + 1); toast(R.floor === RUIN_FLOORS ? 'The bottom floor. Something big is breathing down here.' : R.floor === 4 ? 'Floor 4. The walls sweat, and something crawls in the pipes.' : 'Floor ' + R.floor + '. It gets darker.'); });
    }
  }
  if (!R || R.dead) return;
  for (i = R.enemies.length - 1; i >= 0; i--) {
    var e = R.enemies[i], def = ENEMY[e.type];
    if (e.flash > 0) e.flash -= dt;
    var ax = G.rx - e.x, ay = G.ry - e.y, dist = Math.sqrt(ax * ax + ay * ay);
    if (dist < TS * 5.5) e.awake = true;
    if (!e.awake) continue;
    e.cd -= dt; e.re -= dt;
    if (e.lunge > 0) e.lunge -= dt;
    if (def.boss) {
      if (e.slam > 0) { e.slam -= dt; if (e.slam <= 0) { e.slam = 0; slamHit(e); if (!R || R.dead) return; } continue; }
      e.slamCd -= dt;
      if (e.slamCd <= 0 && dist < SLAM_R * 1.5 && !(e.wind > 0)) { e.slam = SLAM_WIND; e.slamCd = 4.2; sfx('hurt', { vol: 0.35, rate: 0.6 }); continue; }
    }
    /* a wind-up you can see, then the lunge; it only lands if you're still close */
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) { e.wind = 0; e.lunge = 0.16; if (dist < 38) { hurt(e); if (!R || R.dead) return; } }
      continue;
    }
    if (dist < 30) {
      if (e.cd <= 0) { e.cd = 1.25; e.wind = e.windT = def.wind || 0.3; }
      continue;
    }
    if (e.re <= 0) {
      e.re = 0.5;
      var sx = Math.floor(e.x / TS), sy = Math.floor((e.y - 4) / TS), goal = ruinTile();
      e.path = bfs(rPass, sx, sy, function (x, y) { return x === goal[0] && y === goal[1]; }) || [];
    }
    var step = def.spd * dt;
    if (dist < 44) { e.x += ax / dist * step; e.y += ay / dist * step; }
    else if (e.path.length) {
      var gx = (e.path[0][0] + 0.5) * TS, gy = e.path[0][1] * TS + 22, mx = gx - e.x, my = gy - e.y, md = Math.sqrt(mx * mx + my * my);
      if (md <= step) { e.x = gx; e.y = gy; e.path.shift(); } else { e.x += mx / md * step; e.y += my / md * step; }
    }
  }
}
