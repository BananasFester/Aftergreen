/* audio: recorded effects and composed music, over Web Audio */
var AC = null, outGain = null, sfxGain = null, musicGain = null, duckGain = null;
var sfxBuf = {}, sfxLast = {}, sfxPacked = null, sfxPlayed = 0;
var musicEl = null, musicId = '', musicWait = 0, musicStarted = false, musicUnlocked = false, musicFade = 0, recent = [];
var audioVol = { music: 0.75, sfx: 0.85 };
var TRACKS = { title: 'Static and Seed', dust: 'Dust Road', green: 'First Green', home: 'Homecoming', night: 'Lanterns', ruins: 'Under the Depot' };
var SFX_MIX = {
  step: [0.22, 90], tick: [0.3, 40], hoe: [0.7, 90], water: [0.55, 90], plant: [0.55, 80], harvest: [0.7, 90], chop: [0.7, 90], 'break': [0.65, 90],
  hit: [0.7, 80], poof: [0.65, 80], hurt: [0.7, 150], crate: [0.7, 100], door: [0.6, 200], fill: [0.6, 200], gift: [0.7, 200], heart: [0.6, 400],
  goal: [0.55, 600], build: [0.8, 500], sleep: [0.6, 800], eat: [0.6, 200], cook: [0.6, 200], meal: [0.6, 500], arrive: [0.65, 500], dog: [0.6, 250],
  error: [0.45, 250], place: [0.6, 70], blip: [0.14, 45]
};
var DUCKS = { goal: 1, build: 1, sleep: 1, meal: 1, arrive: 1, heart: 1 };

try {
  var savedVol = JSON.parse(localStorage.getItem('aftergreen-audio') || 'null');
  if (savedVol) { audioVol.music = clamp(+savedVol.music || 0, 0, 1); audioVol.sfx = clamp(+savedVol.sfx || 0, 0, 1); }
} catch (e) {}

function loadSfxPack() {
  if (!window.fetch) return;
  fetch('sfx.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { sfxPacked = j; decodeSfx(); }).catch(function () {});
}
function decodeSfx() {
  if (!AC || !sfxPacked) return;
  var pack = sfxPacked;
  sfxPacked = null;
  Object.keys(pack).forEach(function (k) {
    sfxBuf[k] = [];
    pack[k].forEach(function (b64) {
      var bin = atob(b64), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      AC.decodeAudioData(bytes.buffer, function (buf) { sfxBuf[k].push(buf); }, function () {});
    });
  });
}
function audioInit() {
  if (AC) { if (AC.state === 'suspended' && !document.hidden) AC.resume(); return; }
  var Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return;
  try {
    AC = new Ctor();
    outGain = AC.createGain(); outGain.connect(AC.destination);
    sfxGain = AC.createGain(); sfxGain.connect(outGain);
    duckGain = AC.createGain(); duckGain.connect(outGain);
    musicGain = AC.createGain(); musicGain.connect(duckGain);
    applyVol();
    decodeSfx();
  } catch (e) { AC = null; }
}
function applyVol() {
  if (!AC) return;
  musicGain.gain.value = audioVol.music * audioVol.music;
  sfxGain.gain.value = audioVol.sfx * audioVol.sfx;
}
function setVol(k, v) {
  audioVol[k] = v;
  applyVol();
  if (k === 'music' && musicEl) { if (v <= 0) musicEl.pause(); else if (musicId && !musicEl.ended) musicEl.play().catch(function () {}); }
  try { localStorage.setItem('aftergreen-audio', JSON.stringify(audioVol)); } catch (e) {}
}
function sfx(kind, o) {
  if (!AC || audioVol.sfx <= 0) return;
  var list = sfxBuf[kind], mix = SFX_MIX[kind] || [0.6, 80];
  if (!list || !list.length) return;
  var now = Date.now();
  if (sfxLast[kind] && now - sfxLast[kind] < mix[1]) return;
  sfxLast[kind] = now;
  var src = AC.createBufferSource(), g = AC.createGain();
  src.buffer = list[Math.floor(Math.random() * list.length)];
  src.playbackRate.value = (o && o.rate ? o.rate : 1) * (kind === 'goal' || kind === 'build' || kind === 'heart' || kind === 'sleep' || kind === 'gift' ? 1 : 0.94 + Math.random() * 0.12);
  g.gain.value = mix[0] * (o && o.vol !== undefined ? o.vol : 1);
  src.connect(g); g.connect(sfxGain);
  src.start();
  sfxPlayed++;
  if (DUCKS[kind]) {
    var t = AC.currentTime;
    duckGain.gain.cancelScheduledValues(t);
    duckGain.gain.setValueAtTime(duckGain.gain.value, t);
    duckGain.gain.linearRampToValueAtTime(0.4, t + 0.15);
    duckGain.gain.linearRampToValueAtTime(1, t + 2.2);
  }
}

/* ---------- music ---------- */
function musicPool() {
  if (!G || G.demo) return ['title'];
  if (R) return ['ruins'];
  if (G.min > 800) return ['night'];
  if (Z === 'district') return G.green < 40 ? ['dust', 'title'] : ['green', 'dust'];
  if (G.ev && G.ev.due && G.ev.dueDay <= G.day && G.min >= 690 && Z === 'street') return ['home'];
  if (G.green < 7) return ['dust', 'title'];
  if (G.green < 20) return ['green', 'dust'];
  return ['home', 'green'];
}
function playTrack(id) {
  if (!musicEl || audioVol.music <= 0) return;
  musicId = id;
  recent.push(id); if (recent.length > 2) recent.shift();
  musicEl.src = 'music/' + id + '.mp3';
  musicEl.volume = 1;
  musicFade = 0;
  if (AC) { musicGain.gain.cancelScheduledValues(AC.currentTime); musicGain.gain.value = audioVol.music * audioVol.music; }
  var p = musicEl.play();
  if (p && p.then) p.then(function () { musicUnlocked = true; }, function () { if (musicId === id) { musicId = ''; musicWait = 2; } });
  else musicUnlocked = true;
}
function startMusic() {
  audioInit();
  if (!musicStarted) {
    musicStarted = true;
    try {
      musicEl = new Audio();
      musicEl.preload = 'auto';
      if (AC) AC.createMediaElementSource(musicEl).connect(musicGain);
      musicEl.addEventListener('ended', function () { musicId = ''; musicWait = R ? 4 : 14 + Math.random() * 22; });
      musicEl.addEventListener('error', function () { musicId = ''; musicWait = 60; });
    } catch (e) { musicEl = null; }
  }
  if (musicEl && !musicId) playTrack(musicPool()[0]);
}
/* iPhones only let sound start from inside a finished tap, so try there until a piece has played once */
function audioUnlock() {
  audioInit();
  if (!musicStarted) { if (G && G.demo) startMusic(); }
  else if (!musicUnlocked && musicEl && audioVol.music > 0) playTrack(musicPool()[0]);
}
function nextTrack() {
  var pool = musicPool(), all = Object.keys(TRACKS);
  var i = all.indexOf(musicId);
  var pickId = pool.filter(function (p) { return p !== musicId; })[0] || all[(i + 1) % all.length];
  playTrack(pickId);
}
function nowPlaying() { return musicId ? TRACKS[musicId] : ''; }
function updateAudio(dt) {
  if (!musicStarted || !musicEl || audioVol.music <= 0 || document.hidden) return;
  var pool = musicPool();
  if (musicId) {
    var mustChange = (R && musicId !== 'ruins') || (!R && musicId === 'ruins') || (G && !G.demo && !R && G.min > 800 && musicId !== 'night') || (G && !G.demo && !R && G.min < 700 && musicId === 'night');
    if (mustChange || musicFade > 0) {
      musicFade += dt;
      var k = Math.max(0, 1 - musicFade / 1.4);
      if (AC) musicGain.gain.value = audioVol.music * audioVol.music * k; else musicEl.volume = k;
      if (musicFade >= 1.4) { musicEl.pause(); musicId = ''; musicWait = 0.4; musicFade = 0; }
    }
    return;
  }
  musicWait -= dt;
  if (musicWait > 0) return;
  var choices = pool.filter(function (p) { return recent[recent.length - 1] !== p; });
  playTrack(anyOf(choices.length ? choices : pool));
}
function audioHidden(hidden) {
  if (hidden) { if (musicEl) musicEl.pause(); if (AC && AC.state === 'running') AC.suspend(); }
  else { if (AC) AC.resume(); if (musicEl && musicId && audioVol.music > 0 && !musicEl.ended) musicEl.play().catch(function () {}); }
}
