/* scene: how a conversation plays. Line markup, typing with beats, living portraits, the speaker's emote, framing the camera.
   Markup in any line:  |  holds a beat,  [sad]  changes the face from that point,  *word*  leans on a word. */
var MOODS = { neutral: 1, happy: 1, sad: 1, think: 1, blush: 1, surprised: 1 };
var VOICE = { juniper: 1.08, cal: 0.84, nettie: 0.94, theo: 0.78, odette: 0.9, ines: 1.16, you: 1, hollis: 0.86 };
var face = { look: null, who: '', mood: 'neutral', t: 0, blinkAt: 2, blink: 0, mouth: 0, shake: 0 };

function parseLine(s) {
  var out = { ch: [], em: [], ev: {}, lastMood: null }, em = false, i = 0;
  function evAt(k, e) { (out.ev[k] = out.ev[k] || []).push(e); }
  while (i < s.length) {
    var c = s.charAt(i);
    if (c === '|') { evAt(out.ch.length, { pause: 0.42 }); i++; continue; }
    if (c === '*') { em = !em; i++; continue; }
    if (c === '[') {
      var j = s.indexOf(']', i), m = j > 0 ? s.slice(i + 1, j) : '';
      if (MOODS[m]) { evAt(out.ch.length, { mood: m }); out.lastMood = m; i = j + 1; while (s.charAt(i) === ' ' && out.ch.length && out.ch[out.ch.length - 1] === ' ') i++; continue; }
    }
    out.ch.push(c); out.em.push(em); i++;
  }
  return out;
}
/* the text so far, with leaned-on words in their own span */
function renderTyped(box, P, n) {
  box.textContent = '';
  var run = '', em = null;
  for (var i = 0; i < n; i++) {
    if (P.em[i] !== em && run) { box.appendChild(em ? el('em', null, run) : document.createTextNode(run)); run = ''; }
    em = P.em[i]; run += P.ch[i];
  }
  if (run) box.appendChild(em ? el('em', null, run) : document.createTextNode(run));
}
/* pauses that come from the words themselves */
function punctPause(P, k) {
  var c = P.ch[k], next = P.ch[k + 1];
  if (c === '.' && next === '.') return 0.12;
  if ((c === '.' || c === '!' || c === '?') && (next === undefined || next === ' ' || next === '"')) return 0.24;
  if (c === ',' || c === ';' || c === ':') return 0.1;
  if (c === '-' && next === ' ') return 0.12;
  return 0;
}
function setFace(look, who, mood) {
  var changed = face.look !== look || face.who !== who;
  var moodChange = mood !== face.mood || changed;
  face.look = look; face.who = who;
  if (moodChange) { face.mood = mood; face.t = 0; popFace(mood); }
}
function popFace(mood) {
  var pv = $('portrait');
  pv.classList.remove('pop-happy', 'pop-surprised', 'pop-sad', 'pop-blush');
  if (reduceMotion || !{ happy: 1, surprised: 1, sad: 1, blush: 1 }[mood]) return;
  void pv.offsetWidth;
  pv.classList.add('pop-' + mood);
}
/* every frame while a line is up: blink, talk, and the mood's little extra */
function drawFace(dt, talking) {
  if (!face.look) return;
  face.t += dt; face.blinkAt -= dt;
  if (face.blinkAt <= 0) { face.blink = 0.13; face.blinkAt = 2.2 + Math.random() * 3; }
  if (face.blink > 0) face.blink -= dt;
  var g = $('portrait').getContext('2d'), L = face.look, m = face.mood, t = face.t;
  g.clearRect(0, 0, 64, 64);
  g.drawImage(portrait(L, face.who, m), 0, 0);
  var skin = L.skin, sd = tint(skin, -0.14);
  /* blink: lids down for a moment (happy eyes are already shut) */
  if (face.blink > 0 && m !== 'happy') {
    g.fillStyle = skin; g.fillRect(23, 26, 6, 7); g.fillRect(36, 26, 6, 7);
    g.fillStyle = '#2a1d17'; g.fillRect(23, 30, 6, 1); g.fillRect(36, 30, 6, 1);
  }
  /* mouth moves with the words */
  if (talking && face.mouth) {
    g.fillStyle = L.beard ? sd : skin; g.fillRect(26, 38, 12, 6);
    g.fillStyle = '#8f4b3e'; g.fillRect(28, 39, 8, 1); g.fillRect(28, 43, 8, 1);
    g.fillStyle = '#4a1e18'; g.fillRect(28, 40, 8, face.mouth > 1 ? 3 : 2);
    g.fillStyle = '#f1e8de'; g.fillRect(29, 40, 6, 1);
  }
  if (m === 'sad') {
    /* a tear, now and then */
    var q = (t % 2.6) / 2.6;
    if (q < 0.7) { g.fillStyle = 'rgba(170,215,255,' + (0.9 - q).toFixed(2) + ')'; g.fillRect(26, Math.round(33 + q * 14), 2, 3); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(26, Math.round(33 + q * 14), 1, 1); }
  } else if (m === 'blush') {
    g.fillStyle = 'rgba(232,92,92,' + (0.18 + 0.16 * Math.sin(t * 3)).toFixed(2) + ')'; g.fillRect(19, 34, 8, 4); g.fillRect(37, 34, 8, 4);
  } else if (m === 'think') {
    for (var k = 0; k < 3; k++) if ((t * 2.2) % 4 > k + 0.4) { g.fillStyle = '#ede7d7'; g.fillRect(49 + k * 5, 9 - k * 2, 3, 3); }
  } else if (m === 'surprised' && t < 0.9) {
    var y = Math.round(4 - Math.max(0, 0.25 - t) * 16);
    g.fillStyle = '#1e1713'; g.fillRect(52, y, 6, 14); g.fillStyle = '#f2b447'; g.fillRect(53, y + 1, 4, 8); g.fillRect(53, y + 10, 4, 3);
  } else if (m === 'happy' && t < 1.2) {
    [[8, 10], [55, 16], [50, 6]].forEach(function (s, k) { if (Math.floor(t * 8 + k * 2) % 3) { g.fillStyle = '#fff3c4'; g.fillRect(s[0], s[1] - 1, 1, 3); g.fillRect(s[0] - 1, s[1], 3, 1); } });
  }
}

/* ---------- in the world: frame the two of you, turn to face each other ---------- */
var sceneCam = null;
function sceneStart(who) {
  if (R || !G || G.demo || sceneCam) return;
  var n = PEOPLE[who] && npcHere(who) ? G.npc[who] : null;
  if (!n) { var v = visitorsHere().filter(function (q) { return q.id === who; })[0]; n = v || null; }
  if (!n) return;
  sceneCam = { prev: cam.focus, who: who };
  G.dir = dirOf(n.x - G.px, n.y - G.py);
  n.dir = dirOf(G.px - n.x, G.py - n.y);
  /* sit the pair in the open part of the screen, above the dialog */
  var lift = VH * 0.2 * DPR / cam.k;
  cam.focus = [(n.x + G.px) / 2, (n.y + G.py) / 2 - 14 + lift];
  cam.free = false;
}
function sceneEnd() {
  if (!sceneCam) return;
  cam.focus = sceneCam.prev || null;
  sceneCam = null;
}
/* a small sign over the speaker's head for how they feel right now */
function drawEmote(x, y, mood, t) {
  if (!mood || mood === 'neutral') return;
  var by = Math.round(y + Math.sin(t * 3) * 1.5);
  ctx.fillStyle = '#1e1713'; ctx.fillRect(x - 8, by - 8, 16, 15); ctx.fillRect(x - 2, by + 7, 4, 2);
  ctx.fillStyle = '#ede7d7'; ctx.fillRect(x - 7, by - 7, 14, 13); ctx.fillRect(x - 1, by + 6, 2, 2);
  if (mood === 'blush') { ctx.fillStyle = '#e0587a'; ctx.fillRect(x - 5, by - 4, 4, 3); ctx.fillRect(x + 1, by - 4, 4, 3); ctx.fillRect(x - 4, by - 1, 8, 2); ctx.fillRect(x - 2, by + 1, 4, 2); }
  else if (mood === 'sad') { ctx.fillStyle = '#5a9ad0'; ctx.fillRect(x - 1, by - 5, 2, 2); ctx.fillRect(x - 2, by - 3, 4, 3); ctx.fillRect(x - 3, by, 6, 3); }
  else if (mood === 'surprised') { ctx.fillStyle = '#c8473a'; ctx.fillRect(x - 1, by - 5, 3, 6); ctx.fillRect(x - 1, by + 2, 3, 2); }
  else if (mood === 'think') { ctx.fillStyle = '#5a5048'; for (var k = 0; k < 3; k++) if ((t * 2) % 4 > k) ctx.fillRect(x - 5 + k * 4, by, 2, 2); }
  else if (mood === 'happy') { ctx.fillStyle = '#4f7a3a'; ctx.fillRect(x - 3, by + 1, 3, 3); ctx.fillRect(x - 1, by - 5, 1, 7); ctx.fillRect(x, by - 5, 3, 1); ctx.fillRect(x + 2, by - 4, 1, 2); }
}
function speakerMood(id) { return dlg.open && face.who === id ? face.mood : null; }
