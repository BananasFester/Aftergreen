/* map: Walt's hand-drawn valley map, what you have seen of each place, his hidden spots, and walking to a place from the map */

/* ---------- Walt's spots ---------- */
/* each is a small struct in its place; the last one only shows once the other five are found */
var MARKS = [
  { id: 'stone', z: 'home', x: 11, y: 43, n: 'Flat stone', hint: 'flat stone, south side of the pond. look under it.',
    title: 'Under the flat stone', gift: [['s_bean', 4]],
    text: 'Names scratched into the top, worn soft: a family who farmed here once. Underneath, a twist of wax paper. Bean seeds, dry and whole, and a pencil note: "For whoever comes next. They still sprout. I checked. W."' },
  { id: 'chalk', z: 'street', x: 34, y: 23, w: 2, n: 'Chalk on the pavement', hint: "the diner on Harlow. kids drew out front. bet it's still there.",
    title: 'Chalk by the diner', gift: [['coffee', 1]],
    text: 'A hopscotch grid and a sun with a face, sheltered where the rain never reached. Somebody has gone over the lines since. Not long ago. Beside it, small and careful: "W. WAS HERE. SO WERE WE." A coffee tin is tucked under a loose brick.' },
  { id: 'mural', z: 'district', x: 29, y: 5, w: 2, n: 'Sooty wall', hint: "wall beside the theater. under the soot is what this town looked like.",
    title: 'The painted wall', gift: [],
    text: 'You rub the soot off with your sleeve. Underneath is paint: this valley green to the ridges, a street full of people, a pear tree heavy with fruit. Signed small in the corner: "Walt and Net. The summer it was finished."' },
  { id: 'oak', z: 'creek', x: 6, y: 36, n: 'Old oak', hint: 'one oak by the deep pool, over the water, never died. count the notches.',
    title: 'The old oak', gift: [['fieldbook', 1]],
    text: "The only living tree in these woods. Notches climb the trunk, a kid's height year by year, every one dated, up to about your shoulder. Higher, in a steadier hand, someone carved a small heart. A field guide is wrapped in oilcloth between the roots." },
  { id: 'tin', z: 'post', x: 6, y: 23, n: 'Loose earth', hint: "X under the welcome sign. dig. (it's not treasure. or it is.)", dig: 4,
    title: 'Under the welcome sign', gift: [['musicbox', 1], ['photo', 1]],
    text: "The earth is loose. A coffee can, sealed with wax. Inside: a music box, a photograph of two people laughing on this same highway, and a stack of letters, all to \"Net\". You put the letters back. They aren't yours." },
  { id: 'cache', z: 'home', x: 23, y: 11, n: 'Stone cairn', hint: 'found them all? then come home. foot of the tower.', last: true,
    title: "Walt's last note", gift: [['s_moon', 6], ['s_potato', 4]],
    text: "A jar packed in straw at the foot of the tower: seeds, sorted and labeled in the map's hand, and a folded note. \"If you've walked to every one of these, you know this valley the way I did. It's worth the trouble. It always was. Plant these. And if Net's still around, look in on her. Walt.\"" }
];
var MARK_BY = {};
MARKS.forEach(function (m) {
  MARK_BY[m.id] = m;
  var s = { id: 'mk_' + m.id, kind: 'mark', mark: m.id, x: m.x, y: m.y, w: m.w || 1, h: 1, n: m.n };
  if (m.last) s.show = function () { return marksFound() >= MARKS.length - 1; };
  ZONES[m.z].structs.push(s);
});
function marksFound() { return G && G.marks ? MARKS.filter(function (m) { return G.marks[m.id]; }).length : 0; }
function markHere(id) { return !!(G && G.marks && G.marks[id]); }
/* older saves may have junk or a crop where a spot now sits */
function clearMarkTiles() {
  MARKS.forEach(function (m) {
    var st = G.zones[m.z], w = ZONES[m.z].w;
    if (!st) return;
    for (var x = m.x; x < m.x + (m.w || 1); x++) { var i = m.y * w + x; delete st.objs[i]; delete st.plots[i]; delete st.decor[i]; }
  });
}
function findMark(s) {
  var m = MARK_BY[s.mark];
  if (markHere(m.id)) { toast(m.id === 'mural' ? 'Walt and Net, the summer it was finished.' : m.id === 'oak' ? 'Still alive. Still notched.' : m.id === 'chalk' ? 'Somebody keeps the lines fresh.' : 'You found this one already. It is on your map.'); return; }
  if (m.dig && !spend(m.dig)) return;
  G.marks[m.id] = G.day;
  sfx(m.dig ? 'hoe' : 'tick');
  puff((s.x + (s.w - 1) / 2 + 0.5) * TS, (s.y + 0.6) * TS, '#c9b48a', 8, 40);
  showCard({ title: m.title, text: m.text, list: m.gift.length ? m.gift.map(function (g) { return '+' + g[1] + ' ' + ITEMS[g[0]].n; }) : null, buttons: [['Keep going', function () {
    m.gift.forEach(function (g) { give(g[0], g[1]); });
    updateToolbar();
    var left = MARKS.length - marksFound();
    if (m.last) { toast('Every spot on the map, found.'); if (G.npc.nettie.here) addPts('nettie', 40); }
    else if (left === 1) toast('One more note on the map just appeared. Look near home.');
    else toast(left - 1 + ' of Walt\'s spots left on the map.');
    if (marksFound() >= MARKS.length - 1) { refreshSolid(); markAllDirty(); }
  }, 'go']] });
  saveGame();
}

/* ---------- art for the spots ---------- */
function markSprite(s) {
  var found = markHere(s.mark), key = 'mark:' + s.mark + ':' + (found ? 1 : 0);
  var D = {
    stone: [40, 24, function (p) {
      if (found) { p.e(13, 17, 9, 4, '#3a2c22'); p.e(28, 13, 10, 6, '#8d877d'); p.e(28, 12, 8, 4, '#a39c90'); p.l(23, 11, 33, 12, '#6d675e', 1); }
      else { p.e(20, 15, 16, 7, '#8d877d'); p.e(20, 13, 14, 5, '#a39c90'); p.l(12, 13, 18, 12, '#6d675e', 1); p.l(21, 14, 28, 13, '#6d675e', 1); }
    }],
    chalk: [68, 28, function (p) {
      p.r(2, 4, 64, 22, '#9a948a'); p.r(4, 6, 60, 18, '#aaa398');
      [[8, 8], [8, 15], [16, 11], [24, 8], [24, 15], [32, 11]].forEach(function (q) { p.r(q[0], q[1], 7, 1, '#f2efe6'); p.r(q[0], q[1] + 6, 7, 1, '#f2efe6'); p.r(q[0], q[1], 1, 6, '#f2efe6'); p.r(q[0] + 6, q[1], 1, 7, '#f2efe6'); });
      p.e(51, 15, 6, 6, '#f2c84a'); p.e(51, 15, 4, 4, '#aaa398'); p.p(49, 14, '#f2c84a'); p.p(53, 14, '#f2c84a'); p.r(49, 17, 5, 1, '#f2c84a');
      for (var a = 0; a < 8; a++) p.p(51 + Math.round(Math.cos(a * 0.785) * 9), 15 + Math.round(Math.sin(a * 0.785) * 8), '#f2c84a');
      p.r(10, 21, 3, 2, '#e88aa8'); p.r(36, 20, 4, 2, '#8ac4e8');
    }],
    mural: [68, 70, function (p) {
      p.r(2, 6, 64, 62, '#7a4a3a');
      for (var y = 6; y < 68; y += 6) for (var x = (y % 12 ? 2 : 8); x < 66; x += 12) p.r(x, y, 1, 6, '#5a362a');
      for (var y2 = 12; y2 < 68; y2 += 6) p.r(2, y2, 64, 1, '#5a362a');
      p.r(0, 2, 68, 5, '#5a5048'); p.r(10, 0, 14, 3, '#5a5048');
      if (found) {
        p.r(6, 12, 56, 50, '#8fb3c4'); p.e(20, 46, 22, 10, '#6e9a3c'); p.e(48, 48, 20, 9, '#7aa04a'); p.r(6, 50, 56, 12, '#86a35a');
        p.e(46, 22, 5, 5, '#f2c84a'); p.r(16, 34, 2, 12, '#6a4a2c'); p.e(17, 31, 7, 6, '#4f8a3a'); [[14, 29], [20, 32], [17, 34]].forEach(function (q) { p.p(q[0], q[1], '#f2d27a'); });
        [[28, 52, '#c8473a'], [34, 53, '#3f5f8a'], [40, 52, '#f2b447'], [46, 53, '#7a4f86']].forEach(function (q) { p.r(q[0], q[1], 3, 6, q[2]); p.e(q[0] + 1, q[1] - 2, 1, 1, '#e0ac86'); });
      } else {
        p.r(6, 12, 56, 50, '#3a332e'); p.e(22, 44, 10, 5, '#4a5a3a'); p.e(46, 24, 4, 3, '#5a5236'); p.r(30, 50, 12, 3, '#4a3a36');
      }
    }],
    oak: [72, 104, function (p) {
      p.r(31, 54, 10, 48, '#5a3a24'); p.r(33, 54, 3, 48, '#6e4a30'); p.l(36, 60, 20, 44, '#5a3a24', 4); p.l(36, 64, 54, 46, '#5a3a24', 4);
      p.e(36, 30, 30, 24, '#3f6e2a'); p.e(24, 38, 16, 12, '#4b7e32'); p.e(50, 36, 16, 13, '#4b7e32'); p.e(36, 22, 18, 14, '#5c8f3a');
      [[28, 20], [44, 26], [22, 36], [50, 40], [36, 14]].forEach(function (q) { p.p(q[0], q[1], '#8cc157'); });
      for (var n = 0; n < 6; n++) p.r(37, 96 - n * 6, 4, 1, '#c49060');
      p.e(39, 62, 2, 2, '#c49060');
      p.e(20, 100, 6, 2, '#5a3a24'); p.e(52, 100, 6, 2, '#5a3a24');
    }],
    tin: [36, 30, function (p) {
      if (found) { p.e(18, 22, 13, 6, '#3a2c22'); p.e(18, 21, 9, 4, '#2a201a'); p.r(25, 10, 8, 10, '#6c4a2e'); p.r(25, 9, 8, 2, '#8d969a'); p.e(6, 23, 5, 3, '#6e5034'); }
      else { p.e(18, 22, 14, 6, '#6e5034'); p.e(16, 20, 10, 4, '#7e6040'); p.r(17, 4, 2, 18, '#8a6440'); p.l(12, 6, 24, 14, '#c8473a', 2); p.l(24, 6, 12, 14, '#c8473a', 2); }
    }],
    cache: [36, 30, function (p) {
      if (found) { p.e(10, 24, 7, 4, '#8d877d'); p.e(26, 24, 7, 4, '#7d776d'); p.e(18, 26, 6, 3, '#3a2c22'); }
      else { p.e(18, 25, 13, 5, '#7d776d'); p.e(18, 18, 10, 5, '#8d877d'); p.e(18, 12, 7, 4, '#a39c90'); p.e(18, 7, 4, 3, '#b5aea2'); }
    }]
  }[s.mark];
  return cached(key, D[0], D[1], D[2]);
}

/* ---------- what you have seen of each place ---------- */
var MAP_CELL = 4, maskCache = {};
function mapMask(z) {
  var zz = ZONES[z], cw = Math.ceil(zz.w / MAP_CELL), ch = Math.ceil(zz.h / MAP_CELL), n = cw * ch;
  var c = maskCache[z];
  if (c && c.save === G.mapSeen) return c;
  var a = new Uint8Array(n), s = (G.mapSeen && G.mapSeen[z]) || '';
  /* Walt drew the homestead in full: it was his */
  for (var i = 0; i < n; i++) a[i] = z === 'home' || s.charAt(i) === '1' ? 1 : 0;
  c = maskCache[z] = { a: a, cw: cw, ch: ch, save: G.mapSeen };
  return c;
}
function exploreTick() {
  if (R || !G || G.demo || ZONE.indoor || Z === 'home' || !G.mapSeen) return;
  var m = mapMask(Z), cell = MAP_CELL * TS, vw = cvs.width / cam.k, vh = cvs.height / cam.k, changed = false;
  var x0 = clamp(Math.floor(cam.x / cell), 0, m.cw - 1), x1 = clamp(Math.floor((cam.x + vw) / cell), 0, m.cw - 1);
  var y0 = clamp(Math.floor(cam.y / cell), 0, m.ch - 1), y1 = clamp(Math.floor((cam.y + vh) / cell), 0, m.ch - 1);
  for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) { var i = y * m.cw + x; if (!m.a[i]) { m.a[i] = 1; changed = true; } }
  if (changed) { var s = ''; for (var k = 0; k < m.a.length; k++) s += m.a[k] ? '1' : '0'; G.mapSeen[Z] = s; }
}
function seenShare(z) {
  if (!G.seenZone[z]) return 0;
  var m = mapMask(z), n = 0;
  for (var i = 0; i < m.a.length; i++) n += m.a[i];
  return Math.round(n / m.a.length * 100);
}

/* ---------- walking to a place ---------- */
var travel = null;
function startTravel(to) {
  if (R || Z === to) return;
  travel = { to: to, spot: '', tries: 0 };
  showHint('Heading to ' + zoneLabel(to));
}
function stopTravel() { travel = null; }
function travelStep() {
  if (!travel || fading || R) return;
  if (Z === travel.to) { toast("You're at " + zoneLabel(travel.to) + '.'); travel = null; return; }
  if (queue.length || P.path.length || P.act) return;
  var pt = playerTile(), spot = Z + ':' + pt[0] + ',' + pt[1];
  /* standing on the way out: updatePlayer takes it next frame */
  if (exitAt[idx(pt[0], pt[1])]) { if (!takeExit()) travel = null; return; }
  /* only a walk that went nowhere counts against us */
  if (travel.spot === spot) travel.tries++; else { travel.spot = spot; travel.tries = 0; }
  var hop = nextHop(Z, travel.to), l = hop ? linkTo(Z, hop) : null;
  if (!l || !l.edge || travel.tries > 2) { toast("Can't find a clear way. Tap the road to walk there."); travel = null; return; }
  queue.push({ kind: 'walk', tx: l.at[0], ty: l.at[1] });
}

/* ---------- Nettie knows the hand ---------- */
function mapTick() {
  if (G.flags.waltNet || marksFound() < 2 || !npcHere('nettie') || queue.length || P.path.length || P.act || travel) return;
  G.flags.waltNet = 1;
  runDialog('nettie', [
    S("Hold on. Where'd you get that map? Let me see it.", 'think'),
    S("That's Walt's hand. He drew it the year everything went quiet. Said if he could get the whole valley on one page, it'd feel small enough to fix.", 'sad'),
    Y('He left notes. Things to find.'),
    S("Course he did. That man couldn't walk past a rock without wondering what was under it.", 'happy'),
    S("Keep it. Finish it. He'd like somebody to.")
  ], function () { addPts('nettie', 30); });
}

/* ---------- the map sheet ---------- */
var MAP_PLACES = ['home', 'district', 'street', 'creek', 'post'];
var MAP_GAP = 9;
/* lay the places out the way the roads join them */
function mapLayout() {
  var L = { home: [0, 0] }, H = ZONES.home;
  function join(z) {
    var out = linkTo('home', z), back = linkTo(z, 'home'), o = out.at, b = back.at, zz = ZONES[z];
    if (out.side === 'n') return [o[0] - b[0], -MAP_GAP - zz.h];
    if (out.side === 's') return [o[0] - b[0], H.h + MAP_GAP];
    if (out.side === 'e') return [H.w + MAP_GAP, o[1] - b[1]];
    return [-MAP_GAP - zz.w, o[1] - b[1]];
  }
  ['district', 'street', 'creek', 'post'].forEach(function (z) { L[z] = join(z); });
  var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  MAP_PLACES.forEach(function (z) { x0 = Math.min(x0, L[z][0]); y0 = Math.min(y0, L[z][1]); x1 = Math.max(x1, L[z][0] + ZONES[z].w); y1 = Math.max(y1, L[z][1] + ZONES[z].h); });
  MAP_PLACES.forEach(function (z) { L[z] = [L[z][0] - x0 + 4, L[z][1] - y0 + 4]; });
  L.W = x1 - x0 + 8; L.H = y1 - y0 + 8;
  return L;
}
var ROAD_NAMES = { district: 'North road', street: 'East lane', creek: 'West path', post: 'South highway' };
var WALT_GUESS = {
  district: 'old town. still standing?',
  street: 'Harlow St. houses. people, once',
  creek: 'water! if it still runs',
  post: 'the post. Odette might hold out'
};
var PAPER = '#e2d3ad', INK = '#3a2c22', PENCIL = '#8a5a3a';
function soilInk(t) { return t < 30 ? [128, 160, 84] : t < 58 ? [168, 160, 104] : [178, 150, 108]; }
function terrainInk(code, tox) {
  return code === 1 ? [110, 100, 90] : code === 2 ? [92, 140, 166] : code === 3 ? [120, 104, 86] : code === 6 ? [196, 176, 134] :
    code === 7 ? [138, 100, 64] : code === 8 ? [160, 154, 144] : soilInk(tox);
}
function placeImage(z) {
  var zz = ZONES[z], geo = zoneGeo(z), tox = z === 'home' ? G.zones.home.tox : zoneTox(z);
  var cv = mkCanvas(zz.w, zz.h), g = cv.getContext('2d'), im = g.createImageData(zz.w, zz.h), m = mapMask(z);
  for (var y = 0; y < zz.h; y++) for (var x = 0; x < zz.w; x++) {
    var i = y * zz.w + x, o = i * 4, c;
    if (!m.a[Math.floor(y / MAP_CELL) * m.cw + Math.floor(x / MAP_CELL)]) c = [226, 211, 173];
    else c = terrainInk(geo.terrain[i], tox[i]);
    im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  /* houses and buildings, where you've seen them */
  zz.structs.forEach(function (s) {
    if (s.kind === 'mark' || s.walk || !structShownIn(z, s)) return;
    if (!m.a[Math.floor((s.y + s.h - 1) / MAP_CELL) * m.cw + Math.floor(s.x / MAP_CELL)]) return;
    g.fillStyle = s.look ? s.look.roof : s.kind === 'shell' ? '#5a5048' : '#4a3c30';
    g.fillRect(s.x, s.y, s.w, s.h);
  });
  return cv;
}
function structShownIn(z, s) { return s.show ? !!s.show() : !s.need || !!G.built[s.need]; }
/* where you, or anyone, is: rooms count as their house's door */
function onMapAt(zone, x, y) {
  var zz = ZONES[zone];
  if (zz && zz.indoor) { var out = zz.links[0].to, door = linkTo(out, zone); return door ? { z: out, x: door.at[0] + 0.5, y: door.at[1] + 0.5 } : null; }
  return { z: zone, x: x, y: y };
}
var mapSel = null;
function openMap() {
  if (!G || G.demo) return;
  mapSel = mapSel || (ZONES[Z].indoor ? ZONES[Z].links[0].to : Z);
  openSheet('Map', function (b) {
    if (!G.seen.map) { G.seen.map = 1; b.appendChild(el('p', 'muted', 'Tucked behind a loose board in the shack: a map of the valley in pencil, signed W. The homestead is drawn with care. The rest is guesses and question marks.')); }
    var L = mapLayout(), wcss = Math.min(b.clientWidth || 360, 560), k = wcss / L.W, hcss = Math.round(L.H * k);
    var cv = mkCanvas(Math.round(wcss * DPR), Math.round(hcss * DPR));
    cv.id = 'mapcv'; cv.style.width = wcss + 'px'; cv.style.height = hcss + 'px';
    drawMap(cv.getContext('2d'), L, k * DPR);
    cv.addEventListener('click', function (e) {
      var r = cv.getBoundingClientRect(), tx = (e.clientX - r.left) / k, ty = (e.clientY - r.top) / k;
      MAP_PLACES.forEach(function (z) { var o = L[z]; if (tx >= o[0] - 3 && tx < o[0] + ZONES[z].w + 3 && ty >= o[1] - 3 && ty < o[1] + ZONES[z].h + 3) mapSel = z; });
      renderSheet();
    });
    b.appendChild(cv);
    mapPanel(b);
    mapNotes(b);
  });
}
function mapPanel(b) {
  var z = mapSel, seen = G.seenZone[z], here = onMapAt(Z, 0, 0), at = here && here.z === z;
  var name = seen ? zoneLabel(z) : ROAD_NAMES[z] ? 'Off the ' + ROAD_NAMES[z].toLowerCase() : zoneLabel(z);
  var sub = !seen ? 'You haven\'t been. Walt wrote: "' + WALT_GUESS[z] + '"' :
    z === 'home' ? 'Your land. Roads leave it on every side.' : seenShare(z) + '% of it on your map. Walk around to fill in the rest.';
  var who = PIDS.filter(function (id) { var n = G.npc[id], o = n.here && onMapAt(n.zone, 0, 0); return o && o.z === z; }).map(function (id) { return PEOPLE[id].n; });
  if (seen && who.length) sub += ' ' + who.join(', ') + (who.length > 1 ? ' are' : ' is') + ' here now.';
  var go = at ? null : R ? null : btn(seen ? 'Head there' : 'Go and see', 'go', function () { closeSheet(); startTravel(z); });
  var r = row(null, name + (at ? '  (you are here)' : ''), sub, go);
  r.classList.add('mapsel');
  b.appendChild(r);
}
function mapNotes(b) {
  b.appendChild(el('h3', 'sec', G.flags.waltNet ? "Walt's notes" : 'Notes in the margin, signed W.'));
  MARKS.forEach(function (m) {
    if (m.last && marksFound() < MARKS.length - 1) return;
    var got = markHere(m.id), r = row(null, got ? m.title : '"' + m.hint + '"', got ? 'Found on day ' + G.marks[m.id] + '.' : G.seenZone[m.z] ? zoneLabel(m.z) + '. Not found yet.' : 'Somewhere you haven\'t been.');
    if (!got) r.classList.add('hint');
    b.appendChild(r);
  });
  b.appendChild(el('p', 'muted', 'Tap a place to pick it. Shaded parts are places you have not seen yet.'));
}
function drawMap(g, L, s) {
  var W = L.W * s, H = L.H * s, i;
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  /* paper grain and folds */
  for (i = 0; i < 900; i++) { g.fillStyle = 'rgba(120,90,50,' + (0.03 + hash2(i, 7, 1) * 0.05) + ')'; g.fillRect(hash2(i, 1, 9) * W, hash2(i, 2, 9) * H, s * 0.8, s * 0.8); }
  g.fillStyle = 'rgba(90,60,30,.10)'; g.fillRect(W / 2 - s * 0.3, 0, s * 0.6, H); g.fillRect(0, H / 2 - s * 0.3, W, s * 0.6);
  var hatch = mkCanvas(Math.max(4, Math.round(s * 3)), Math.max(4, Math.round(s * 3))), hg = hatch.getContext('2d');
  hg.strokeStyle = 'rgba(138,90,58,.35)'; hg.lineWidth = Math.max(1, s * 0.35); hg.beginPath(); hg.moveTo(0, hatch.height); hg.lineTo(hatch.width, 0); hg.stroke();
  var pat = g.createPattern(hatch, 'repeat');
  /* roads between places: Walt knew where they went */
  g.lineCap = 'round';
  ['district', 'street', 'creek', 'post'].forEach(function (z) {
    var out = linkTo('home', z), back = linkTo(z, 'home'), a = L.home, c = L[z];
    var x0 = (a[0] + out.at[0] + 0.5) * s, y0 = (a[1] + out.at[1] + 0.5) * s, x1 = (c[0] + back.at[0] + 0.5) * s, y1 = (c[1] + back.at[1] + 0.5) * s;
    g.strokeStyle = '#6e6458'; g.lineWidth = s * 2.2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = PAPER; g.lineWidth = s * 0.4; g.setLineDash([s * 1.2, s * 1.2]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]);
  });
  MAP_PLACES.forEach(function (z) {
    var o = L[z], zz = ZONES[z], x = o[0] * s, y = o[1] * s, w = zz.w * s, h = zz.h * s;
    if (G.seenZone[z]) {
      g.imageSmoothingEnabled = false;
      g.drawImage(placeImage(z), x, y, w, h);
      /* shade what you haven't seen */
      var m = mapMask(z);
      g.fillStyle = pat;
      for (var cy = 0; cy < m.ch; cy++) for (var cx = 0; cx < m.cw; cx++) if (!m.a[cy * m.cw + cx]) g.fillRect(x + cx * MAP_CELL * s, y + cy * MAP_CELL * s, Math.min(MAP_CELL, zz.w - cx * MAP_CELL) * s, Math.min(MAP_CELL, zz.h - cy * MAP_CELL) * s);
      g.strokeStyle = INK; g.lineWidth = Math.max(1, s * 0.5); g.strokeRect(x, y, w, h);
      mapText(g, zoneLabel(z), x + s * 2, y + s * 4, s, INK, 'left', false, true);
    } else {
      /* Walt's guess: a wobbly outline, a sketch and a question mark */
      g.fillStyle = pat; wobbleRect(g, x, y, w, h, s, z); g.fill();
      g.strokeStyle = PENCIL; g.lineWidth = Math.max(1, s * 0.45); g.setLineDash([s * 2, s * 1.4]); wobbleRect(g, x, y, w, h, s, z); g.stroke(); g.setLineDash([]);
      sketch(g, z, x, y, w, h, s);
      /* keep his guess clear of his spot marks */
      var low = MARKS.some(function (m) { return m.z === z && m.y > zz.h / 2; }), qy = y + h * (low ? 0.3 : 0.55);
      g.fillStyle = PENCIL; g.font = 'bold ' + Math.round(s * 10) + 'px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('?', x + w / 2, qy);
      wrapText(g, WALT_GUESS[z], x + w / 2, qy + s * 8, w - s * 4, s, PENCIL);
    }
    if (z === mapSel) { g.strokeStyle = '#c8473a'; g.lineWidth = Math.max(2, s * 0.9); g.strokeRect(x - s * 1.5, y - s * 1.5, w + s * 3, h + s * 3); }
  });
  /* road names by the homestead's ways out: north and south in the open, east and west just inside */
  ['district', 'street', 'creek', 'post'].forEach(function (z) {
    var out = linkTo('home', z), a = L.home, ex = (a[0] + out.at[0] + 0.5) * s, ey = (a[1] + out.at[1] + 0.5) * s, d = s * 3.2;
    if (out.side === 'n') mapText(g, ROAD_NAMES[z] + ' \u2191', ex - s * 2, ey - MAP_GAP * s / 2, s, INK, 'right', true);
    else if (out.side === 's') mapText(g, ROAD_NAMES[z] + ' \u2193', ex - s * 2, ey + MAP_GAP * s / 2, s, INK, 'right', true);
    else if (out.side === 'e') mapText(g, ROAD_NAMES[z] + ' \u2192', ex - d, ey - d, s, INK, 'right', true);
    else mapText(g, '\u2190 ' + ROAD_NAMES[z], ex + d, ey - d, s, INK, 'left', true);
  });
  /* Walt's question marks for spots not yet found, a found star for the rest */
  MARKS.forEach(function (m) {
    if (m.last && marksFound() < MARKS.length - 1) return;
    var o = L[m.z], got = markHere(m.id);
    /* his guesses are rough: off by a few steps */
    var jx = got ? 0 : (hash2(m.x, m.y, 4) - 0.5) * 6, jy = got ? 0 : (hash2(m.y, m.x, 5) - 0.5) * 6;
    var cx = (o[0] + m.x + (m.w || 1) / 2 + jx) * s, cy = (o[1] + m.y + 0.5 + jy) * s;
    if (got) star(g, cx, cy, s * 2.2, '#f2b447', INK, s);
    else {
      g.strokeStyle = PENCIL; g.lineWidth = Math.max(1, s * 0.45); g.setLineDash([s, s]); g.beginPath(); g.arc(cx, cy, s * 4.5, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      g.fillStyle = PENCIL; g.font = 'bold ' + Math.round(s * 5) + 'px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', cx, cy);
    }
  });
  /* neighbors you've met, where you can see them on the map */
  PIDS.forEach(function (id) {
    var n = G.npc[id];
    if (!n.here) return;
    var o = onMapAt(n.zone, n.x / TS, (n.y - 4) / TS);
    if (!o || !G.seenZone[o.z]) return;
    var px = (L[o.z][0] + o.x) * s, py = (L[o.z][1] + o.y) * s;
    g.fillStyle = PEOPLE[id].look.coat; g.strokeStyle = INK; g.lineWidth = Math.max(1, s * 0.4);
    g.beginPath(); g.arc(px, py, s * 1.6, 0, Math.PI * 2); g.fill(); g.stroke();
    mapText(g, PEOPLE[id].n, px, py - s * 3.2, s, INK, 'center', false, false, 0.8);
  });
  /* you */
  var me = R ? { z: 'district', x: RUIN_DOORS[R.id][0] + 0.5, y: RUIN_DOORS[R.id][1] + 0.5 } : onMapAt(Z, G.px / TS, (G.py - 4) / TS);
  if (me) {
    var mx2 = (L[me.z][0] + me.x) * s, my2 = (L[me.z][1] + me.y) * s;
    g.fillStyle = 'rgba(200,71,58,.25)'; g.beginPath(); g.arc(mx2, my2, s * 4, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c8473a'; g.strokeStyle = '#fff3d6'; g.lineWidth = Math.max(1.5, s * 0.6);
    g.beginPath(); g.arc(mx2, my2, s * 2, 0, Math.PI * 2); g.fill(); g.stroke();
    mapText(g, 'you', mx2, my2 + s * 4.2, s, '#8a2a20', 'center', false, true);
  }
  /* a compass rose in a quiet corner */
  var rx = W - s * 7, ry = s * 12;
  g.strokeStyle = INK; g.lineWidth = Math.max(1, s * 0.4);
  g.beginPath(); g.moveTo(rx, ry - s * 6); g.lineTo(rx, ry + s * 5); g.moveTo(rx - s * 5, ry); g.lineTo(rx + s * 5, ry); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.moveTo(rx, ry - s * 6); g.lineTo(rx - s * 1.6, ry - s * 2); g.lineTo(rx + s * 1.6, ry - s * 2); g.fill();
  mapText(g, 'N', rx, ry - s * 8.5, s, INK, 'center', false, true);
}
function mapText(g, t, x, y, s, col, align, hand, bold, scale) {
  var px = Math.max(9 * DPR, Math.round(s * (hand ? 3.6 : 4.2) * (scale || 1)));
  g.font = (hand ? 'italic ' : bold ? 'bold ' : '') + px + 'px ' + (hand ? 'Georgia, serif' : "'Atkinson Hyperlegible', system-ui, sans-serif");
  g.textAlign = align || 'left'; g.textBaseline = 'middle';
  g.lineWidth = px / 4; g.strokeStyle = 'rgba(226,211,173,.85)'; g.lineJoin = 'round';
  g.strokeText(t, x, y);
  g.fillStyle = col; g.fillText(t, x, y);
}
function wrapText(g, t, x, y, maxW, s, col) {
  mapText(g, '', x, y, s, col, 'center', true);
  var words = t.split(' '), lines = [], cur = '';
  words.forEach(function (w) { var tryLine = cur ? cur + ' ' + w : w; if (cur && g.measureText(tryLine).width > maxW) { lines.push(cur); cur = w; } else cur = tryLine; });
  if (cur) lines.push(cur);
  lines.forEach(function (l, k) { mapText(g, l, x, y + k * s * 4.2, s, col, 'center', true); });
}
function wobbleRect(g, x, y, w, h, s, z) {
  var seed = z.length * 7, pts = [], n = 6, k;
  for (k = 0; k < n; k++) pts.push([x + w * k / n, y + (hash2(k, seed, 1) - 0.5) * s * 3]);
  for (k = 0; k < n; k++) pts.push([x + w + (hash2(k, seed, 2) - 0.5) * s * 3, y + h * k / n]);
  for (k = 0; k < n; k++) pts.push([x + w - w * k / n, y + h + (hash2(k, seed, 3) - 0.5) * s * 3]);
  for (k = 0; k < n; k++) pts.push([x + (hash2(k, seed, 4) - 0.5) * s * 3, y + h - h * k / n]);
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (k = 1; k < pts.length; k++) g.lineTo(pts[k][0], pts[k][1]);
  g.closePath();
}
/* a few pencil strokes of what Walt thought was there */
function sketch(g, z, x, y, w, h, s) {
  g.strokeStyle = PENCIL; g.lineWidth = Math.max(1, s * 0.5); g.beginPath();
  if (z === 'creek') { for (var t = 0; t <= 20; t++) { var yy = y + h * t / 20, xx = x + w * 0.38 + Math.sin(t * 0.9) * s * 3; if (t) g.lineTo(xx, yy); else g.moveTo(xx, yy); } }
  else if (z === 'district') { [0.15, 0.4, 0.65].forEach(function (f, k) { g.rect(x + w * f, y + h * 0.2 - k * s, w * 0.15, h * 0.25 + k * s * 2); }); }
  else if (z === 'street') { for (var k = 0; k < 5; k++) { var hx = x + w * (0.08 + k * 0.17), hy = y + h * 0.3; g.moveTo(hx, hy + s * 4); g.lineTo(hx + s * 2.5, hy); g.lineTo(hx + s * 5, hy + s * 4); g.lineTo(hx + s * 5, hy + s * 8); g.lineTo(hx, hy + s * 8); g.closePath(); } }
  else if (z === 'post') { g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h * 0.6); g.moveTo(x, y + h * 0.6); g.lineTo(x + w, y + h * 0.6); g.rect(x + w * 0.3, y + h * 0.3, w * 0.15, h * 0.12); }
  g.stroke();
}
function star(g, cx, cy, r, fill, line, s) {
  g.beginPath();
  for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = Math.max(1, s * 0.4); g.stroke();
}
