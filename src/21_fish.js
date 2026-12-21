/* fish: fishing as a small game of its own.
   aim   a gauge swings; tap to cast. A strong cast reaches deeper water, where the bigger fish are.
   wait  the bobber sits. Nibbles twitch it; tapping now spooks whatever's down there.
   bite  the bobber goes under: tap in time to set the hook.
   reel  hold to reel in. When the fish runs, let go, or the line snaps. Let go too long and it slips off.
   What bites depends on the water, the weather, the hour and how healed the valley is. Theo notices what you catch. */
var FISH_SPOTS = {
  dock: { water: 'creek', n: 'the creek' },
  rock: { water: 'pool', n: 'the deep pool' },
  pondbank: { water: 'pond', n: 'the pond' }
};
/* str: how hard it pulls. run: how often and how wildly it runs. react: seconds you get to strike. size in inches */
var FISH = {
  junk: { item: 'scrap', str: 0.1, run: 0.1, react: 1.1, size: [0, 0] },
  minnow: { item: 'minnow', str: 0.12, run: 0.25, react: 0.95, size: [2, 4] },
  fish: { item: 'fish', str: 0.32, run: 0.45, react: 0.8, size: [7, 15] },
  perch: { item: 'perch', str: 0.28, run: 0.4, react: 0.8, size: [6, 11] },
  catfish: { item: 'catfish', str: 0.5, run: 0.45, react: 0.7, size: [12, 27] },
  eel: { item: 'eel', str: 0.45, run: 0.85, react: 0.6, size: [15, 31] },
  mossback: { item: 'mossback', str: 0.72, run: 0.7, react: 0.6, size: [36, 42] }
};
var FISH_ORDER = ['minnow', 'fish', 'perch', 'catfish', 'eel', 'mossback'];
var FISH_WHERE = {
  minnow: 'Anywhere with water. Herons count on them.',
  fish: 'The creek and the deep pool, any time.',
  perch: 'The homestead pond, once the pump has cleaned it.',
  catfish: 'Deep, still water after six in the evening.',
  eel: 'The creek and the deep pool, when it rains.',
  mossback: 'The deep pool. Theo swears it is real.'
};
var FISH_DAILY = 10;

var fishing = null;

function fishSpotAt(s) { return s && FISH_SPOTS[s.id] && (!s.show || s.show()) ? FISH_SPOTS[s.id] : null; }
/* the water tile you cast toward, and which way is out, from wherever you stand */
function fishWater(s) {
  var cx = s.x + (s.w - 1) / 2, cy = s.y + (s.h - 1) / 2, best = null;
  for (var r = 1; r <= 4 && !best; r++) {
    for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      var x = Math.round(cx + dx), y = Math.round(cy + dy);
      if (!inMap(x, y) || terrain[idx(x, y)] !== 2) continue;
      var d = Math.hypot(x - G.px / TS, y - G.py / TS);
      if (!best || d < best.d) best = { x: x, y: y, d: d };
    }
  }
  if (!best) return { x: cx - 1, y: cy, ox: -1, oy: 0 };
  var ox = best.x + 0.5 - G.px / TS, oy = best.y + 0.5 - G.py / TS, l = Math.hypot(ox, oy) || 1;
  return { x: best.x, y: best.y, ox: ox / l, oy: oy / l };
}

/* what might bite here, now, on a cast this strong */
function fishOdds(water, power) {
  var night = G.min >= 720, rain = G.weather === 'rain', g = G.green, big = power > 0.8 ? 1.6 : 1, log = G.ev.fishLog;
  var w = { junk: Math.max(5, 34 - g * 0.6), minnow: 22 };
  if (water === 'creek') { w.fish = 20 + g * 0.6; if (rain) w.eel = 22 * big; }
  if (water === 'pool') {
    w.fish = 26 + g * 0.5; w.minnow = 10;
    if (night) w.catfish = 30 * big;
    if (rain) w.eel = 18 * big;
    if (g >= 35 && !(log.mossback && log.mossback.n)) w.mossback = 7 * big;
  }
  if (water === 'pond') { w.perch = 14 + g * 0.8; if (night) w.catfish = 18 * big; }
  if (G.weather === 'acid') Object.keys(w).forEach(function (k) { if (k !== 'junk') w[k] *= 0.4; });
  if (big > 1) w.minnow *= 0.5;
  return w;
}
function pickFish(w) {
  var keys = Object.keys(w), sum = 0, k;
  for (k = 0; k < keys.length; k++) sum += w[keys[k]];
  var r = Math.random() * sum;
  for (k = 0; k < keys.length; k++) { r -= w[keys[k]]; if (r <= 0) return keys[k]; }
  return keys[0];
}

/* ---------- starting and stopping ---------- */
function startFishing(s) {
  var spot = fishSpotAt(s);
  if (!spot || fishing) return;
  if (G.ev.fishDay !== G.day) { G.ev.fishDay = G.day; G.ev.fishN = 0; }
  if (G.ev.fishN >= FISH_DAILY) { toast("The fish have gone quiet. Try again tomorrow."); return; }
  var wt = fishWater(s);
  fishing = { s: s, spot: spot, zone: Z, wt: wt, st: 'aim', t: 0, pow: 0, hold: false, ten: 0, prog: 0, msgT: 0, bob: [0, 0], splashT: 0 };
  G.dir = dirOf(wt.ox, wt.oy);
  focusCam((G.px + (wt.x + 0.5) * TS) / 2, (G.py + (wt.y + 0.5) * TS) / 2 - 10);
  $('tools').classList.add('hidden');
  $('hint').classList.add('hidden');
  $('fishui').classList.remove('hidden');
  $('app').classList.add('fishing');
  fishMsg('Tap to cast. Tap when the gauge is high for a long cast.');
  coachOn('fish');
}
function stopFishing(quiet) {
  if (!fishing) return;
  fishing = null;
  $('fishui').classList.add('hidden');
  $('app').classList.remove('fishing');
  if (G && !G.demo && !dlg.open) $('tools').classList.remove('hidden');
  focusCam(null);
  if (!quiet) updateToolbar();
}
function fishMsg(t) { $('fishmsg').textContent = t; }
function fishGauge(label, v, warn) {
  $('fishlab').textContent = label;
  var i = $('fishbar');
  i.style.width = Math.round(clamp(v, 0, 1) * 100) + '%';
  i.style.background = warn ? 'var(--red)' : '';
}
function fishReelBar(v) {
  $('fishrow2').style.visibility = v === null ? 'hidden' : 'visible';
  if (v !== null) $('fishprog').style.width = Math.round(clamp(v, 0, 1) * 100) + '%';
}

/* ---------- touches ---------- */
function fishDown() {
  var f = fishing;
  if (!f) return;
  if (f.st === 'aim') {
    if (G.ev.fishN >= FISH_DAILY) { toast("The fish have gone quiet. Try again tomorrow."); stopFishing(); return; }
    if (!spend(3)) { stopFishing(); return; }
    f.power = f.pow;
    f.kind = pickFish(fishOdds(f.spot.water, f.power));
    f.st = 'fly'; f.t = 0;
    sfx('tick');
    fishMsg(f.power > 0.8 ? 'A long cast, out into the deep water.' : f.power < 0.3 ? 'A short cast. It plops in near the bank.' : 'The line goes out.');
    updateHud();
  } else if (f.st === 'wait') {
    fishEnd('miss', 'Too soon. Whatever was down there is gone now.');
  } else if (f.st === 'bite') {
    var F = FISH[f.kind];
    f.st = 'reel'; f.t = 0; f.ten = 0.25; f.prog = 0.3; f.hold = true;
    f.phase = 'rest'; f.phaseT = fishRestTime(F);
    sfx('hit', { vol: 0.5 });
    fishMsg('Hooked! Hold to reel in. When it runs, let go.');
  } else if (f.st === 'reel') f.hold = true;
}
function fishUp() { if (fishing) fishing.hold = false; }

function fishRestTime(F) { return (0.9 + Math.random() * 1.2) / (0.7 + F.run); }
function fishRunTime(F) { return (0.45 + Math.random() * 0.6) * (0.6 + F.run * 0.6); }

/* ---------- every frame ---------- */
function updateFishing(dt) {
  var f = fishing;
  if (!f) return;
  if (Z !== f.zone || R || G.sleeping) { stopFishing(true); return; }
  if (dlg.open) return;
  f.t += dt;
  var F = FISH[f.kind] || FISH.fish;
  if (f.st === 'aim') {
    f.pow = 0.5 - 0.5 * Math.cos(f.t * Math.PI * 2 / 1.4);
    fishGauge('Cast', f.pow, false); fishReelBar(null);
  } else if (f.st === 'fly') {
    if (f.t >= 0.45) {
      f.st = 'wait'; f.t = 0;
      f.waitFor = (1.6 + Math.random() * 3.6) * (G.weather === 'rain' ? 0.75 : 1);
      f.nibbles = [];
      var nn = Math.floor(Math.random() * 3);
      for (var k = 0; k < nn; k++) f.nibbles.push(0.5 + Math.random() * (f.waitFor - 0.9));
      sfx('water', { vol: 0.35 });
      fishMsg('Wait for it to go all the way under. Nibbles don\'t count.');
    }
  } else if (f.st === 'wait') {
    for (var i = 0; i < f.nibbles.length; i++) if (f.nibbles[i] > 0 && f.t >= f.nibbles[i]) { f.nibbles[i] = -f.t; sfx('tick', { vol: 0.25 }); }
    if (f.t >= f.waitFor) {
      f.st = 'bite'; f.t = 0;
      sfx('water', { vol: 0.8 });
      puff(f.bob[0], f.bob[1], '#d8eef8', 6, 30);
      fishMsg('Now! Tap!');
    }
  } else if (f.st === 'bite') {
    if (f.t > F.react) fishEnd('miss', ['It took the bait and ran.', 'Too slow. The bobber pops back up, empty.'][Math.floor(Math.random() * 2)]);
  } else if (f.st === 'reel') {
    f.phaseT -= dt;
    if (f.phaseT <= 0) {
      if (f.phase === 'rest') { f.phase = 'tell'; f.phaseT = 0.42 - F.run * 0.2; sfx('water', { vol: 0.45 }); }
      else if (f.phase === 'tell') { f.phase = 'run'; f.phaseT = fishRunTime(F); }
      else { f.phase = 'rest'; f.phaseT = fishRestTime(F); }
    }
    var running = f.phase === 'run';
    if (f.hold) {
      var target = running ? 1.35 : 0.42 + F.str * 0.35, rate = 1.4 + F.run * 1.6;
      f.ten += clamp(target - f.ten, -rate * dt, rate * dt);
      f.prog += dt * (running ? -0.05 : 0.3 * (1.1 - F.str * 0.6));
    } else {
      f.ten = Math.max(0, f.ten - 1.5 * dt);
      f.prog -= dt * (running ? 0.12 * (0.6 + F.str) : 0.025);
    }
    if (running && (f.splashT -= dt) <= 0) { f.splashT = 0.25; puff(f.bob[0], f.bob[1], '#d8eef8', 3, 24); }
    fishGauge('Line', f.ten, f.ten > 0.8);
    fishReelBar(f.prog);
    if (f.phase !== 'rest' && f.msgPhase !== f.phase) fishMsg(f.phase === 'tell' ? 'It\'s turning...' : 'It\'s running! Let go!');
    if (f.phase === 'rest' && f.msgPhase !== 'rest') fishMsg('Reel it in. Hold.');
    f.msgPhase = f.phase;
    if (f.ten >= 1) { sfx('break', { vol: 0.5 }); fishEnd('miss', 'Snap. The line went, and the fish went with it.'); }
    else if (f.prog <= 0) fishEnd('miss', 'It slipped the hook.');
    else if (f.prog >= 1) fishLanded();
  } else if (f.st === 'end') {
    if (f.t > 1.3) { f.st = 'aim'; f.t = 0; fishMsg('Tap to cast again, or stop when you\'re done.'); }
  }
}
function fishEnd(how, text) {
  var f = fishing;
  f.st = 'end'; f.t = 0; f.hold = false;
  fishReelBar(null);
  fishMsg(text);
}

/* ---------- landing one ---------- */
function fishLanded() {
  var f = fishing, F = FISH[f.kind], it = ITEMS[F.item];
  var log = G.ev.fishLog, first = f.kind !== 'junk' && !(log[f.kind] && log[f.kind].n);
  G.ev.fishN++;
  sfx('harvest');
  puff(f.bob[0], f.bob[1] - 4, '#bfe4ff', 10, 46);
  if (f.kind === 'junk') {
    give('scrap', 1);
    fishEnd('caught', ['A rusted can. Scrap is scrap.', 'A bicycle bell, of all things. Scrap.', 'A tangle of wire and a hubcap. Into the scrap pile.'][Math.floor(Math.random() * 3)]);
    updateToolbar();
    return;
  }
  var sz = F.size[0] + Math.round(Math.pow(Math.random(), 1.6 - (f.power || 0) * 0.6) * (F.size[1] - F.size[0]));
  var rec = log[f.kind] || (log[f.kind] = { n: 0, best: 0 });
  var best = sz > rec.best && rec.n > 0;
  rec.n++; rec.best = Math.max(rec.best, sz);
  stat('fish');
  if (f.kind === 'mossback') { mossbackScene(sz); return; }
  give(F.item, 1);
  updateToolbar();
  floatText(G.px, G.py - 44, it.n, '#d8eef8');
  fishEnd('caught', it.n + ', ' + sz + ' inches.' + (first ? ' New to your log!' : best ? ' Your biggest yet!' : ''));
}
function mossbackScene(sz) {
  fishEnd('caught', 'Something enormous comes up out of the deep pool.');
  runDialog('', [
    N("It takes everything you have to drag it into the shallows. A carp as long as your arm, green with moss down its back, one eye cloudy with age."),
    N("It doesn't thrash. It just looks at you, gills going slow, like it has been waiting a very long time to see who would finally manage this."),
    C([
      { t: 'Let it go.', fn: function () { G.flags.mossback = 'free'; }, then: [N("You ease it back into the deep water. It hangs there a moment, then slides down out of sight."), Y("Go on. Tell the others it's safe to come back.")] },
      { t: 'Keep it.', fn: function () { G.flags.mossback = 'kept'; give('mossback', 1); }, then: [N("You haul it up onto the rock. Nobody is ever going to believe this without seeing it."), Y("Theo needs to see this.")] }
    ])
  ], function () { updateToolbar(); saveGame(); });
}

/* ---------- drawing ---------- */
function drawFishing(t) {
  var f = fishing;
  if (!f) return;
  var fc = facing(G.dir), wt = f.wt;
  var hand = [G.px + fc[0] * 7, G.py - 16 + fc[1] * 3];
  var bend = f.st === 'reel' ? f.ten * 6 : 0;
  var tip = [hand[0] + wt.ox * 16, hand[1] - 13 + wt.oy * 6 + bend];
  /* where the bobber sits: further out on a strong cast, drawn toward you as you reel */
  var reach = 0.55 + (f.power || 0.5) * 1.1;
  var far = [(wt.x + 0.5 + wt.ox * reach) * TS, (wt.y + 0.5 + wt.oy * reach) * TS];
  var bx = far[0], by = far[1], under = false;
  if (f.st === 'aim') { bx = tip[0]; by = tip[1] + 8; }
  else if (f.st === 'fly') { var k = Math.min(1, f.t / 0.45); bx = lerp(tip[0], far[0], k); by = lerp(tip[1], far[1], k) - Math.sin(k * Math.PI) * 26; }
  else if (f.st === 'wait') {
    by += Math.sin(t * 4) * 1.2;
    for (var i = 0; i < f.nibbles.length; i++) if (f.nibbles[i] < 0 && f.t + f.nibbles[i] < 0.18) by += 2;
  } else if (f.st === 'bite') under = true;
  else if (f.st === 'reel') {
    var near = [(wt.x + 0.5) * TS - wt.ox * 6, (wt.y + 0.5) * TS - wt.oy * 6];
    bx = lerp(far[0], near[0], clamp(f.prog, 0, 1)); by = lerp(far[1], near[1], clamp(f.prog, 0, 1));
    if (f.phase !== 'rest') { bx += Math.sin(t * 40) * (f.phase === 'run' ? 3 : 1.5); by += Math.cos(t * 33) * 1.5; }
    under = true;
  } else if (f.st === 'end') { bx = lerp(far[0], tip[0], Math.min(1, f.t * 2)); by = lerp(far[1], tip[1] + 8, Math.min(1, f.t * 2)); }
  f.bob = [bx, by];
  /* rod */
  ctx.strokeStyle = '#5d4029'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(hand[0], hand[1]); ctx.quadraticCurveTo((hand[0] + tip[0]) / 2, (hand[1] + tip[1]) / 2 + bend * 0.5, tip[0], tip[1]); ctx.stroke();
  /* line, slack when there's no pull on it */
  var sag = f.st === 'reel' ? (1 - clamp(f.ten, 0, 1)) * 10 : f.st === 'aim' ? 0 : 8;
  ctx.strokeStyle = f.st === 'reel' && f.ten > 0.8 ? 'rgba(255,200,190,.85)' : 'rgba(230,230,220,.65)'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(tip[0], tip[1]); ctx.quadraticCurveTo((tip[0] + bx) / 2, Math.max(tip[1], by) + sag, bx, by - 2); ctx.stroke();
  if (f.st === 'aim' || f.st === 'fly' || f.st === 'end') { drawFloat(bx, by); return; }
  /* rings on the water */
  var ring = (t * 1.2) % 1;
  ctx.strokeStyle = 'rgba(220,240,250,' + (0.5 * (1 - ring)) + ')'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(bx, by + 1, 3 + ring * (under ? 12 : 7), 1.5 + ring * (under ? 5 : 3), 0, 0, Math.PI * 2); ctx.stroke();
  if (!under) drawFloat(bx, by);
  else if (f.st === 'bite') { ctx.fillStyle = '#f2ece0'; ctx.fillRect(bx - 2, by - 1, 4, 1); drawEmote(G.px, G.py - 58, 'surprised', t); }
}
function drawFloat(x, y) {
  ctx.fillStyle = '#e8473a'; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 3, 4, 3);
  ctx.fillStyle = '#f2ece0'; ctx.fillRect(Math.round(x) - 2, Math.round(y), 4, 2);
}

/* ---------- Theo notices ---------- */
var THEO_FISH = {
  minnow: "Minnows in the shallows again. Herons can't live on hope, so that's good news for somebody.",
  fish: "You're catching trout now. When I first came down here, there wasn't one in the whole creek.",
  perch: "Perch out of your pond? That pond was black when you got here. I walked past it every week and didn't look.",
  catfish: "You've been out after dark, pulling catfish. They're bottom feeders, so if they're thriving, the mud's getting clean.",
  eel: "An eel! They come up the creek in the rain. I used to think they'd gone for good.",
  mossback: "[surprised]Old Mossback. You actually landed him.| I've been trying for three years."
};
var THEO_MOSS = {
  free: "You let Mossback go. [happy]Good. Some things ought to stay in the creek, just so we know they're there.",
  kept: "[think]You kept Mossback.| Well, I suppose somebody was always going to. Cook him properly, at least."
};
function theoFishLine() {
  var n = G.npc.theo, log = G.ev.fishLog;
  if (G.flags.mossback && !n.seen.f_moss) { n.seen.f_moss = 1; n.seen.f_mossback = 1; return THEO_FISH.mossback + ' ' + THEO_MOSS[G.flags.mossback]; }
  for (var i = 0; i < FISH_ORDER.length; i++) {
    var k = FISH_ORDER[i];
    if (log[k] && log[k].n && !n.seen['f_' + k]) { n.seen['f_' + k] = 1; return THEO_FISH[k]; }
  }
  return null;
}

/* ---------- the catch log, in the journal ---------- */
function fishLogInto(b) {
  var log = G.ev.fishLog, any = false;
  b.appendChild(el('h3', 'sec', 'Catch log'));
  FISH_ORDER.forEach(function (k) {
    var r = log[k], it = ITEMS[FISH[k].item];
    if (!r || !r.n) { b.appendChild(row(null, '???', FISH_WHERE[k])); return; }
    any = true;
    b.appendChild(row(iconEl(FISH[k].item, 40), it.n, 'Caught ' + r.n + '. Biggest ' + r.best + ' inches. ' + FISH_WHERE[k]));
  });
  if (!any) b.appendChild(el('p', 'muted', 'Fish from the creek dock to start your log.'));
}
