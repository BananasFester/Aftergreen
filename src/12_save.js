/* save: this phone first, plus the player's private cloud doc when there is one */
var SAVE_KEY = 'aftergreen-save-v1';
var memSave = null, localOk = false;
var cloud = { doc: null, ready: false, readOk: false, data: null, writing: false, pending: null, last: 0, failed: false, startedFresh: false };

function toB64(a) { var s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
function fromB64(s) { var bin = atob(s), a = new Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
function serialize(st) {
  var copy = {};
  Object.keys(st).forEach(function (k) { if (k !== 'tox' && k !== 'sleeping' && k !== 'demo' && k !== 'rx' && k !== 'ry') copy[k] = st[k]; });
  copy.tox = toB64(st.tox);
  return JSON.stringify(copy);
}
function deserialize(s) {
  try {
    var st = JSON.parse(s);
    if (!st || st.v !== 1 || !st.tox || !st.npc) return null;
    st.tox = fromB64(st.tox);
    return st;
  } catch (e) { return null; }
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
