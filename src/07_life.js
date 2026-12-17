/* life: talking, gifts, arrivals, meals, projects, sleeping */
var RECIPES = [
  { id: 'roast', cost: { potato: 1 } },
  { id: 'stew', cost: { bean: 2, potato: 1 } }
];

function addPts(id, pts) {
  var n = G.npc[id], before = hearts(id);
  n.pts = clamp(n.pts + pts, 0, 1000);
  var after = hearts(id);
  if (after > before) { toast('♥ ' + PEOPLE[id].n + ': ' + after + (after === 1 ? ' heart' : ' hearts')); sfx('heart'); }
}
function fill(t) {
  if (typeof t === 'function') t = t(G);
  return t.split('{name}').join(G.name).split('{dog}').join(G.dogName);
}

function chatter(id) {
  var T = TALK[id], n = G.npc[id], pool;
  if (G.green >= 22 && !n.seen.g2) { n.seen.g2 = 1; return T.g2; }
  if (G.green >= 8 && !n.seen.g1) { n.seen.g1 = 1; return T.g1; }
  var h = hearts(id), roll = Math.random();
  if (T[G.weather] && roll < 0.35) pool = T[G.weather];
  else if (n.partner && roll < 0.8) pool = T.partner;
  else if (n.court && roll < 0.8) pool = T.courting;
  else pool = h >= 6 ? T.t3 : h >= 4 ? T.t2 : h >= 2 ? T.t1 : T.t0;
  if (!pool || !pool.length) pool = T.t0;
  n.line = ((n.line || 0) + 1) % 997;
  return pool[(n.line + (G.day % 3)) % pool.length];
}
function questScript(id) {
  var n = G.npc[id], q = TALK[id].quest;
  if (G.built[q.project]) { if (n.quest < 4) { n.quest = 4; return q.built; } return null; }
  if (count(q.item) > 0 && n.quest < 2) { n.quest = 2; addPts(id, 100); return q.done; }
  if (n.quest === 0 && (hearts(id) >= 1 || G.day >= n.arrived + 2)) { n.quest = 1; return q.ask; }
  return null;
}
function talkTo(id) {
  var n = G.npc[id], T = TALK[id], h = hearts(id), script = null;
  var levels = [2, 4, 6];
  for (var k = 0; k < levels.length && !script; k++) {
    if (h >= levels[k] && !n.seen[levels[k]]) { n.seen[levels[k]] = 1; script = T.hearts[levels[k]]; }
  }
  if (!script && T.promise && n.court && !n.partner && h >= 8 && n.seen.promise !== G.day) { n.seen.promise = G.day; script = T.promise; }
  if (!script) script = questScript(id);
  if (!script) script = [S(chatter(id), n.partner || n.court ? 'happy' : 'neutral')];
  if (n.talk !== G.day) { n.talk = G.day; addPts(id, 15); }
  var choices = [];
  if (n.gift !== G.day && giftable().length) choices.push({ t: 'Give something', fn: function () { openGift(id); } });
  choices.push({ t: 'See you around.' });
  runDialog(id, script.concat([{ choices: choices, bare: true }]));
}
function giftable() {
  return Object.keys(G.inv).filter(function (k) { return ITEMS[k] && !ITEMS[k].quest && !ITEMS[k].seed && k !== 'compost' && count(k) > 0; });
}
function giftTo(id, item) {
  var n = G.npc[id], p = PEOPLE[id], T = TALK[id];
  if (item === 'bouquet') { courtWith(id); return; }
  var kind = p.loved.indexOf(item) >= 0 ? 'loved' : p.liked.indexOf(item) >= 0 ? 'liked' : p.hated.indexOf(item) >= 0 ? 'hated' : 'neutral';
  take(item, 1); n.gift = G.day;
  sfx('gift');
  runDialog(id, [S(T.gift[kind], kind === 'loved' ? 'happy' : kind === 'hated' ? 'think' : kind === 'liked' ? 'happy' : 'neutral')], function () {
    addPts(id, { loved: 60, liked: 30, neutral: 10, hated: -10 }[kind]);
  });
}
function courtWith(id) {
  var n = G.npc[id], p = PEOPLE[id], T = TALK[id];
  var other = PIDS.some(function (o) { return o !== id && (G.npc[o].court || G.npc[o].partner); });
  if (!p.romance) { take('bouquet', 1); n.gift = G.day; runDialog(id, T.court.notYet, function () { addPts(id, 30); }); return; }
  if (n.court) { take('bouquet', 1); n.gift = G.day; runDialog(id, [S(T.gift.loved, 'blush')], function () { addPts(id, 60); }); return; }
  if (other) { runDialog(id, T.court.taken); return; }
  if (hearts(id) < 4) { runDialog(id, T.court.notYet); return; }
  take('bouquet', 1); n.gift = G.day; n.court = true; sfx('heart');
  runDialog(id, T.court.yes, function () { addPts(id, 100); toast('You and ' + p.n + ' are courting.'); });
}

/* ---------- arrivals and scenes ---------- */
function pendingArrival() {
  var N_ = G.npc;
  if (!N_.juniper.here && G.built.radio && G.builtDay.radio < G.day) return 'juniper';
  if (!N_.cal.here && N_.juniper.here && G.built.pump && G.builtDay.pump < G.day) return 'cal';
  if (!N_.nettie.here && G.built.fire && G.builtDay.fire < G.day && G.green >= 6) return 'nettie';
  return null;
}
function unstick() {
  var pt = playerTile();
  if (!passable(pt[0], pt[1])) {
    for (var r = 1; r < 5; r++) {
      var opts = reachTiles(pt[0] - r + 1, pt[1] - r + 1, 2 * r - 1, 2 * r - 1, false);
      if (opts.length) { var p = nodePx(idx(opts[0][0], opts[0][1])); G.px = p[0]; G.py = p[1]; return; }
    }
  }
}
function arrive(id) {
  var n = G.npc[id];
  n.here = true; n.arrived = G.day;
  refreshSolid(); unstick();
  var spot = id === 'cal' ? [28, 34] : [21, 29];
  placeAt(n, spot[0], spot[1]);
  npcRun[id] = { path: [], key: npcTarget(id).join(','), dist: 0, moving: false };
  focusCam(n.x, n.y - 10);
  sfx('arrive');
  runDialog(id, TALK[id].arrive, function () {
    npcRun[id] = null;
    n.pts = Math.max(n.pts, 30);
    focusCam(null);
    toast(PEOPLE[id].full + ' is staying.');
    coachOn('people');
    saveGame();
  });
}
function dogArrives() {
  var pt = playerTile(), opts = reachTiles(pt[0] - 1, pt[1] - 1, 3, 3, false);
  var at = opts.length ? opts[0] : pt;
  G.dog = { x: 0, y: 0 };
  placeAt(G.dog, at[0], at[1]);
  cancelTasks();
  sfx('dog');
  runDialog('', DOG_SCENE);
}

/* ---------- meals and food ---------- */
function eat(id) {
  var it = ITEMS[id];
  if (!it.food || count(id) <= 0) return;
  if (G.energy >= maxEnergy()) { toast("You're not hungry yet."); return; }
  take(id, 1);
  G.energy = Math.min(maxEnergy(), G.energy + it.food);
  sfx('eat');
  toast(it.n + ': +' + it.food + ' energy.');
  updateToolbar();
}
function cook(id) {
  var r = RECIPES.filter(function (x) { return x.id === id; })[0];
  if (!canPay(r.cost)) return;
  pay(r.cost);
  give(id, 1);
  sfx('cook');
  toast('Cooked: ' + ITEMS[id].n + '.');
}
function mealReady() {
  if (G.meal === G.day) return 'You already shared a meal tonight.';
  if (!PIDS.some(function (id) { return G.npc[id].here; })) return 'Nobody to share it with yet.';
  if (G.min < 720) return 'Everyone eats after 6 pm.';
  return '';
}
function shareMeal(food) {
  if (mealReady() || count(food) <= 0) return;
  take(food, 1);
  G.meal = G.day;
  stat('meals');
  var here = PIDS.filter(function (id) { return G.npc[id].here; });
  var fits = BANTER.map(function (b, i) { return i; }).filter(function (i) { return BANTER[i].need.every(function (p) { return here.indexOf(p) >= 0; }); });
  var used = G.flags.banter || (G.flags.banter = {});
  var fresh = fits.filter(function (i) { return !used[i]; });
  if (!fresh.length) { fits.forEach(function (i) { delete used[i]; }); fresh = fits; }
  var pickI = fresh[fresh.length - 1];
  if (Math.random() < 0.5) pickI = anyOf(fresh);
  used[pickI] = 1;
  var script = [N('You pass around ' + ITEMS[food].n.toLowerCase() + ' as the light goes orange.')];
  BANTER[pickI].lines.forEach(function (l) { script.push({ who: l[0], t: l[1], e: l[2] }); });
  if (!G.flags.dream && G.npc.juniper.here) {
    script.push({ who: DREAM_Q.who, t: DREAM_Q.q, e: 'think' });
    script.push(C(DREAM_Q.choices.map(function (c) {
      return { t: c.t, then: c.reply.map(function (l) { return { who: l[0], t: l[1], e: l[2] }; }), fn: function () { G.flags.dream = c.flag; } };
    })));
  }
  here.forEach(function (id) {
    var n = G.npc[id];
    placeAt(n, id === 'juniper' ? 23 : id === 'cal' ? 26 : 25, id === 'nettie' ? 30 : 29 + (id === 'juniper' ? 0 : 1));
    npcRun[id] = { path: [], key: npcTarget(id).join(','), dist: 0, moving: false };
  });
  var seat = nodePx(idx(24, 30));
  G.px = seat[0]; G.py = seat[1]; G.dir = 3;
  if (G.dog) placeAt(G.dog, 23, 31);
  sfx('meal');
  focusCam(24.5 * TS, 29.5 * TS);
  runDialog('', script, function () {
    focusCam(null);
    here.forEach(function (id) { npcRun[id] = null; addPts(id, ITEMS[food].food >= 30 ? 50 : 35); });
    G.energy = Math.min(maxEnergy(), G.energy + ITEMS[food].food);
    saveGame();
  });
}

/* ---------- building ---------- */
function project(id) { return PROJECTS.filter(function (p) { return p.id === id; })[0]; }
function projectBlocked(p) {
  if (p.who && !G.npc[p.who].here) return 'Someone who knows how has not arrived yet.';
  return '';
}
var PLURALS = { part: 'machine parts', bloom: 'scrubflower heads', potato: 'potatoes' };
function amount(k, n) {
  var name = n > 1 && PLURALS[k] ? PLURALS[k] : k === 'seedjar' ? ITEMS[k].n : ITEMS[k].n.toLowerCase();
  return n + ' ' + name;
}
function costText(cost) { return Object.keys(cost).map(function (k) { return amount(k, cost[k]) + ' (have ' + count(k) + ')'; }).join(', '); }
function build(id) {
  var p = project(id);
  if (G.built[id] || projectBlocked(p) || !canPay(p.cost)) return;
  pay(p.cost);
  G.built[id] = true;
  G.builtDay[id] = G.day;
  closeSheet();
  refreshSolid(); unstick(); markAllDirty();
  sfx('build');
  var s = STRUCTS.filter(function (x) { return x.id === id || (id === 'home' && x.id === 'shack'); })[0];
  if (s) { puff((s.x + s.w / 2) * TS, (s.y + s.h) * TS - 10, '#c9a35a', 30, 120); focusCam((s.x + s.w / 2) * TS, (s.y + s.h / 2) * TS); setTimeout(function () { if (!dialogOpen()) focusCam(null); }, 2200); }
  if (id === 'radio') {
    setTimeout(function () {
      runDialog('', [N('You splice the last wire. The radio coughs, hisses, and lights up.'), Y("This is Greenhollow. There's... there's going to be green here. Come if you want to help."), N('Static. You leave it repeating, and hope someone is listening.')], function () { focusCam(null); });
    }, 700);
  } else if (id === 'pump') toast('Water! The can never runs dry, and the pond starts to clear.');
  else if (id === 'fire') toast('A fire, a long table. Cook here, and eat together after 6.');
  else if (id === 'home') toast('A real home. +10 energy.');
  else toast(p.n + ' is built.');
  coachOn('built');
  updateToolbar();
  saveGame();
}

/* ---------- places ---------- */
function projectCard(id) {
  var p = project(id), why = projectBlocked(p), buttons = [['Close', null]];
  if (!why && canPay(p.cost)) buttons.push(['Build it', function () { build(id); }, 'go']);
  showCard({ title: p.n, text: p.d, list: [why || 'Needs ' + costText(p.cost)], buttons: buttons });
}
function refill() {
  var need = 12 - G.can;
  if (need <= 0) { toast('Your can is already full.'); return; }
  if (G.built.pump) G.can = 12;
  else {
    var n = Math.min(need, G.barrel);
    if (n <= 0) { toast('The barrel is dry. It catches more overnight.'); return; }
    G.can += n; G.barrel -= n;
  }
  sfx('fill');
  toast(G.built.pump ? 'Can filled. Clean, cold water.' : 'Can filled. Barrel has ' + G.barrel + ' left.');
  updateToolbar();
}
function searchCar() {
  if (G.flags.car) { toast('Nothing left but the smell of old seats.'); return; }
  G.flags.car = 1;
  give('scrap', 3); give('musicbox', 1);
  sfx('break');
  toast('In the trunk: 3 scrap and a little music box.');
}
function useStruct(s) {
  if (s.id === 'shack') askSleep();
  else if (s.id === 'radio') { if (G.built.radio) radioCard(); else projectCard('radio'); }
  else if (s.id === 'bench') openWorkbench('build');
  else if (s.id === 'barrel') refill();
  else if (s.id === 'pump') { if (G.built.pump) refill(); else projectCard('pump'); }
  else if (s.id === 'fire') { if (G.built.fire) openFire(); else projectCard('fire'); }
  else if (s.id === 'table') openFire();
  else if (s.id === 'pharmacy' || s.id === 'depot') askRuin(s.id);
  else if (s.id === 'car') searchCar();
  else if (s.id === 'tents') toast("Bedrolls, a dented kettle, somebody's boots.");
  else if (s.id === 'clinic') toast('Clean shelves. It smells like boiled cloth and mint.');
  else if (s.id === 'shop') openWorkbench('decor');
  else if (s.id === 'shed') toast('Jar after jar, every one labeled.');
}

/* ---------- sleeping ---------- */
function askSleep() {
  if (G.min < 240 && G.energy > 40) {
    showCard({ title: 'Sleep already?', text: 'The day is young. Sleeping ends it.', buttons: [['Not yet', null], ['Sleep', function () { goSleep(false); }, 'go']] });
  } else showCard({ title: 'Turn in for the night?', text: 'Watered crops grow and clean the soil while you sleep.', buttons: [['Not yet', null], ['Sleep', function () { goSleep(false); }, 'go']] });
}
function goSleep(collapsed) {
  cancelTasks(); closeSheet(); closeDialog(true);
  G.sleeping = true;
  sfx('sleep');
  $('fade').classList.add('on');
  setTimeout(function () {
    var wasRuin = !!R;
    if (wasRuin) leaveRuin(true);
    var rep = nightPass();
    G.energy = collapsed ? Math.round(maxEnergy() * 0.6) : maxEnergy();
    G.flags.tiredDay = 0;
    var p = nodePx(idx(20, 25)); G.px = p[0]; G.py = p[1]; G.dir = 0;
    if (G.dog) placeAt(G.dog, 21, 26);
    npcRun = {};
    PIDS.forEach(function (id) { var n = G.npc[id]; if (n.here) { var t = npcTarget(id); placeAt(n, t[0], t[1]); } });
    markAllDirty();
    snapCam();
    G.sleeping = false;
    $('fade').classList.remove('on');
    nightCard(rep, collapsed);
    saveGame();
  }, 700);
}
function nightCard(rep, collapsed) {
  var lines = [];
  var d = Math.round((rep.greenAfter - rep.greenBefore) * 10) / 10;
  lines.push('Valley green: ' + rep.greenAfter + '%' + (d > 0 ? ' (up ' + d + ')' : ''));
  if (rep.grew) lines.push(rep.grew + (rep.grew === 1 ? ' plant grew' : ' plants grew') + (rep.ripe ? ', ' + rep.ripe + ' ready to harvest' : ''));
  if (rep.stalled) lines.push(rep.stalled + (rep.stalled === 1 ? ' plant' : ' plants') + ' waited for water or cleaner soil');
  if (rep.dusted) lines.push('The dust storm set back ' + rep.dusted + '. Fences help.');
  if (rep.weather === 'acid') lines.push('Acid rain soured the open ground a little');
  if (rep.weather === 'rain') lines.push('Clean rain soaked everything');
  if (rep.trees) lines.push(rep.trees + (rep.trees === 1 ? ' dead tree put out leaves!' : ' dead trees put out leaves!'));
  lines = lines.concat(rep.notes);
  var fc = anyOf(FORECAST[G.next]);
  showCard({
    title: 'Day ' + G.day,
    text: collapsed ? 'You nodded off where you stood and woke up stiff, back at the shack.' : '',
    list: lines,
    radio: G.built.radio ? 'Radio, about tomorrow: ' + fc : '',
    buttons: [['Get up', function () { morning(); }, 'go']]
  });
}
function morning() {
  if (G.weather === 'rain') { toast('Rain this morning. No watering needed.'); }
  else if (G.weather === 'dust') toast('Dust on the wind today.');
  else if (G.weather === 'acid') toast('The sky looks sour today.');
  var id = pendingArrival();
  if (id) setTimeout(function () { arrive(id); }, 600);
}
function radioCard() {
  var here = PIDS.filter(function (id) { return G.npc[id].here; }).length;
  var line = here === 0 ? 'Your own voice loops into the static. Someone will hear it.' : here === 1 ? 'Far off, somebody asks where Greenhollow is. Then the signal drops.' : 'A truck stop two valleys over says your broadcast keeps them company.';
  showCard({ title: 'Radio', text: line, radio: 'Tomorrow: ' + FORECAST[G.next][0], buttons: [['Close', null]] });
}
