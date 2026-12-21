/* ui: hud, toasts, coach, dialog, sheets, cards, title */
var placing = null;
var dlg = { open: false, nodes: [], who: '', done: null, full: '', shown: 0, typing: false, pending: null, waiting: [] };
var sheetFn = null, cardOpen = false, fading = false, hudT = 0;
var toastSeen = {};

function toast(msg) {
  var box = $('toasts');
  if (box.lastChild && box.lastChild.textContent === msg) return;
  while (box.children.length >= 3) box.removeChild(box.firstChild);
  var t = el('div', 'toast plate', msg);
  box.appendChild(t);
  setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 1800 + msg.length * 35);
}
function toastOnce(key, msg) {
  var now = Date.now();
  if (toastSeen[key] && now - toastSeen[key] < 9000) return;
  toastSeen[key] = now;
  toast(msg);
}

/* ---------- hud ---------- */
var hudLast = '';
function updateHud() {
  if (!G || G.demo) return;
  var key = [G.day, Math.floor(G.min / 10), G.weather, G.green, G.energy, G.hp, R ? 1 : 0, maxEnergy(), Z].join('|');
  if (key === hudLast) return;
  hudLast = key;
  $('day').textContent = 'Day ' + G.day;
  $('time').textContent = fmtTime(G.min);
  $('where').textContent = R ? ruinName(R.id) : ZONE.indoor ? ZONE.n : zoneLabel(Z);
  uiIcon(G.weather, $('wx'));
  $('pct').textContent = G.green + '%';
  $('pctbar').style.width = clamp(G.green, 0, 100) + '%';
  $('enbar').style.width = clamp(G.energy / maxEnergy() * 100, 0, 100) + '%';
  $('hpbar').classList.toggle('hidden', !R);
  $('hpfill').style.width = clamp(G.hp, 0, 100) + '%';
}
function updateToolbar() {
  if (!G) return;
  var tools = document.querySelectorAll('#tools button[data-tool]');
  for (var i = 0; i < tools.length; i++) tools[i].classList.toggle('on', tools[i].getAttribute('data-tool') === G.tool);
  $('canN').textContent = G.can;
  $('seedN').textContent = count(G.sel);
  var short = { s_mustard: 'Mustard', s_scrub: 'Scrub', s_potato: 'Potato', s_bean: 'Beans', s_moon: 'Moon' };
  $('seedname').textContent = short[G.sel];
  var g = $('seedic').getContext('2d');
  g.clearRect(0, 0, 16, 16);
  g.drawImage(itemIcon(G.sel), 0, 0, 16, 16);
}
function setTool(t) {
  if (placing) stopPlacing();
  if (t === 'seed' && G.tool === 'seed') { openSeeds(); return; }
  G.tool = t;
  sfx('tick');
  updateToolbar();
  var hints = { hand: 'Tap to walk, harvest, clear and talk. Drag to look around.', hoe: 'Drag across dirt to turn it. Two fingers to look around.', water: 'Drag across seedlings to water them.', seed: 'Drag across dirt to plant. Tap Seeds again to switch.' };
  showHint(hints[t]);
}
var hintTimer = 0;
function showHint(text) {
  var h = $('hint');
  h.textContent = text;
  h.classList.remove('hidden');
  clearTimeout(hintTimer);
  hintTimer = setTimeout(function () { h.classList.add('hidden'); }, 3200);
}
function updateGoal() {
  if (!G || G.demo) return;
  var moved = false;
  while (G.goal < GOALS.length - 1 && GOALS[G.goal].done()) {
    var was = G.goal;
    G.goal++; moved = true;
    if (was === 0) coachOn('cleared');
    if (was === 2) coachOn('watered');
  }
  if (moved) { sfx('goal'); toast('Goal complete!'); }
  if (GOALS[G.goal].t.indexOf('east lane') >= 0) coachOn('roads');
  var gl = GOALS[G.goal], text = gl.t + (gl.p ? ' (' + gl.p() + ')' : '');
  if ($('goaltext').textContent !== text) $('goaltext').textContent = text;
}

/* ---------- coach ---------- */
var COACH = {
  start: 'Tap the ground to walk. Tap a pile of junk to clear it. Drag to look around.',
  cleared: 'Nice. Pick Seeds below, then drag your finger across bare dirt to plant.',
  planted: 'Pick Water and drag across your seedlings. Refill at the rain barrel by the shack.',
  watered: 'Now patch the radio at the workbench, then go inside the shack and sleep in your bed. Plants grow overnight.',
  roads: 'Walk to the edge of the map where a yellow sign points, and you travel there: the lane east goes to Harlow Street. The Map button on the right shows every road.',
  people: 'Tap a neighbor to talk. You can give one gift a day. A ! means they have something for you.',
  ruin: 'Tap a creature to fight it, or a crate to search it. When something winds up to hit you, tap Dodge. The ladder you came down takes you back outside.',
  salvage: 'Ruined buildings with a glint over them are worth searching. Each one fills back up after a few days.',
  fish: 'Tap to cast. Wait until the bobber goes all the way under, then tap fast. Hold to reel, and let go whenever the fish runs.',
  ripe: 'Something is ripe. Tap it to harvest.'
};
var coachQueue = [], coachTimer = 0;
function coachOn(id) {
  if (!G || G.demo || !COACH[id] || G.seen[id]) return;
  G.seen[id] = 1;
  coachQueue.push(COACH[id]);
  if ($('coach').classList.contains('hidden')) nextCoach();
}
function nextCoach() {
  var c = $('coach'), text = coachQueue.shift();
  clearTimeout(coachTimer);
  if (!text) { c.classList.add('hidden'); return; }
  c.textContent = text;
  c.appendChild(el('span', 'x', 'Tap to dismiss'));
  c.classList.remove('hidden');
  coachTimer = setTimeout(function () { if (!c.classList.contains('covered')) nextCoach(); else coachTimer = setTimeout(nextCoach, 9000); }, 13000);
}

/* ---------- dialog ---------- */
function dialogOpen() { return dlg.open; }
function runDialog(who, script, done) {
  if (dlg.open) { dlg.waiting.push([who, script, done]); return; }
  cancelTasks();
  dlg.open = true; dlg.who = who; dlg.nodes = script.slice(); dlg.done = done || null; dlg.pending = null;
  $('tools').classList.add('hidden');
  $('hint').classList.add('hidden');
  $('coach').classList.add('covered');
  var d = $('dialog');
  d.classList.remove('hidden', 'open'); void d.offsetWidth; d.classList.add('open');
  face.look = null; face.mood = '';
  sceneStart(who);
  nextNode();
}
function nextNode() {
  $('choices').textContent = '';
  var node = dlg.nodes.shift();
  if (!node) { closeDialog(); return; }
  if (node.choices) { showChoices(node); return; }
  if (node.give) {
    var got = node.give.map(function (g) { give(g[0], g[1]); return g[1] + ' ' + ITEMS[g[0]].n.toLowerCase(); });
    toast('You got ' + got.join(', ') + '.'); updateToolbar(); nextNode(); return;
  }
  if (node.hat) { G.look.hat = true; toast("You're wearing Walt's hat."); nextNode(); return; }
  if (node.pear) { plantPear(); nextNode(); return; }
  showLine(node);
}
function showLine(node) {
  var who = node.who !== undefined ? node.who : dlg.who, d = $('dialog');
  var name = '', look = null;
  if (who === 'you') { name = G.name; look = G.look; }
  else if (who) { var pp = PEOPLE[who] || VIS[who]; name = pp.n; look = pp.look; }
  d.classList.toggle('you', who === 'you');
  d.classList.toggle('narr', !who);
  d.style.setProperty('--acc', who === 'you' ? '#a9ae9f' : who ? (PBG[who] ? tint(PBG[who], 0.25) : '#a9ae9f') : 'transparent');
  $('portrait').style.display = look ? '' : 'none';
  $('dwho').textContent = name;
  $('dhearts').textContent = who && PEOPLE[who] ? '♥ ' + hearts(who) : '';
  $('dname').style.display = name ? '' : 'none';
  dlg.line = parseLine(fill(node.t));
  dlg.full = dlg.line.ch.join('');
  dlg.shown = 0; dlg.wait = 0.08; dlg.typing = true; dlg.speaker = who;
  if (look) setFace(look, who, MOODS[node.e] ? node.e : 'neutral'); else face.look = null;
  var tx = $('dtext');
  tx.textContent = '';
  tx.classList.remove('fresh'); void tx.offsetWidth; tx.classList.add('fresh');
  $('dmore').textContent = 'tap to continue';
  $('dmore').style.visibility = 'hidden';
  dlg.pending = dlg.nodes.length && dlg.nodes[0].choices ? dlg.nodes.shift() : null;
}
function showChoices(node) {
  var box = $('choices');
  box.textContent = '';
  $('dmore').style.visibility = 'hidden';
  node.choices.forEach(function (c, i) {
    var b = btn(fill(c.t), '', function () {
      sfx('tick');
      var then = typeof c.then === 'function' ? c.then() : c.then;
      if (node.bare && !then) { var after = c.fn; closeDialog(); if (after) after(); return; }
      if (c.pts && PEOPLE[dlg.who]) addPts(dlg.who, c.pts);
      if (c.flag) G.flags[c.flag[0]] = c.flag[1];
      if (c.partner) { G.npc[dlg.who].partner = true; toast(PEOPLE[dlg.who].n + ' is your partner now.'); sfx('heart'); }
      if (c.later) G.npc[dlg.who].seen.promise = G.day;
      if (c.fn) c.fn();
      if (then) dlg.nodes = then.concat(dlg.nodes);
      nextNode();
    });
    b.style.animationDelay = (i * 0.06) + 's';
    box.appendChild(b);
  });
}
function finishTyping() {
  dlg.typing = false;
  renderTyped($('dtext'), dlg.line, dlg.line.ch.length);
  if (dlg.line.lastMood && face.look) setFace(face.look, face.who, dlg.line.lastMood);
  face.mouth = 0;
  if (dlg.pending) { var p = dlg.pending; dlg.pending = null; showChoices(p); }
  else $('dmore').style.visibility = 'visible';
}
var TYPE_CPS = 60;
function updateDialog(dt) {
  if (!dlg.open) return;
  drawFace(dt, dlg.typing && dlg.wait <= 0);
  if (!dlg.typing) return;
  var P = dlg.line;
  if (dlg.wait > 0) { dlg.wait -= dt; face.mouth = 0; return; }
  dlg.wait = 0;
  var before = Math.floor(dlg.shown), budget = dt * TYPE_CPS;
  /* type up to the next beat, mood change or pause, then hold */
  while (budget > 0 && dlg.shown < P.ch.length) {
    var k = Math.floor(dlg.shown), evs = P.ev[k];
    if (evs && !evs.done) {
      evs.done = true;
      for (var e = 0; e < evs.length; e++) {
        if (evs[e].mood && face.look) setFace(face.look, face.who, evs[e].mood);
        if (evs[e].pause) dlg.wait += evs[e].pause;
      }
      if (dlg.wait > 0) break;
    }
    var step = Math.min(budget, 1 - (dlg.shown - k));
    dlg.shown += step; budget -= step;
    if (Math.floor(dlg.shown) > k) { var pz = punctPause(P, k); if (pz) { dlg.wait += pz; break; } }
  }
  var n = Math.floor(dlg.shown);
  if (n >= P.ch.length && dlg.wait <= 0) { finishTyping(); return; }
  if (n !== before) {
    renderTyped($('dtext'), P, n);
    var ch = P.ch[n - 1] || ' ';
    face.mouth = /[a-z0-9]/i.test(ch) ? (/[aeiouAEIOU]/.test(ch) ? 2 : (n % 3 ? 1 : 0)) : 0;
    if (/[a-z]/i.test(ch) && n % 3 === 0) sfx('blip', { vol: 0.3, rate: VOICE[dlg.speaker] || 1 });
  }
}
function advanceDialog() {
  if (!dlg.open) return;
  if (dlg.typing) { finishTyping(); return; }
  if ($('choices').children.length) return;
  nextNode();
}
function closeDialog(force) {
  if (!dlg.open) return;
  dlg.open = false; dlg.nodes = []; dlg.pending = null; dlg.typing = false;
  $('dialog').classList.add('hidden');
  $('dialog').classList.remove('open');
  $('choices').textContent = '';
  $('coach').classList.remove('covered');
  if (G && !G.demo) $('tools').classList.remove('hidden');
  face.look = null;
  var done = dlg.done; dlg.done = null;
  if (force) { dlg.waiting = []; sceneEnd(); return; }
  if (done) done();
  if (!dlg.open && dlg.waiting.length) { var w = dlg.waiting.shift(); runDialog(w[0], w[1], w[2]); }
  if (!dlg.open) sceneEnd();
}
function plantPear() {
  var spots = [[23, 23], [24, 23], [22, 24], [24, 24], [23, 25], [21, 22], [25, 25]], here = Z === 'home';
  withZone('home', function () {
    for (var i = 0; i < spots.length; i++) {
      var ix = idx(spots[i][0], spots[i][1]);
      if (farmable[ix] && !G.decor[ix] && !G.plots[ix] && !G.objs[ix]) {
        G.objs[ix] = [OBJ.TREE, OBJ_INFO[OBJ.TREE].hp, 1];
        G.pear = ix; G.flags.pearDay = G.day; G.tox[ix] = Math.min(G.tox[ix], 20);
        if (here) markTileDirty(ix);
        toast(here ? 'The pear is in the ground.' : 'Nettie plants the pear in your yard, by the shack.');
        return;
      }
    }
  });
}

/* ---------- sheets ---------- */
function openSheet(title, fn) {
  if (dlg.open) return;
  cancelTasks();
  if (placing) stopPlacing();
  sheetFn = fn;
  $('sheettitle').textContent = title;
  $('sheet').classList.remove('hidden');
  $('tip').classList.add('hidden');
  renderSheet();
  $('sheetbody').scrollTop = 0;
}
function renderSheet() { if (!sheetFn) return; var b = $('sheetbody'), top = b.scrollTop; b.textContent = ''; sheetFn(b); b.scrollTop = top; }
function closeSheet() { sheetFn = null; $('sheet').classList.add('hidden'); }
function row(icon, title, sub, button) {
  var r = el('div', 'row');
  if (icon) r.appendChild(icon);
  var g = el('div', 'grow');
  g.appendChild(el('b', null, title));
  if (sub) g.appendChild(el('small', null, sub));
  r.appendChild(g);
  if (button) r.appendChild(button);
  return r;
}
function tabs(body, names, cur, onPick) {
  var t = el('div', 'tabs');
  names.forEach(function (n, i) { t.appendChild(btn(n, i === cur ? 'on' : '', function () { onPick(i); renderSheet(); })); });
  body.appendChild(t);
}

var bagSel = null;
function openBag() {
  bagSel = null;
  openSheet('Bag', function (b) {
    var ids = Object.keys(ITEMS).filter(function (k) { return count(k) > 0; });
    if (!ids.length) { b.appendChild(el('p', 'muted', 'Nothing but lint.')); return; }
    var grid = el('div', 'grid');
    ids.forEach(function (id) {
      var s = btn('', 'slot' + (bagSel === id ? ' on' : ''), function () { bagSel = id; renderSheet(); });
      s.setAttribute('aria-label', ITEMS[id].n);
      s.appendChild(iconEl(id, 40));
      s.appendChild(el('span', null, String(count(id))));
      grid.appendChild(s);
    });
    b.appendChild(grid);
    if (!bagSel || !count(bagSel)) { b.appendChild(el('p', 'muted', 'Tap something to look at it.')); return; }
    var it = ITEMS[bagSel], act = null;
    if (it.food) act = btn('Eat +' + it.food, 'go', function () { eat(bagSel); updateHud(); renderSheet(); });
    else if (bagSel === 'compost') act = btn('Spread here', 'go', function () { spreadCompost(); closeSheet(); });
    else if (it.seed) act = btn('Plant these', 'go', function () { G.sel = bagSel; G.tool = 'seed'; updateToolbar(); closeSheet(); });
    b.appendChild(row(iconEl(bagSel, 44), it.n, it.d, act));
    if (bagSel === 'greens' && count('greens') >= 3) b.appendChild(row(iconEl('compost', 36), 'Make compost', 'Three greens into one lump.', btn('Make', '', function () { take('greens', 3); give('compost', 1); sfx('plant'); renderSheet(); })));
    if (bagSel === 'moonpetal' && count('moonpetal') >= 3) b.appendChild(row(iconEl('bouquet', 36), 'Tie a bouquet', 'Three moonpetals. Says what words do not.', btn('Tie', '', function () { take('moonpetal', 3); give('bouquet', 1); sfx('gift'); renderSheet(); })));
  });
}
function spreadCompost() {
  if (!count('compost') || R) { toast('Not in here.'); return; }
  var pt = playerTile(), n = 0;
  for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
    var x = pt[0] + dx, y = pt[1] + dy;
    if (!inMap(x, y) || !farmable[idx(x, y)]) continue;
    var i = idx(x, y);
    if (G.tox[i] > 5) { G.tox[i] = Math.max(0, G.tox[i] - 25); markTileDirty(i); n++; }
  }
  if (!n) { toast('The soil here is already good.'); return; }
  take('compost', 1);
  updateGreen();
  sfx('plant');
  puff(G.px, G.py - 6, '#8a6a3a', 20, 80);
  toast('Compost spread. The ground breathes.');
}

function openSeeds() {
  openSheet('Seeds', function (b) {
    SEED_ORDER.forEach(function (id) {
      var it = ITEMS[id], have = count(id);
      var pick_ = btn(G.sel === id ? 'Selected' : 'Use', G.sel === id ? 'go' : '', function () { G.sel = id; G.tool = 'seed'; updateToolbar(); closeSheet(); });
      if (!have) pick_.disabled = true;
      b.appendChild(row(iconEl(id, 40), it.n + ' x' + have, it.d, pick_));
    });
    b.appendChild(el('p', 'muted', 'Harvesting gives seeds back. Ash mustard and scrubflower clean the ground fastest.'));
  });
}
function openGift(id) {
  openSheet('Give to ' + PEOPLE[id].n, function (b) {
    var ids = giftable();
    if (!ids.length) b.appendChild(el('p', 'muted', 'Nothing to give right now.'));
    ids.forEach(function (it) {
      b.appendChild(row(iconEl(it, 40), ITEMS[it].n + ' x' + count(it), ITEMS[it].d, btn('Give', 'go', function () { closeSheet(); giftTo(id, it); })));
    });
  });
}
var benchTab = 0;
function openWorkbench(which) {
  benchTab = which === 'decor' ? 1 : 0;
  openSheet('Workbench', function (b) {
    tabs(b, ['Projects', 'Craft'], benchTab, function (i) { benchTab = i; });
    b.appendChild(el('p', 'muted', 'You have ' + count('scrap') + ' scrap, ' + count('wood') + ' deadwood, ' + count('part') + ' machine parts.'));
    if (benchTab === 0) {
      PROJECTS.slice().sort(function (a, c) { return (G.built[a.id] ? 1 : 0) - (G.built[c.id] ? 1 : 0); }).forEach(function (p) {
        var done = G.built[p.id], why = projectBlocked(p);
        var bt = null;
        if (!done) { bt = btn('Build', 'go', function () { build(p.id); }); if (why || !canPay(p.cost)) bt.disabled = true; }
        var r = row(null, p.n + (done ? '  (built)' : ''), p.d, bt);
        if (!done) r.querySelector('.grow').appendChild(el('small', 'cost' + (canPay(p.cost) ? '' : ' no'), why || 'Needs ' + costText(p.cost)));
        b.appendChild(r);
      });
    } else {
      Object.keys(DECOR).forEach(function (k) {
        var d = DECOR[k], locked = d.needs && !G.built[d.needs];
        var bt = btn('Place', 'go', function () { startPlacing(k); });
        if (locked || !canPay(d.cost)) bt.disabled = true;
        var cv = mkCanvas(34, 58), g = cv.getContext('2d'), sp = decorSprites[k];
        g.drawImage(sp, Math.round((34 - sp.width) / 2), 58 - sp.height);
        cv.className = 'px'; cv.style.width = '34px'; cv.style.height = '58px';
        var r = row(cv, d.n, d.d, bt);
        r.querySelector('.grow').appendChild(el('small', 'cost' + (!locked && canPay(d.cost) ? '' : ' no'), locked ? "Needs Cal's workshop." : 'Needs ' + costText(d.cost)));
        b.appendChild(r);
      });
    }
  });
}
function startPlacing(k) {
  closeSheet();
  placing = k;
  $('tools').classList.add('hidden');
  $('placebar').classList.remove('hidden');
  $('app').classList.add('placing');
  updatePlaceText();
}
function updatePlaceText() {
  var d = DECOR[placing];
  var left = Math.min.apply(null, Object.keys(d.cost).map(function (k) { return Math.floor(count(k) / d.cost[k]); }));
  $('placetext').textContent = d.n + ' (' + left + ' more). Tap the ground to place it, or tap one to take it back.';
}
function stopPlacing() {
  placing = null;
  $('placebar').classList.add('hidden');
  $('app').classList.remove('placing');
  $('tools').classList.remove('hidden');
}
function placeTap(tx, ty) {
  if (!inMap(tx, ty)) return;
  var i = idx(tx, ty), cur = G.decor[i];
  if (cur) {
    var cost = DECOR[cur].cost;
    Object.keys(cost).forEach(function (k) { give(k, cost[k]); });
    delete G.decor[i];
    sfx('break');
    updatePlaceText(); updateToolbar();
    return;
  }
  var pt = playerTile();
  var busy = (pt[0] === tx && pt[1] === ty) || PIDS.some(function (id) { var n = G.npc[id]; if (!n.here) return false; var a = actorTile(n); return a[0] === tx && a[1] === ty; });
  if (!farmable[i] || G.objs[i] || G.plots[i] || busy) { sfx('error'); toastOnce('place', "That spot isn't free."); return; }
  var d = DECOR[placing];
  if (!canPay(d.cost)) { sfx('error'); toast('Out of materials.'); return; }
  pay(d.cost);
  G.decor[i] = placing;
  sfx('place');
  puff((tx + 0.5) * TS, (ty + 0.8) * TS, '#c9a35a', 8, 50);
  stat('placed');
  updatePlaceText(); updateToolbar();
}

var journalTab = 0;
function openJournal(tab) {
  journalTab = tab || 0;
  openSheet('Journal', function (b) {
    tabs(b, ['Goals', 'Neighbors', 'Valley', 'Fish'], journalTab, function (i) { journalTab = i; });
    if (journalTab === 3) { fishLogInto(b); return; }
    if (journalTab === 0) {
      var cur = GOALS[G.goal];
      b.appendChild(row(null, cur.t + (cur.p ? ' (' + cur.p() + ')' : ''), 'Now'));
      for (var i = G.goal - 1; i >= 0; i--) b.appendChild(row(null, GOALS[i].t, 'Done'));
    } else if (journalTab === 1) {
      var any = false;
      PIDS.forEach(function (id) {
        var n = G.npc[id];
        if (!n.here) return;
        any = true;
        var p = PEOPLE[id], h = hearts(id), pv = mkCanvas(64, 64);
        pv.getContext('2d').drawImage(portrait(p.look, id, n.court ? 'happy' : 'neutral'), 0, 0);
        pv.className = 'px'; pv.style.width = pv.style.height = '64px';
        var likes = h >= 2 ? 'Loves ' + p.loved.map(function (k) { return ITEMS[k].n.toLowerCase(); }).join(', ') + '.' : 'You do not know what they love yet.';
        var status = n.partner ? 'Your partner. ' : n.court ? 'Courting. ' : '';
        var r = row(pv, p.full + '  ♥ ' + h, p.role + '. ' + status + p.bio);
        r.querySelector('.grow').appendChild(el('small', 'cost', likes));
        b.appendChild(r);
      });
      if (!any) b.appendChild(el('p', 'muted', 'It is just you so far. Get the radio working and see who hears it.'));
      else b.appendChild(el('p', 'muted', 'Talk every day, give gifts they love, and share meals. Three moonpetals make a bouquet for someone special.'));
    } else {
      var s = G.stats;
      [['Day', G.day], ['Valley green', G.green + '%'], ['Plants put in the ground', s.planted || 0], ['Harvests', s.harvested || 0], ['Debris cleared', s.cleared || 0], ['Ruin trips', s.ruins || 0], ['Creatures driven off', s.foes || 0], ['Evening meals shared', s.meals || 0]].forEach(function (q) {
        b.appendChild(row(null, String(q[1]), q[0]));
      });
    }
  });
}
function openFire() {
  openSheet('Cookfire', function (b) {
    b.appendChild(el('h3', 'sec', 'Cook'));
    RECIPES.forEach(function (r) {
      var it = ITEMS[r.id], bt = btn('Cook', 'go', function () { cook(r.id); renderSheet(); });
      if (!canPay(r.cost)) bt.disabled = true;
      var rw = row(iconEl(r.id, 40), it.n + ' x' + count(r.id), 'Restores ' + it.food + ' energy.', bt);
      rw.querySelector('.grow').appendChild(el('small', 'cost' + (canPay(r.cost) ? '' : ' no'), 'Needs ' + costText(r.cost)));
      b.appendChild(rw);
    });
    b.appendChild(el('h3', 'sec', 'Share the evening meal'));
    var why = mealReady();
    if (why) { b.appendChild(el('p', 'muted', why)); return; }
    var foods = Object.keys(G.inv).filter(function (k) { return ITEMS[k].food && count(k) > 0; });
    if (!foods.length) b.appendChild(el('p', 'muted', 'You need something to eat first.'));
    foods.forEach(function (k) { b.appendChild(row(iconEl(k, 40), ITEMS[k].n + ' x' + count(k), 'Sit down together.', btn('Share', 'go', function () { closeSheet(); shareMeal(k); }))); });
  });
}
function openMenu() {
  openSheet('Menu', function (b) {
    [['music', 'Music'], ['sfx', 'Effects']].forEach(function (v) {
      var l = el('label', null, v[1]);
      var r = el('input');
      r.type = 'range'; r.min = 0; r.max = 1; r.step = 0.05; r.value = audioVol[v[0]];
      r.setAttribute('aria-label', v[1] + ' volume');
      r.addEventListener('input', function () { setVol(v[0], +r.value); });
      b.appendChild(l); b.appendChild(r);
    });
    var now = nowPlaying();
    if (now) b.appendChild(row(null, now, 'Now playing', btn('Next', '', function () { nextTrack(); setTimeout(renderSheet, 100); })));
    b.appendChild(el('h3', 'sec', 'How to play'));
    ['Heal the ground with ash mustard and scrubflower. Watered plants clean the soil overnight.',
      'Clear debris for scrap and wood. Build projects at the workbench.',
      'Walk off the edge of the map where a yellow sign points to travel: Harlow Street to the east, the Old District north, the creek west, the trading post south. The Map shows every road and can walk you to a place.',
      'The map was left by someone called W. His notes point to things hidden around the valley.',
      'Search the ruins in the Old District for parts and lost things. They go five floors down, and something guards the bottom. Dodge when a creature winds up to hit.',
      'Ruined shops and buildings with a glint over them are worth picking through. They fill back up every few days.',
      'Befriend or court your neighbors. Their houses are on Harlow Street. Check the notice board for requests.',
      'Tap the creek dock to fish: tap to cast, wait for the bobber to go all the way under, tap, then hold to reel and let go when the fish runs. Different fish bite in different water, weather and hours.',
      'Hollis trades at the post every fourth morning.',
      'Pinch to zoom. Press and hold anything to learn what it is.'].forEach(function (t) { b.appendChild(el('p', 'muted', t)); });
    b.appendChild(el('h3', 'sec', 'Your valley'));
    b.appendChild(row(null, 'Save', saveNote(), btn('Save now', '', function () { saveGame(true); renderSheet(); })));
    b.appendChild(row(null, 'Title screen', 'Your progress is saved first.', btn('Leave', '', function () { saveGame(true); closeSheet(); showTitle(); })));
  });
}

/* ---------- cards, fade, tooltips ---------- */
function showCard(o) {
  var c = $('card');
  c.textContent = '';
  cardOpen = true;
  cancelTasks();
  if (o.icon) { var ic = iconEl(o.icon, 72); ic.style.display = 'block'; ic.style.margin = '0 auto 8px'; c.appendChild(ic); }
  c.appendChild(el('h2', null, o.title));
  if (o.text) c.appendChild(el('div', null, o.text));
  if (o.list) { var ul = el('ul'); o.list.forEach(function (t) { ul.appendChild(el('li', null, t)); }); c.appendChild(ul); }
  if (o.radio) c.appendChild(el('div', 'radio', o.radio));
  var bs = el('div', 'btns');
  bs.style.marginTop = '14px';
  o.buttons.forEach(function (q) {
    bs.appendChild(btn(q[0], q[2] || '', function () { c.classList.add('hidden'); cardOpen = false; sfx('tick'); if (q[1]) q[1](); }));
  });
  c.appendChild(bs);
  c.classList.remove('hidden');
}
function fadeDo(fn) {
  fading = true;
  $('fade').classList.add('on');
  setTimeout(function () { fn(); $('fade').classList.remove('on'); fading = false; }, 480);
}
function tipAt(cx, cy, text) {
  var t = $('tip');
  t.textContent = text;
  t.classList.remove('hidden');
  var w = t.offsetWidth, h = t.offsetHeight;
  t.style.left = clamp(cx - w / 2, 8, VW - w - 8) + 'px';
  t.style.top = clamp(cy - h - 34, 8, VH - h - 8) + 'px';
}
function hideTip() { $('tip').classList.add('hidden'); }
function describe(wx, wy) {
  if (R) {
    var e = R.enemies.filter(function (q) { return Math.abs(q.x - wx) < 18 && Math.abs(q.y - 12 - wy) < 20; })[0];
    return e ? FOE_INFO[e.type] : '';
  }
  var tx = Math.floor(wx / TS), ty = Math.floor(wy / TS), k;
  if (!inMap(tx, ty)) return '';
  for (k = 0; k < PIDS.length; k++) { var n = G.npc[PIDS[k]]; if (npcHere(PIDS[k]) && Math.abs(wx - n.x) < 16 && wy > n.y - 40 && wy < n.y + 8) return PEOPLE[PIDS[k]].full + ', ' + PEOPLE[PIDS[k]].role.toLowerCase() + '.'; }
  var vis = visitorsHere();
  for (k = 0; k < vis.length; k++) if (Math.abs(wx - vis[k].x) < 16 && wy > vis[k].y - 40 && wy < vis[k].y + 8) return vis[k].id === 'hollis' ? 'Hollis, a trader with a cart.' : VIS[vis[k].id].n + ', passing through.';
  if (G.dog && Math.abs(wx - G.dog.x) < 16 && wy > G.dog.y - 24 && wy < G.dog.y + 6) return G.dogName + '. A very good dog.';
  var s = structHit(wx, wy);
  if (s) return SALVAGE[s.id] ? s.n + (salvageReady(s.id) ? '. Worth searching.' : '. Picked over for now.') : s.n;
  var i = idx(tx, ty), pl = G.plots[i], o = G.objs[i];
  if (pl && pl.c) { var c = CROPS[pl.c]; return c.n + '. ' + (pl.r ? 'Ready to harvest.' : pl.a + ' of ' + c.days + ' days. ' + (pl.w ? 'Watered.' : 'Needs water.')) + ' Soil ' + G.tox[i] + '% toxic.'; }
  if (o) return OBJ_INFO[o[0]].n + '.';
  if (G.decor[i]) return DECOR[G.decor[i]].n + '. ' + DECOR[G.decor[i]].d;
  if (exitAt[i]) { var l = ZONE.links[exitAt[i] - 1]; return ZONE.indoor ? 'The way out.' : 'The way to ' + zoneLabel(l.to) + '.'; }
  if (terrain[i] === 2) return Z !== 'home' ? 'The creek. Cold and quick.' : G.pond > 0.6 ? 'The pond. Clear enough to see stones.' : 'The pond. Do not drink it.';
  if (terrain[i] === 7) return 'The footbridge.';
  if (farmable[i]) return 'Soil: ' + G.tox[i] + '% toxic. ' + (G.tox[i] < 30 ? 'Healthy.' : G.tox[i] < 58 ? 'Recovering.' : 'Poisoned.');
  if (ground[i] && !ZONE.indoor) return 'Packed ground. Nobody farms out here, but it heals as the valley does.';
  return '';
}

/* ---------- title and creator ---------- */
var SKINS = ['#f0c8a0', '#e0ac86', '#c68a5e', '#9a6440', '#6e4428'];
var STYLES = [['short', 'Short'], ['bun', 'Bun'], ['long', 'Long'], ['curly', 'Curls'], ['pony', 'Tail']];
var HAIRS = ['#2a201c', '#5a3a22', '#9b4a2a', '#d8a84a', '#b9b2a8', '#3b4f7a'];
var COATS = ['#6e7f46', '#a5543c', '#4a6a8a', '#7a4f86', '#b88a3a', '#4f4a46'];
var look = { skin: SKINS[1], hair: HAIRS[1], style: 'short', coat: COATS[0], pants: '#4a4238', acc: 'backpack' };
var titleT = 0, pvT = 0;

function makeDemo() {
  var d = newState(look, 'Sam', 'Biscuit');
  d.demo = true;
  d.built = { radio: true, fire: true, pump: true, home: true };
  d.green = 30; d.pond = 0.8;
  var H = d.zones.home, rng = makeRng(77), x, y;
  for (y = 0; y < MH; y++) for (x = 0; x < MW; x++) {
    var i = idx(x, y), edge = 29 + (vnoise(x / 3, y / 3, 44) - 0.5) * 9;
    if (x < edge && y > 6) {
      H.tox[i] = Math.round(4 + rng() * 18);
      if (farmable[i] && H.objs[i]) {
        if (H.objs[i][0] === OBJ.DEADTREE) H.objs[i][0] = OBJ.TREE; else delete H.objs[i];
      }
      if (farmable[i] && !H.objs[i] && y > 21 && y < 31 && x > 18 && x < 29 && y !== 26 && x !== 23) {
        var c = x > 25 ? 'scrub' : y > 27 ? 'moon' : y > 23 ? 'mustard' : 'bean';
        H.plots[i] = { w: 0, c: c, a: 9, r: 1 };
      }
      if (farmable[i] && !H.objs[i] && !H.plots[i] && (x < 11 || y > 31) && rng() < 0.04) H.objs[i] = [OBJ.TREE, 4, Math.floor(rng() * 3)];
    }
  }
  [[23, 22], [23, 26], [23, 30]].forEach(function (q) { H.decor[idx(q[0], q[1])] = q[1] === 26 ? 'lamp' : 'planter'; delete H.objs[idx(q[0], q[1])]; });
  return d;
}
function showTitle() {
  closeDialog(true); closeSheet(); placing = null; R = null; ruinView(false);
  cancelTasks(); floats.length = 0; parts.length = 0; critters.length = 0;
  ['hud', 'goal', 'side', 'tools', 'hint', 'coach', 'card', 'placebar', 'creator'].forEach(function (id) { $(id).classList.add('hidden'); });
  $('app').classList.remove('placing');
  $('toasts').textContent = '';
  cardOpen = false; coachQueue = [];
  G = makeDemo();
  useZone('home');
  if (cam.vk) { cam.k = cam.vk; cam.vk = 0; }
  markAllDirty(); chunks = [];
  titleT = 0;
  $('title').classList.remove('hidden');
  $('continue').classList.toggle('hidden', !hasSave());
  $('newgame').className = hasSave() ? '' : 'go';
}
function titleStep(dt) {
  titleT += dt;
  var vw = cvs.width / cam.k, vh = cvs.height / cam.k;
  var cx = 19.5 * TS + Math.sin(titleT * 0.12 - 0.5) * 3.4 * TS;
  cam.x = cx - vw / 2; cam.y = 19.5 * TS - vh / 2 + Math.sin(titleT * 0.09) * 26;
  clampCam();
  var full = '"This is Greenhollow. There is green here. Come home."';
  var n = Math.min(full.length, Math.floor(titleT * 24));
  if ($('titlemsg').textContent.length !== n) $('titlemsg').textContent = full.slice(0, n);
}
function swatches(boxId, list, key, isColor) {
  var box = $(boxId);
  box.textContent = '';
  list.forEach(function (v) {
    var val = isColor ? v : v[0];
    var b = btn(isColor ? '' : v[1], (isColor ? '' : 'txt') + (look[key] === val ? ' on' : ''), function () { look[key] = val; swatches(boxId, list, key, isColor); drawPreview(); sfx('tick'); });
    if (isColor) { b.style.background = v; b.setAttribute('aria-label', key + ' option'); }
    box.appendChild(b);
  });
}
function openCreator() {
  $('title').classList.add('hidden');
  $('creator').classList.remove('hidden');
  swatches('sw-skin', SKINS, 'skin', true);
  swatches('sw-style', STYLES, 'style', false);
  swatches('sw-hair', HAIRS, 'hair', true);
  swatches('sw-coat', COATS, 'coat', true);
  drawPreview();
}
function drawPreview() {
  var g = $('pv').getContext('2d'), f = WALK_SEQ[Math.floor(pvT * 6) % 4];
  g.clearRect(0, 0, 96, 48);
  [0, 1, 3, 2].forEach(function (dir, i) { g.drawImage(charSprite(look, dir, f), i * 24, 6); });
  var p = $('pvp').getContext('2d');
  p.clearRect(0, 0, 64, 64);
  p.drawImage(portrait(look, 'you', 'happy'), 0, 0);
}
function startGame(fresh) {
  $('title').classList.add('hidden'); $('creator').classList.add('hidden');
  ['hud', 'goal', 'side', 'tools'].forEach(function (id) { $(id).classList.remove('hidden'); });
  critters.length = 0; npcRun = {}; coachQueue = []; hudLast = '';
  ruinView(false);
  ZTOX = {};
  if (!G.zone || !ZONES[G.zone]) G.zone = 'home';
  travel = null; mapSel = null; maskCache = {};
  clearMarkTiles();
  useZone(G.zone);
  updateGreen(); chunks = [];
  unstick();
  PIDS.forEach(function (id) { var n = G.npc[id]; if (n.here) { var tg = npcTarget(id); n.zone = tg.z; n.hopT = 0; placeXY(n, tg.x, tg.y); } });
  if (G.dog && Math.hypot(G.dog.x - G.px, G.dog.y - G.py) > 4 * TS) { G.dog.x = G.px - 24; G.dog.y = G.py; }
  zoneView();
  if (!G.dog) dogRun.idle = 0;
  cam.focus = null; snapCam();
  updateHud(); updateToolbar(); updateGoal();
  startMusic();
  if (fresh) {
    fadeDo(function () { runDialog('', INTRO, function () { coachOn('start'); saveGame(); }); });
  } else if (G.flags.moved === 1) {
    G.flags.moved = 2;
    showCard({ title: 'The valley got bigger', text: "Greenhollow now has places beyond the homestead: Harlow Street with houses for your neighbors, the Old District, the creek and the trading post. Your shack sits on its own land now, so the ground was redrawn.", list: ['Your neighbors, friendships, projects and bag came with you.', 'Crops in the ground came back as seeds, and decorations as the materials that made them.', 'About as much ground as you had healed is healed again, around the shack.'], buttons: [['Show me', null, 'go']] });
  } else toast('Welcome back, ' + G.name + '.');
}
