/* save: this phone first, plus the player's private cloud doc when there is one */
var SAVE_KEY = 'aftergreen-save-v1';
var memSave = null, localOk = false;
var cloud = { doc: null, ready: false, readOk: false, data: null, writing: false, pending: null, last: 0, failed: false, startedFresh: false };

function toB64(a) { var s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
function fromB64(s) { var bin = atob(s), a = new Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
var SKIP_KEYS = { tox: 1, objs: 1, plots: 1, decor: 1, sleeping: 1, demo: 1, rx: 1, ry: 1 };
function serialize(st) {
  var copy = {};
  Object.keys(st).forEach(function (k) { if (!SKIP_KEYS[k] && k !== 'zones') copy[k] = st[k]; });
  copy.zones = {};
  Object.keys(st.zones || {}).forEach(function (id) {
    var z = st.zones[id];
    copy.zones[id] = { objs: z.objs, plots: z.plots, decor: z.decor };
    if (z.tox) copy.zones[id].tox = toB64(z.tox);
  });
  return JSON.stringify(copy);
}
function deserialize(s) {
  try {
    var st = JSON.parse(s);
    if (!st || !st.npc) return null;
    if (st.v === 1 && st.tox) return migrateV1(st);
    if (st.v !== 2 || !st.zones || !st.zones.home || !st.zones.home.tox) return null;
    st.zones.home.tox = fromB64(st.zones.home.tox);
    Object.keys(st.zones).forEach(function (id) { if (!ZONES[id]) delete st.zones[id]; else if (id !== 'home') delete st.zones[id].tox; });
    return fillDefaults(st);
  } catch (e) { return null; }
}
/* anything added after a save was made gets a default here, so older saves keep loading */
function fillDefaults(st) {
  PIDS.forEach(function (id) {
    var n = st.npc[id] || (st.npc[id] = newNpc());
    var d = newNpc();
    Object.keys(d).forEach(function (k) { if (n[k] === undefined) n[k] = d[k]; });
  });
  var e = newEvents();
  st.ev = st.ev || e;
  Object.keys(e).forEach(function (k) { if (st.ev[k] === undefined) st.ev[k] = e[k]; });
  st.seenZone = st.seenZone || { home: 1 };
  st.marks = st.marks || {};
  st.mapSeen = st.mapSeen || {};
  if (!st.zone || !ZONES[st.zone]) st.zone = 'home';
  ['flags', 'stats', 'seen', 'built', 'builtDay', 'inv'].forEach(function (k) { st[k] = st[k] || {}; });
  return st;
}
/* a save from before the valley had places: keep the person, rebuild the land */
function migrateV1(old) {
  var st = newState(old.look, old.name, old.dogName), H = st.zones.home;
  ['day', 'min', 'weather', 'next', 'energy', 'tool', 'sel', 'can', 'barrel', 'inv', 'built', 'builtDay', 'npc', 'flags', 'stats', 'seen', 'pond', 'meal'].forEach(function (k) { if (old[k] !== undefined) st[k] = old[k]; });
  /* crops and decorations can't move house, so they come back as what made them */
  Object.keys(old.plots || {}).forEach(function (k) { var c = old.plots[k].c; if (c && ITEMS['s_' + c]) st.inv['s_' + c] = (st.inv['s_' + c] || 0) + 1; });
  Object.keys(old.decor || {}).forEach(function (k) { var d = DECOR[old.decor[k]]; if (d) Object.keys(d.cost).forEach(function (c) { st.inv[c] = (st.inv[c] || 0) + d.cost[c]; }); });
  /* heal about as much ground as the old valley had, spreading out from the shack */
  var geo = zoneGeo('home'), want = Math.round((old.green || 0) / 100 * geo.farmCount), tiles = [];
  for (var i = 0; i < geo.terrain.length; i++) if (geo.farmable[i]) tiles.push(i);
  tiles.sort(function (a, b) { return dist2(a) - dist2(b); });
  function dist2(i) { var x = i % ZONES.home.w - HOME_CLEAN[0], y = ((i / ZONES.home.w) | 0) - HOME_CLEAN[1]; return x * x + y * y + hash2(x, y, 3) * 30; }
  for (var k = 0; k < tiles.length && k < want; k++) { H.tox[tiles[k]] = Math.min(H.tox[tiles[k]], 18); if (H.objs[tiles[k]] && H.objs[tiles[k]][0] === OBJ.DEADTREE && k % 3 === 0) H.objs[tiles[k]][0] = OBJ.TREE; }
  if (old.pear) {
    [[23, 23], [24, 23], [22, 24]].some(function (q) {
      var ix = q[1] * ZONES.home.w + q[0];
      if (!geo.farmable[ix] || H.objs[ix]) return false;
      H.objs[ix] = [OBJ.TREE, OBJ_INFO[OBJ.TREE].hp, 1]; st.pear = ix; return true;
    });
  }
  if (old.dog) st.dog = { x: 0, y: 0 };
  st.goal = 0;
  st.flags.moved = 1;
  st.zone = 'home_in';
  placeXY(st, WAKE_SPOT[0], WAKE_SPOT[1]);
  return fillDefaults(st);
}
function readLocal() {
  try { var r = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return r && r.s ? r : null; } catch (e) { return null; }
}
function bestSave() {
  var a = readLocal() || memSave, b = cloud.data;
  if (a && b) return b.at > a.at ? b : a;
  return a || b;
}
function hasSave() { return !!bestSave(); }
function loadGame() { var r = bestSave(); return r ? deserialize(r.s) : null; }
function saveGame() {
  if (!G || G.demo) return;
  var rec = { at: Date.now(), s: serialize(G) };
  memSave = rec;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(rec)); localOk = true; } catch (e) { localOk = false; }
  if (cloud.doc && cloud.readOk) { cloud.pending = rec; flushCloud(); }
}
function flushCloud() {
  if (cloud.writing || !cloud.pending) return;
  var wait = 4000 - (Date.now() - cloud.last);
  cloud.writing = true;
  setTimeout(function () {
    var rec = cloud.pending;
    cloud.pending = null;
    cloud.last = Date.now();
    var done = function () { cloud.writing = false; if (cloud.pending) flushCloud(); };
    try {
      cloud.doc.set({ at: rec.at, s: rec.s }).then(function () { cloud.failed = false; done(); }, function () { cloud.failed = true; done(); });
    } catch (e) { cloud.failed = true; done(); }
  }, Math.max(0, wait));
}
function saveNote() {
  if (cloud.doc && cloud.readOk && !cloud.failed) return 'Saved to your account and this device.';
  if (localOk) return 'Saved on this device.';
  return 'This browser is not keeping saves. Progress lasts until you close it.';
}
function initCloud() {
  var c = window.claude;
  if (!c || !c.use) { cloud.ready = true; return Promise.resolve(); }
  return Promise.all([c.use('db'), c.use('user')]).then(function (res) {
    var db = res[0], user = res[1];
    if (!db || !user) return null;
    return Promise.resolve(user.id()).then(function (id) {
      if (!id) return null;
      return readCloud(db.doc('data/users/' + id + '/save'));
    });
  }).catch(function () {}).then(function () { cloud.ready = true; });
}
/* wait for a confirmed read before ever writing, so a stale or slow read can't cost progress */
function readCloud(doc) {
  return new Promise(function (resolve) {
    var finished = false, stop = null;
    function end() { finished = true; if (stop) stop(); resolve(); }
    stop = doc.onSnapshot(function (snap) {
      if (finished) return;
      var d = snap.exists ? snap.data() : null;
      if (d && d.s) { cloud.data = { at: d.at || 0, s: d.s }; titleSaveState(); }
      if (snap.metadata && snap.metadata.fromCache) return;
      /* a new valley begun before this answered must not replace one the player never saw */
      if (!(cloud.startedFresh && d)) { cloud.doc = doc; cloud.readOk = true; }
      end();
    }, end);
    if (finished && stop) stop();
  });
}
