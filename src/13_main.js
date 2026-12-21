/* main: input, loop, boot */
var ptrs = {}, gesture = null, pinch = null, pressTimer = 0, tickAcc = 0, saveAcc = 0, lastTs = 0;

function paused() { return dlg.open || !!sheetFn || cardOpen || fading || !!(G && G.sleeping); }
function ptrList() { return Object.keys(ptrs).map(function (k) { return ptrs[k]; }); }
function paintLine(x0, y0, x1, y1) {
  var a = toWorld(x0, y0), b = toWorld(x1, y1);
  var n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / 12));
  for (var i = 0; i <= n; i++) paintAt(Math.floor(lerp(a[0], b[0], i / n) / TS), Math.floor(lerp(a[1], b[1], i / n) / TS));
}
function onDown(e) {
  e.preventDefault();
  audioInit();
  if (!G || G.demo) return;
  if (dlg.open) { advanceDialog(); return; }
  if (cardOpen || fading) return;
  if (sheetFn) { closeSheet(); return; }
  if (fishing) { fishDown(); return; }
  try { cvs.setPointerCapture(e.pointerId); } catch (err) {}
  var p = ptrs[e.pointerId] = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY };
  clearTimeout(pressTimer);
  if (ptrList().length === 1) {
    gesture = 'press';
    pressTimer = setTimeout(function () {
      if (gesture !== 'press') return;
      var w = toWorld(p.x, p.y), text = describe(w[0], w[1]);
      if (text) { tipAt(p.x, p.y, text); gesture = 'tip'; }
    }, 480);
  } else if (ptrList().length === 2) {
    var l = ptrList();
    gesture = 'pinch';
    hideTip();
    pinch = { d: Math.max(20, Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y)), k: cam.k, mx: (l[0].x + l[1].x) / 2, my: (l[0].y + l[1].y) / 2 };
  }
}
function onMove(e) {
  var p = ptrs[e.pointerId];
  if (!p || !G || G.demo) return;
  var dx = e.clientX - p.x, dy = e.clientY - p.y, px = p.x, py = p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (gesture === 'press' && Math.hypot(p.x - p.sx, p.y - p.sy) > 10) {
    clearTimeout(pressTimer);
    if (!R && !placing && G.tool !== 'hand') { gesture = 'paint'; paintLine(p.sx, p.sy, p.x, p.y); return; }
    gesture = 'pan';
  }
  if (gesture === 'pan') {
    cam.free = true;
    cam.x -= dx * DPR / cam.k; cam.y -= dy * DPR / cam.k;
    clampCam();
  } else if (gesture === 'paint') paintLine(px, py, p.x, p.y);
  else if (gesture === 'pinch' && pinch) {
    var l = ptrList();
    if (l.length < 2) return;
    var d = Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y), mx = (l[0].x + l[1].x) / 2, my = (l[0].y + l[1].y) / 2;
    var lim = zoomLimits(), before = toWorld(pinch.mx, pinch.my);
    cam.k = clamp(pinch.k * d / pinch.d, lim[0], lim[1]); cam.zoomed = true;
    cam.free = true;
    cam.x = before[0] - mx * DPR / cam.k; cam.y = before[1] - my * DPR / cam.k;
    pinch.mx = mx; pinch.my = my;
    clampCam();
  } else if (gesture === 'tip') { var w = toWorld(p.x, p.y), t = describe(w[0], w[1]); if (t) tipAt(p.x, p.y, t); else hideTip(); }
}
function onUp(e) {
  if (fishing) fishUp();
  var p = ptrs[e.pointerId];
  if (!p) return;
  delete ptrs[e.pointerId];
  clearTimeout(pressTimer);
  if (gesture === 'press' && e.type === 'pointerup' && G && !G.demo && !paused()) {
    var w = toWorld(p.x, p.y);
    if (placing) placeTap(Math.floor(w[0] / TS), Math.floor(w[1] / TS));
    else if (R) { cam.free = false; ruinTap(w[0], w[1]); }
    else { cam.free = false; tapAt(w[0], w[1]); }
  }
  if (gesture === 'pinch') { cam.k = Math.round(cam.k); clampCam(); gesture = 'spent'; }
  if (!ptrList().length) { gesture = null; pinch = null; hideTip(); }
}
function edgeScroll(dt) {
  if (gesture !== 'paint') return;
  var l = ptrList();
  if (!l.length) return;
  var p = l[0], sx = p.x < 34 ? -1 : p.x > VW - 34 ? 1 : 0, sy = p.y < 130 ? -1 : p.y > VH - 110 ? 1 : 0;
  if (!sx && !sy) return;
  cam.x += sx * 190 * dt; cam.y += sy * 190 * dt;
  clampCam();
  paintLine(p.x, p.y, p.x, p.y);
}

function pressTips() {
  var els = document.querySelectorAll('[data-tip]');
  Array.prototype.forEach.call(els, function (b) {
    var timer = 0, shown = false;
    b.addEventListener('pointerdown', function () {
      shown = false;
      timer = setTimeout(function () { shown = true; var r = b.getBoundingClientRect(); tipAt(r.left + r.width / 2, r.top, b.getAttribute('data-tip')); }, 500);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, function () { clearTimeout(timer); setTimeout(hideTip, 900); }); });
    b.addEventListener('click', function (ev) { if (shown) { ev.stopImmediatePropagation(); shown = false; } }, true);
  });
}
function wire() {
  cvs.addEventListener('pointerdown', onDown);
  cvs.addEventListener('pointermove', onMove);
  cvs.addEventListener('pointerup', onUp);
  cvs.addEventListener('pointercancel', onUp);
  cvs.addEventListener('wheel', function (e) { e.preventDefault(); if (G && !G.demo) zoomBy(e.deltaY < 0 ? 1 : -1); }, { passive: false });
  document.addEventListener('pointerdown', audioInit, true);
  document.addEventListener('pointerup', audioUnlock, true);
  document.addEventListener('click', audioUnlock, true);
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); });
  pressTips();
  var icons = document.querySelectorAll('canvas[data-ic]');
  Array.prototype.forEach.call(icons, function (c) { uiIcon(c.getAttribute('data-ic'), c); });
  Array.prototype.forEach.call(document.querySelectorAll('#tools button[data-tool]'), function (b) {
    b.addEventListener('click', function () { if (!paused()) setTool(b.getAttribute('data-tool')); });
  });
  $('bagbtn').addEventListener('click', function () { if (!paused() || sheetFn) openBag(); });
  $('jbtn').addEventListener('click', function () { if (!paused() || sheetFn) openJournal(0); });
  $('menubtn').addEventListener('click', function () { if (!paused() || sheetFn) openMenu(); });
  $('mapbtn').addEventListener('click', function () { if (!paused() || sheetFn) openMap(); });
  $('goal').addEventListener('click', function () { if (!paused()) openJournal(0); });
  $('zin').addEventListener('click', function () { zoomBy(1); });
  $('zout').addEventListener('click', function () { zoomBy(-1); });
  $('sheetx').addEventListener('click', function () { closeSheet(); });
  $('placedone').addEventListener('click', stopPlacing);
  $('fishstop').addEventListener('click', function () { stopFishing(); });
  $('dodge').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); audioInit(); dodge(); });
  $('coach').addEventListener('click', nextCoach);
  $('dialog').addEventListener('click', advanceDialog);
  $('continue').addEventListener('click', function () {
    audioInit();
    var st = loadGame();
    if (!st) { $('continue').classList.add('hidden'); return; }
    G = st; R = null;
    startGame(false);
  });
  $('newgame').addEventListener('click', function () {
    audioInit();
    if (hasSave()) {
      showCard({ title: 'Start over?', text: 'Your saved valley will be replaced once you begin the new one.', buttons: [['Keep it', null], ['Start over', openCreator, 'warn']] });
    } else openCreator();
  });
  $('cback').addEventListener('click', function () { $('creator').classList.add('hidden'); $('title').classList.remove('hidden'); });
  $('cstart').addEventListener('click', function () {
    audioInit();
    var name = $('pname').value.trim().slice(0, 14) || 'Sam', dog = $('dname2').value.trim().slice(0, 14) || 'Biscuit';
    G = newState({ skin: look.skin, hair: look.hair, style: look.style, coat: look.coat, pants: look.pants, acc: look.acc }, name, dog);
    R = null;
    cloud.startedFresh = !cloud.readOk;
    startGame(true);
  });
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', function () { setTimeout(onResize, 300); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { saveGame(); audioHidden(true); } else { lastTs = 0; audioHidden(false); }
  });
  window.addEventListener('pagehide', saveGame);
  window.addEventListener('keydown', function (e) {
    if (!G || G.demo || (e.target && e.target.tagName === 'INPUT')) return;
    if (dlg.open && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); advanceDialog(); return; }
    if (e.key === 'Escape') { closeSheet(); if (placing) stopPlacing(); return; }
    if (paused()) return;
    var tools = { '1': 'hand', '2': 'hoe', '3': 'water', '4': 'seed' };
    if (tools[e.key]) setTool(tools[e.key]);
    else if (e.key === '+' || e.key === '=') zoomBy(1);
    else if (e.key === '-') zoomBy(-1);
    else if (e.key === 'b') openBag();
    else if (e.key === 'j') openJournal(0);
    else if (e.key === 'm') openMap();
  });
}

function onResize() { resize(); if (G && !G.demo) snapCam(); }
function events() {
  if (R || paused() || placing) return;
  if (!G.dog && (G.stats.cleared || 0) >= 3 && !queue.length) dogArrives();
  if (G.min >= 1020 && G.flags.late !== G.day) { G.flags.late = G.day; toast("It's very late. Get home to bed."); }
  if (G.min >= 720 && G.built.fire && !G.flags.supper && PIDS.some(function (id) { return G.npc[id].here; })) { G.flags.supper = 1; toast('Evening. Tap the fire on Harlow Street to share a meal.'); }
  eventsTick();
  mapTick();
  if (!G.seen.ripe && Object.keys(G.plots).some(function (k) { return G.plots[k].r; })) coachOn('ripe');
}
function step(dt) {
  if (G.demo) {
    titleStep(dt);
    if (!$('creator').classList.contains('hidden')) { pvT += dt; drawPreview(); }
    updateAudio(dt);
    return;
  }
  /* hit-stop: a blow freezes the action for a few frames so it lands */
  var wdt = dt;
  if (hitStop > 0) { hitStop -= dt; wdt = 0; }
  if (!paused()) {
    G.min += wdt / MIN_SEC;
    if (G.min >= DAY_END) { G.min = DAY_END; goSleep(true); }
    else if (R) updateRuin(wdt);
    else { updatePlayer(wdt); updateFishing(dt); travelStep(); updateNpcs(dt); updateDog(dt); }
    edgeScroll(dt);
  }
  updateDialog(dt);
  updateFx(wdt);
  tickAcc += dt; saveAcc += dt;
  if (tickAcc > 0.3) { tickAcc = 0; if (sizeDrifted()) onResize(); exploreTick(); updateHud(); updateGoal(); if (!paused()) events(); }
  if (saveAcc > 30 && !paused()) { saveAcc = 0; saveGame(); }
  updateAudio(dt);
  if (gesture !== 'paint') updateCam(dt);
}
function frame(ts) {
  var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
  lastTs = ts;
  if (G) { step(dt); render(ts / 1000); }
  requestAnimationFrame(frame);
}
function titleSaveState() {
  if (!G || !G.demo) return;
  var has = hasSave();
  $('continue').classList.toggle('hidden', !has);
  $('newgame').className = has ? '' : 'go';
}
function boot(data) {
  resize();
  makeTextures();
  makeArt();
  setZoneGeometry('home');
  wire();
  loadSfxPack();
  var restored = data && data.save ? deserialize(data.save) : null;
  if (restored) { G = restored; startGame(false); } else showTitle();
  initCloud().then(titleSaveState);
  requestAnimationFrame(frame);
  registerApp();
}
/* On the web (GitHub Pages) the game installs as an app and keeps playing offline.
   Skipped inside a frame (the Claude artifact) and on the test page, which the browser tests reload often. */
function registerApp() {
  try {
    if (!navigator.serviceWorker || window.top !== window.self || !/^https?:$/.test(window.location.protocol)) return;
    if (/test\.html$/.test(window.location.pathname)) return;
    navigator.serviceWorker.register('sw.js').catch(function () { /* plays online only */ });
  } catch (e) { /* plays online only */ }
}
function start() {
  var hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(function () { return G && !G.demo ? { save: serialize(G) } : {}; });
  if (hot && hot.ready) hot.ready(boot); else boot(hot ? hot.data : {});
}
