/* actors: the player, the task queue, farming, neighbors, the dog */
var P = { path: [], act: null, actT: 0, dist: 0, step: 0, moving: false, sel: null };
var queue = [];
var floats = [], parts = [], shakes = {};
var npcRun = {};
var dogRun = { moving: false, dist: 0, idle: 0, dir: 2 };
var ACT_TIME = { till: 0.26, plant: 0.22, water: 0.22, harvest: 0.22, hit: 0.32, use: 0.02, talk: 0.02, pet: 0.02, pick: 0.3, fish: 1.6, visit: 0.02 };

function playerTile() { return [Math.floor(G.px / TS), Math.floor((G.py - 4) / TS)]; }
function actorTile(a) { return [Math.floor(a.x / TS), Math.floor((a.y - 4) / TS)]; }
function nodePx(i) { return [(i % MW + 0.5) * TS, ((i / MW) | 0) * TS + 22]; }
function dirOf(dx, dy) { return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0); }
function floatText(wx, wy, text, color) { floats.push({ x: wx, y: wy, t: 0, s: text, c: color || '#fff3d6' }); }
function puff(wx, wy, color, n, up) {
  if (reduceMotion) n = Math.ceil(n / 3);
  for (var i = 0; i < n; i++) parts.push({ x: wx + (Math.random() - 0.5) * 18, y: wy + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 60, vy: -Math.random() * (up || 70) - 10, t: 0, life: 0.35 + Math.random() * 0.3, c: color });
}
function cancelTasks() { queue.length = 0; P.path = []; P.act = null; }

function spend(e) {
  if (G.energy < e) {
    cancelTasks();
    toast("You're worn out. Eat something or sleep in the shack.");
    sfx('error');
    return false;
  }
  G.energy -= e;
  if (G.energy <= 14 && !G.flags.tiredDay) { G.flags.tiredDay = 1; toast('Energy is running low.'); }
  return true;
}

/* ---------- tasks ---------- */
function taskGoals(t) {
  if (t.kind === 'walk') return passable(t.tx, t.ty) ? [[t.tx, t.ty]] : reachTiles(t.tx, t.ty, 1, 1, false);
  if (t.kind === 'use') return reachTiles(t.s.x, t.s.y, t.s.w, t.s.h, false);
  if (t.kind === 'talk') { if (!npcHere(t.id)) return null; var nt = actorTile(G.npc[t.id]); return reachTiles(nt[0], nt[1], 1, 1, true); }
  if (t.kind === 'visit') { var vt = actorTile(t.v); return reachTiles(vt[0], vt[1], 1, 1, true); }
  if (t.kind === 'fish') return reachTiles(t.s.x, t.s.y, t.s.w, t.s.h, false);
  if (t.kind === 'pet') { if (!G.dog) return null; var dt = actorTile(G.dog); return reachTiles(dt[0], dt[1], 1, 1, true); }
  return reachTiles(t.tx, t.ty, 1, 1, !G.objs[idx(t.tx, t.ty)]);
}
function canDo(t) {
  if (t.tx === undefined) return true;
  var i = idx(t.tx, t.ty), pl = G.plots[i];
  if (t.kind === 'till') return canTill(i);
  if (t.kind === 'plant') {
    var c = ITEMS[t.seed].seed;
    if (count(t.seed) <= 0) { toast('Out of ' + ITEMS[t.seed].n.toLowerCase() + '. Pick another from the Seeds button.'); dropKind('plant'); return false; }
    if (!canPlant(i, c)) {
      if (farmable[i] && !G.objs[i] && !G.decor[i] && (!pl || !pl.c) && G.tox[i] > CROPS[c].max) toastOnce('tox', 'Too poisoned for ' + CROPS[c].n.toLowerCase() + ' here (' + G.tox[i] + '%). Grow mustard or scrubflower first.');
      return false;
    }
    return true;
  }
  if (t.kind === 'water') {
    if (!pl || pl.w) return false;
    if (G.can <= 0) { toast('Your can is empty. Refill it at the rain barrel' + (G.built.pump ? ' or pump.' : '.')); sfx('error'); dropKind('water'); return false; }
    return true;
  }
  if (t.kind === 'harvest') return !!(pl && pl.r);
  if (t.kind === 'hit') return !!G.objs[i] && G.objs[i][0] !== OBJ.TREE && G.objs[i][0] !== OBJ.BUSH;
  if (t.kind === 'pick') return !!G.objs[i] && G.objs[i][0] === OBJ.BUSH;
  return true;
}
function dropKind(k) { for (var i = queue.length - 1; i >= 0; i--) if (queue[i].kind === k) queue.splice(i, 1); }

function startTask(t) {
  var pt = playerTile(), goals = taskGoals(t);
  if (!goals || !canDo(t)) { if (queue[0] === t) queue.shift(); return; }
  var here = goals.some(function (g) { return g[0] === pt[0] && g[1] === pt[1]; });
  if (!here) {
    var path = findPath(pt[0], pt[1], goals);
    if (!path) { toastOnce('reach', "Can't get there. Clear a way first."); if (queue[0] === t) queue.shift(); return; }
    P.path = path;
    return;
  }
  if (t.kind === 'walk') { queue.shift(); return; }
  var fx = t.tx, fy = t.ty;
  if (t.kind === 'use' || t.kind === 'fish') { fx = t.s.x + (t.s.w - 1) / 2; fy = t.s.y + (t.s.h - 1) / 2; }
  if (t.kind === 'talk') { var nt = actorTile(G.npc[t.id]); fx = nt[0]; fy = nt[1]; }
  if (t.kind === 'visit') { var vt = actorTile(t.v); fx = vt[0]; fy = vt[1]; }
  if (t.kind === 'pet') { var dt = actorTile(G.dog); fx = dt[0]; fy = dt[1]; }
  if (fx !== pt[0] || fy !== pt[1]) G.dir = dirOf(fx - pt[0], fy - pt[1]);
  P.act = t;
  P.actT = ACT_TIME[t.kind] || 0.2;
}

function finishTask(t) {
  var i = t.tx !== undefined ? idx(t.tx, t.ty) : -1;
  var wx = t.tx !== undefined ? (t.tx + 0.5) * TS : 0, wy = t.ty !== undefined ? (t.ty + 0.7) * TS : 0;
  var pl = G.plots[i];
  var keep = false;
  if (!canDo(t)) { if (queue[0] === t) queue.shift(); return; }
  if (t.kind === 'till') {
    if (spend(2)) { G.plots[i] = { w: G.weather === 'rain' ? 1 : 0, c: 0, a: 0, r: 0 }; sfx('hoe'); puff(wx, wy, '#8a6644', 7); }
  } else if (t.kind === 'plant') {
    var c = ITEMS[t.seed].seed;
    if (spend(pl ? 1 : 3)) {
      if (!pl) { pl = G.plots[i] = { w: G.weather === 'rain' ? 1 : 0, c: 0, a: 0, r: 0 }; sfx('hoe'); }
      pl.c = c; pl.a = 0; pl.r = 0;
      take(t.seed, 1);
      if (c === 'mustard' || c === 'scrub') stat('planted');
      sfx('plant'); puff(wx, wy, '#c9a35a', 4, 40);
      updateToolbar();
      coachOn('planted');
    }
  } else if (t.kind === 'water') {
    if (spend(1)) { pl.w = 1; G.can--; if (pl.c) stat('watered'); sfx('water'); puff(wx, wy - 8, '#7fc4f0', 8, 30); updateToolbar(); }
  } else if (t.kind === 'harvest') {
    if (spend(1)) harvest(i, wx, wy);
  } else if (t.kind === 'hit') {
    var o = G.objs[i], info = OBJ_INFO[o[0]];
    if (spend(info.e)) {
      o[1] -= G.built.shop ? 2 : 1;
      shakes[i] = 0.25;
      sfx(o[0] === OBJ.DEADTREE || o[0] === OBJ.LOG ? 'chop' : 'break');
      puff(wx, wy - 8, o[0] === OBJ.DEADTREE || o[0] === OBJ.LOG ? '#a5784c' : '#9b958c', 7);
      impact(wx, wy - 10, o[0] === OBJ.DEADTREE || o[0] === OBJ.LOG ? '#e8c890' : '#ffe9b0', o[1] <= 0 ? 0.07 : 0.04, o[1] <= 0);
      if (o[1] <= 0) breakObj(i, o[0], wx, wy); else keep = true;
    }
  } else if (t.kind === 'use') {
    useStruct(t.s);
  } else if (t.kind === 'talk') {
    talkTo(t.id);
  } else if (t.kind === 'pet') {
    petDog();
  } else if (t.kind === 'pick') {
    var b = G.objs[i];
    if (b[1] && spend(1)) { b[1] = 0; sfx('harvest'); puff(wx, wy - 10, '#a2486a', 8); loot([['berries', 2 + (Math.random() < 0.4 ? 1 : 0)]], wx, wy); stat('foraged'); }
    else if (!b[1]) toast('Picked clean. It fruits again in a day or two.');
  } else if (t.kind === 'fish') {
    fishCatch(t.s);
  } else if (t.kind === 'visit') {
    talkVisitor(t.v);
  }
  if (!keep && queue[0] === t) queue.shift();
}

function loot(list, wx, wy) {
  list.forEach(function (l, k) {
    if (l[1] <= 0) return;
    give(l[0], l[1]);
    floatText(wx, wy - 18 - k * 14, '+' + l[1] + ' ' + ITEMS[l[0]].n, ITEMS[l[0]].seed ? '#cfe39a' : '#fff3d6');
  });
  updateToolbar();
}
function harvest(i, wx, wy) {
  var pl = G.plots[i], c = CROPS[pl.c], got = [];
  c.yields.forEach(function (y) { got.push([y[0], y[1] + Math.floor(Math.random() * (y[2] - y[1] + 1))]); });
  if (c.bonus && Math.random() < c.bonus[1]) got.push([c.bonus[0], 1]);
  if (c.regrow) { pl.a = c.days - c.regrow; pl.r = 0; }
  else { pl.c = 0; pl.a = 0; pl.r = 0; }
  pl.w = G.weather === 'rain' ? 1 : pl.w;
  stat('harvested');
  sfx('harvest');
  puff(wx, wy - 10, '#8cc157', 9);
  loot(got, wx, wy);
}
function breakObj(i, type, wx, wy) {
  delete G.objs[i];
  stat('cleared');
  var got = [], r = Math.random();
  if (type === OBJ.RUBBLE) got = [['scrap', r < 0.5 ? 2 : 1], ['part', Math.random() < 0.08 ? 1 : 0]];
  else if (type === OBJ.SCRAP) got = [['scrap', r < 0.5 ? 3 : 2], ['part', Math.random() < 0.06 ? 1 : 0]];
  else if (type === OBJ.LOG) got = [['wood', r < 0.5 ? 3 : 2]];
  else if (type === OBJ.DEADTREE) got = [['wood', r < 0.5 ? 4 : 3]];
  else if (type === OBJ.BOULDER) got = [['scrap', 1], ['gear', Math.random() < 0.18 ? 1 : 0]];
  puff(wx, wy - 6, '#b8aa90', 12);
  loot(got, wx, wy);
}

function updatePlayer(dt) {
  P.moving = false;
  if (P.act) {
    P.actT -= dt;
    if (P.actT <= 0) { var a = P.act; P.act = null; finishTask(a); }
    return;
  }
  if (P.path.length) {
    var spd = (G.energy <= 0 ? 80 : 118) * dt;
    P.moving = true;
    while (spd > 0 && P.path.length) {
      var n = nodePx(P.path[0]), dx = n[0] - G.px, dy = n[1] - G.py, d = Math.sqrt(dx * dx + dy * dy);
      if (d > 0.5) G.dir = dirOf(dx, dy);
      if (d <= spd) { G.px = n[0]; G.py = n[1]; spd -= d; P.dist += d; P.path.shift(); }
      else { G.px += dx / d * spd; G.py += dy / d * spd; P.dist += spd; spd = 0; }
    }
    var s = Math.floor(P.dist / 24);
    if (s !== P.step) { P.step = s; sfx('step', { vol: 0.5 }); }
    return;
  }
  if (queue.length) { startTask(queue[0]); return; }
  if (!G.demo && !fading && exitAt[idx(playerTile()[0], playerTile()[1])]) takeExit();
}

/* ---------- taps and painting ---------- */
function alphaAt(cv, x, y) {
  if (x < 0 || y < 0 || x >= cv.width || y >= cv.height) return 0;
  return cv.getContext('2d').getImageData(x | 0, y | 0, 1, 1).data[3];
}
function structBox(s) {
  var cv = spriteFor(s);
  return { cv: cv, x: Math.round(s.x * TS + s.w * TS / 2 - cv.width / 2), y: (s.y + s.h) * TS - cv.height };
}
function structState(id) {
  if (id === 'shack') return G.built.home ? 'cozy' : (G.day >= 4 ? 'patched' : 'broken');
  if (id === 'radio') return G.built.radio ? 'fixed' : 'broken';
  if (id === 'pump') return G.built.pump ? 'fixed' : 'broken';
  if (id === 'rig') return G.built.rig ? 'fixed' : 'broken';
  if (id === 'slamp') return G.flags.lights ? 'lit' : 'dark';
  return '';
}
function houseState(s) {
  if (!s.who || !G.npc[s.who] || !G.npc[s.who].here) return 'boarded';
  return s.proj && G.built[s.proj] ? 'built' : 'lived';
}
function structHit(wx, wy) {
  var tx = Math.floor(wx / TS), ty = Math.floor(wy / TS);
  var list = shownStructs().slice().sort(function (a, b) { return (b.y + b.h) - (a.y + a.h); });
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    if (tx >= s.x && tx < s.x + s.w && ty >= s.y && ty < s.y + s.h) return s;
    var b = structBox(s);
    if (alphaAt(b.cv, wx - b.x, wy - b.y) > 100) return s;
  }
  return null;
}
function objHit(wx, wy) {
  var tx = Math.floor(wx / TS), ty = Math.floor(wy / TS);
  for (var dy = 2; dy >= 0; dy--) for (var dx = -1; dx <= 1; dx++) {
    var x = tx + dx, y = ty + dy;
    if (!inMap(x, y)) continue;
    var o = G.objs[idx(x, y)];
    if (!o) continue;
    if (dx === 0 && dy === 0) return [x, y];
    var cv = objSprites[o[0]][o[2] % objSprites[o[0]].length];
    var bx = x * TS + TS / 2 - cv.width / 2, by = (y + 1) * TS - cv.height;
    if (alphaAt(cv, wx - bx, wy - by) > 100) return [x, y];
  }
  return null;
}
/* a near miss: the closest rubble, bush or ripe crop around the tap, when the tapped tile has nothing to do */
function nearHit(wx, wy) {
  var tx = Math.floor(wx / TS), ty = Math.floor(wy / TS), best = null, bd = TS * 0.8;
  for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
    var x = tx + dx, y = ty + dy;
    if (!inMap(x, y)) continue;
    var i = idx(x, y), o = G.objs[i], pl = G.plots[i], kind = null;
    if (pl && pl.r) kind = 'harvest';
    else if (o && o[0] === OBJ.BUSH) kind = 'pick';
    else if (o && o[0] !== OBJ.TREE) kind = 'hit';
    if (!kind) continue;
    /* things stand up from their tile, so aim a little above its middle */
    var d = Math.hypot(wx - (x + 0.5) * TS, wy - ((y + 0.5) * TS - 6));
    if (d < bd) { bd = d; best = { kind: kind, tx: x, ty: y }; }
  }
  return best;
}
function tapAt(wx, wy) {
  var tx = Math.floor(wx / TS), ty = Math.floor(wy / TS), k, id;
  if (!inMap(tx, ty)) return;
  cancelTasks();
  stopTravel();
  for (k = 0; k < PIDS.length; k++) {
    id = PIDS[k];
    var n = G.npc[id];
    if (npcHere(id) && Math.abs(wx - n.x) < 17 && wy > n.y - 40 && wy < n.y + 8) { queue.push({ kind: 'talk', id: id }); return; }
  }
  var vis = visitorsHere();
  for (k = 0; k < vis.length; k++) if (Math.abs(wx - vis[k].x) < 17 && wy > vis[k].y - 40 && wy < vis[k].y + 8) { queue.push({ kind: 'visit', v: vis[k] }); return; }
  if (G.dog && Math.abs(wx - G.dog.x) < 17 && wy > G.dog.y - 24 && wy < G.dog.y + 6) { queue.push({ kind: 'pet' }); return; }
  var s = structHit(wx, wy);
  if (s) { queue.push({ kind: s.id === 'dock' || s.id === 'rock' ? 'fish' : 'use', s: s }); return; }
  var i = idx(tx, ty), pl = G.plots[i];
  if (exitAt[i]) { queue.push({ kind: 'walk', tx: tx, ty: ty }); return; }
  if (pl && pl.r) { queue.push({ kind: 'harvest', tx: tx, ty: ty }); return; }
  var oh = objHit(wx, wy);
  if (oh) {
    var o = G.objs[idx(oh[0], oh[1])];
    if (o[0] === OBJ.TREE) { toast('A living tree. Leave it be.'); queue.push({ kind: 'walk', tx: oh[0], ty: oh[1] }); return; }
    if (o[0] === OBJ.BUSH) { queue.push({ kind: 'pick', tx: oh[0], ty: oh[1] }); return; }
    queue.push({ kind: 'hit', tx: oh[0], ty: oh[1] }); return;
  }
  if (G.tool === 'hoe' && canTill(i)) { queue.push({ kind: 'till', tx: tx, ty: ty }); return; }
  if (G.tool === 'seed' && farmable[i] && !G.decor[i] && (!pl || !pl.c)) { queue.push({ kind: 'plant', tx: tx, ty: ty, seed: G.sel }); return; }
  if (G.tool === 'water' && pl && !pl.w) { queue.push({ kind: 'water', tx: tx, ty: ty }); return; }
  if (!(pl && pl.c)) { var nh = nearHit(wx, wy); if (nh) { queue.push(nh); return; } }
  if (pl && pl.c && !pl.r) {
    var c = CROPS[pl.c];
    toast(c.n + ': ' + pl.a + '/' + c.days + ' days. ' + (pl.w ? 'Watered.' : 'Needs water.') + ' Soil ' + G.tox[i] + '% toxic.');
  } else if (G.tool === 'hand' && farmable[i] && !pl) toastOnce('soil' + (G.tox[i] >> 4), 'Soil here is ' + G.tox[i] + '% toxic.');
  else if (G.tool !== 'hand' && !ZONE.farm && !ZONE.indoor) toastOnce('nofarm', 'Farming happens back on the homestead. Here you can clear junk for scrap and wood.');
  queue.push({ kind: 'walk', tx: tx, ty: ty });
}
/* drag with a tool: add a tile to the queue */
function paintAt(tx, ty) {
  if (!inMap(tx, ty)) return;
  stopTravel();
  var i = idx(tx, ty), pl = G.plots[i], kind = null;
  if (pl && pl.r) kind = 'harvest';
  else if (G.tool === 'hoe' && canTill(i)) kind = 'till';
  else if (G.tool === 'water' && pl && !pl.w) kind = 'water';
  else if (G.tool === 'seed' && farmable[i] && !G.objs[i] && !G.decor[i] && (!pl || !pl.c)) kind = 'plant';
  if (!kind) return;
  if (queue.some(function (q) { return q.tx === tx && q.ty === ty; })) return;
  if (queue.length === 1 && queue[0].kind === 'walk') cancelTasks();
  if (queue.length >= 60) return;
  queue.push({ kind: kind, tx: tx, ty: ty, seed: G.sel });
}

/* ---------- neighbors ---------- */
function npcTarget(id) {
  var n = G.npc[id], m = G.min, ev = eventSpot(id);
  if (ev) return ev;
  if (n.partner) {
    if (G.built.home && (m >= 900 || m < 60)) return { z: 'home_in', x: 4, y: 5 };
    if (m >= 420 && m < 560) return { z: 'home', x: 18, y: 20 };
  }
  var sch = SCHEDULE[id], t = sch[0];
  for (var i = 0; i < sch.length; i++) if (sch[i][0] <= m) t = sch[i];
  /* Theo keeps to the creek until he trusts you */
  if (id === 'theo' && hearts('theo') < 2 && !G.built.bridge && t[1] !== 'creek' && t[1] !== 'theo_in') return { z: 'creek', x: 27, y: 16 };
  return { z: t[1], x: t[2], y: t[3] };
}
function placeAt(a, tx, ty) { var p = nodePx(idx(tx, ty)); a.x = p[0]; a.y = p[1]; }
function updateNpcs(dt) {
  PIDS.forEach(function (id) {
    var n = G.npc[id];
    if (!n.here) return;
    var tg = npcTarget(id);
    if (n.zone !== tg.z) {
      var hop = nextHop(n.zone, tg.z);
      if (!hop) { n.zone = tg.z; placeXY(n, tg.x, tg.y); return; }
      if (n.zone !== Z) {
        /* out of sight: a few minutes per leg of the walk */
        if (!n.hopT) n.hopT = G.min + 6;
        if (G.min >= n.hopT) { hopNpc(id, hop); if (n.zone === Z) npcRun[id] = null; }
        return;
      }
      var link = linkTo(n.zone, hop);
      walkNpc(id, n, link.at, dt, function () { hopNpc(id, hop); });
      return;
    }
    if (n.zone !== Z) { n.hopT = 0; return; }
    walkNpc(id, n, [tg.x, tg.y], dt, null);
  });
}
function walkNpc(id, n, target, dt, arrived) {
  var R = npcRun[id] || (npcRun[id] = { path: [], key: '', dist: 0, moving: false });
  var held = queue.some(function (q) { return q.kind === 'talk' && q.id === id; });
  var key = target[0] + ',' + target[1];
  if (key !== R.key) {
    R.key = key;
    var from = actorTile(n), path = findPath(from[0], from[1], [target]);
    if (path === null) { placeAt(n, target[0], target[1]); path = []; }
    R.path = path;
  }
  R.moving = false;
  if (!held && R.path.length) {
    var spd = 58 * dt;
    var p = nodePx(R.path[0]), dx = p[0] - n.x, dy = p[1] - n.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d <= spd) { n.x = p[0]; n.y = p[1]; R.path.shift(); } else { n.x += dx / d * spd; n.y += dy / d * spd; }
    n.dir = dirOf(dx, dy); R.dist += spd; R.moving = true;
  } else if (!held && arrived) {
    arrived();
  } else {
    var px = G.px - n.x, py = G.py - n.y;
    n.dir = (held || px * px + py * py < 64 * 64) ? dirOf(px, py) : 0;
  }
}

/* ---------- dog ---------- */
function updateDog(dt) {
  var d = G.dog;
  if (!d) return;
  var dx = G.px - d.x, dy = G.py - d.y, dist = Math.sqrt(dx * dx + dy * dy);
  dogRun.moving = false;
  if (dist > 260) { d.x = G.px - 24; d.y = G.py; }
  else if (dist > 46) {
    var spd = Math.min(150, dist * 1.7) * dt;
    d.x += dx / dist * spd; d.y += dy / dist * spd;
    dogRun.moving = true; dogRun.dist += spd; dogRun.idle = 0;
    if (Math.abs(dx) > 6) dogRun.dir = dx < 0 ? 1 : 2;
  } else dogRun.idle += dt;
}
function petDog() {
  if (!G.dog) return;
  sfx('dog');
  floatText(G.dog.x, G.dog.y - 26, '♥', '#f08aa0');
  if (G.flags.petDay !== G.day) { G.flags.petDay = G.day; G.energy = Math.min(maxEnergy(), G.energy + 4); toast(G.dogName + ' leans on your leg. +4 energy.'); }
  else toast(G.dogName + ' is very pleased about this.');
}

function updateFx(dt) {
  var i;
  for (i = floats.length - 1; i >= 0; i--) { floats[i].t += dt; if (floats[i].t > 1.3) floats.splice(i, 1); }
  for (i = parts.length - 1; i >= 0; i--) {
    var p = parts[i];
    p.t += dt; p.vy += 190 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.t > p.life) parts.splice(i, 1);
  }
  Object.keys(shakes).forEach(function (k) { shakes[k] -= dt; if (shakes[k] <= 0) delete shakes[k]; });
  updateBursts(dt);
}
