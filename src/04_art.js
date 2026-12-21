/* art: every sprite is drawn here */
var LINE = '#1e1713';
function pen(g) {
  return {
    g: g,
    r: function (x, y, w, h, c) { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); },
    p: function (x, y, c) { g.fillStyle = c; g.fillRect(x | 0, y | 0, 1, 1); },
    e: function (cx, cy, rx, ry, c) {
      g.fillStyle = c;
      for (var y = -ry; y <= ry; y++) {
        var k = 1 - (y * y) / ((ry + 0.4) * (ry + 0.4));
        var w = Math.round(rx * Math.sqrt(Math.max(0, k)));
        g.fillRect(cx - w, cy + y, w * 2 + 1, 1);
      }
    },
    l: function (x0, y0, x1, y1, c, t) {
      x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0; t = t || 1;
      var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
      g.fillStyle = c;
      for (var n = 0; n < 400; n++) {
        g.fillRect(x0 - (t >> 1), y0 - (t >> 1), t, t);
        if (x0 === x1 && y0 === y1) break;
        var e2 = 2 * err;
        if (e2 > -dy) { err -= dy; x0 += sx; }
        if (e2 < dx) { err += dx; y0 += sy; }
      }
    }
  };
}
/* rim light on top edges, shade on bottom edges, then a 1px outline */
function finish(cv, line, rim) {
  var g = cv.getContext('2d'), w = cv.width, h = cv.height;
  var img = g.getImageData(0, 0, w, h), d = img.data, A = new Uint8Array(w * h), i, x, y, k;
  for (i = 0; i < w * h; i++) A[i] = d[i * 4 + 3] > 128 ? 1 : 0;
  if (rim !== false) {
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      i = y * w + x;
      if (!A[i]) continue;
      var delta = 0;
      if (y === 0 || !A[i - w]) delta = 26;
      else if (y === h - 1 || !A[i + w]) delta = -30;
      else if (x === w - 1 || !A[i + 1]) delta = -16;
      if (delta) for (k = 0; k < 3; k++) d[i * 4 + k] = clamp(d[i * 4 + k] + delta, 0, 255);
    }
  }
  if (line) {
    var c = hexRgb(line);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      i = y * w + x;
      if (A[i] || d[i * 4 + 3] > 40) continue;
      if ((x > 0 && A[i - 1]) || (x < w - 1 && A[i + 1]) || (y > 0 && A[i - w]) || (y < h - 1 && A[i + w])) {
        d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255;
      }
    }
  }
  g.putImageData(img, 0, 0);
  return cv;
}
function sprite(w, h, draw, line, rim) {
  var c = mkCanvas(w, h), g = c.getContext('2d');
  draw(pen(g), g);
  if (line !== false) finish(c, line || LINE, rim);
  return c;
}
function flipped(c) {
  var f = mkCanvas(c.width, c.height), g = f.getContext('2d');
  g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0);
  return f;
}

/* ---------- people ---------- */
var charCache = {};
function charSprite(L, dir, f) {
  var key = L.skin + L.hair + L.style + L.coat + L.pants + L.acc + (L.hat ? 'h' : '') + (L.stubble ? 's' : '') + (L.beard ? 'b' : '') + (L.cap ? 'c' : '') + dir + f;
  var c = charCache[key];
  if (c) return c;
  c = sprite(24, 38, function (p) { drawChar(p, L, dir, f); });
  charCache[key] = c;
  return c;
}
function drawChar(p, L, dir, f) {
  var oy = f === 0 ? 2 : 3;
  var pants = L.pants, boots = '#33261d', coat = L.coat, coatD = tint(coat, -0.16), skin = L.skin;
  var side = dir === 1 || dir === 2, s = dir === 1 ? -1 : 1;
  if (!side) {
    var liftL = f === 1 ? 2 : 0, liftR = f === 2 ? 2 : 0;
    p.r(8, 28, 3, 7 - liftL, pants); p.r(13, 28, 3, 7 - liftR, pants);
    p.r(7, 34 - liftL, 4, 2, boots); p.r(13, 34 - liftR, 4, 2, boots);
  } else {
    var a = f === 1 ? 2 : (f === 2 ? -2 : 0);
    p.r(10 - a * s, 28, 3, 7, tint(pants, -0.2)); p.r(9 - a * s + (s > 0 ? 1 : 0), 34, 4, 2, tint(boots, -0.2));
    p.r(11 + a * s, 28, 3, 7, pants); p.r(10 + a * s + (s > 0 ? 1 : 0), 34, 4, 2, boots);
  }
  if (!side) {
    var sw = f === 1 ? 1 : (f === 2 ? -1 : 0);
    p.r(5, 19 + oy - sw, 3, 9, coatD); p.r(16, 19 + oy + sw, 3, 9, coatD);
    p.r(5, 27 + oy - sw, 3, 2, skin); p.r(16, 27 + oy + sw, 3, 2, skin);
    p.r(7, 18 + oy, 10, 11, coat);
    if (dir === 0) {
      p.r(11, 20 + oy, 2, 9, coatD); p.r(9, 18 + oy, 6, 2, tint(coat, 0.2));
      p.r(7, 27 + oy, 10, 2, tint(coat, -0.3));
      if (L.acc === 'armband') { p.r(16, 21 + oy, 3, 3, '#cf4a3c'); }
    } else {
      p.r(7, 27 + oy, 10, 2, tint(coat, -0.3));
      if (L.acc === 'backpack') { p.r(8, 19 + oy, 8, 8, '#7a603c'); p.r(9, 20 + oy, 6, 2, '#9a7c50'); p.r(11, 23 + oy, 2, 2, '#c9a35a'); }
    }
    if (L.acc === 'backpack' && dir === 0) { p.r(8, 19 + oy, 1, 7, '#6a5234'); p.r(15, 19 + oy, 1, 7, '#6a5234'); }
  } else {
    var sw2 = f === 1 ? -2 : (f === 2 ? 2 : 0);
    if (L.acc === 'backpack') p.r(dir === 1 ? 15 : 5, 19 + oy, 4, 8, '#7a603c');
    p.r(9, 18 + oy, 7, 11, coat);
    p.r(9, 27 + oy, 7, 2, tint(coat, -0.3));
    p.r(11 + sw2 * s, 20 + oy, 3, 8, coatD); p.r(11 + sw2 * s, 27 + oy, 3, 2, skin);
    if (L.acc === 'armband') p.r(11 + sw2 * s, 21 + oy, 3, 3, '#cf4a3c');
  }
  if (L.acc === 'shawl') {
    p.r(side ? 8 : 5, 18 + oy, side ? 9 : 14, 4, tint(coat, 0.18));
    p.r(side ? 9 : 7, 22 + oy, side ? 7 : 10, 2, tint(coat, 0.18));
  }
  if (L.acc === 'scarf') {
    p.r(side ? 9 : 7, 17 + oy, side ? 7 : 10, 3, '#a4573e'); p.r(side ? 9 : 7, 18 + oy, side ? 7 : 10, 1, '#c98a52');
    if (dir === 0) p.r(13, 20 + oy, 3, 6, '#a4573e'); else if (side) p.r(dir === 1 ? 14 : 8, 19 + oy, 3, 5, '#a4573e');
  }
  var hx = 12, hy = 11 + oy;
  p.e(hx, hy, 6, 6, skin);
  if (dir === 0) {
    p.r(9, hy - 1, 2, 2, '#2a1d17'); p.r(14, hy - 1, 2, 2, '#2a1d17');
    p.r(8, hy + 2, 2, 1, 'rgba(210,100,90,.45)'); p.r(15, hy + 2, 2, 1, 'rgba(210,100,90,.45)');
    p.r(11, hy + 3, 3, 1, '#9a5848');
    if (L.stubble) { p.r(8, hy + 3, 2, 2, tint(skin, -0.25)); p.r(14, hy + 3, 2, 2, tint(skin, -0.25)); p.r(10, hy + 5, 5, 1, tint(skin, -0.3)); }
    if (L.beard) { p.r(7, hy + 1, 11, 4, L.hair); p.r(8, hy + 5, 9, 2, L.hair); p.r(10, hy + 7, 5, 1, L.hair); p.r(11, hy + 3, 3, 1, '#9a5848'); }
  } else if (side) {
    p.r(dir === 1 ? 7 : 16, hy - 1, 2, 2, '#2a1d17');
    p.p(dir === 1 ? 6 : 18, hy + 1, tint(skin, -0.1));
    if (L.stubble) p.r(dir === 1 ? 7 : 13, hy + 3, 5, 2, tint(skin, -0.25));
    if (L.beard) { p.r(dir === 1 ? 6 : 12, hy + 1, 7, 5, L.hair); p.r(dir === 1 ? 7 : 13, hy + 6, 5, 1, L.hair); }
  }
  drawHair(p, L, dir, hx, hy);
  if (L.acc === 'goggles') {
    p.r(6, hy - 4, 13, 2, '#4b3a2a');
    if (dir === 0) { p.r(8, hy - 5, 3, 3, '#d1a955'); p.r(14, hy - 5, 3, 3, '#d1a955'); p.p(9, hy - 4, '#8fc6d6'); p.p(15, hy - 4, '#8fc6d6'); }
    if (side) p.r(dir === 1 ? 6 : 15, hy - 5, 3, 3, '#d1a955');
  }
  if (L.hat) {
    p.e(hx, hy - 4, 9, 2, '#b08a46');
    p.e(hx, hy - 7, 5, 3, '#c49e58');
    p.r(7, hy - 6, 11, 2, '#7c3b2a');
  } else if (L.acc === 'cap' || L.cap) {
    var cc = L.cap || '#c8473a';
    p.r(hx - 6, hy - 9, 13, 4, cc); p.r(hx - 4, hy - 10, 9, 1, cc); p.r(hx - 1, hy - 8, 3, 2, '#e9e0cc');
    if (dir === 0) p.r(hx - 7, hy - 5, 15, 2, tint(cc, -0.3));
    else if (dir === 1) p.r(hx - 10, hy - 5, 8, 2, tint(cc, -0.3));
    else if (dir === 2) p.r(hx + 3, hy - 5, 8, 2, tint(cc, -0.3));
  }
}
function drawHair(p, L, dir, hx, hy) {
  var h = L.hair, hl = tint(h, 0.22), st = L.style;
  p.r(hx - 4, hy - 8, 9, 2, h);
  p.r(hx - 6, hy - 6, 13, 3, h);
  if (dir === 0) {
    p.r(hx - 7, hy - 4, 2, 5, h); p.r(hx + 5, hy - 4, 2, 5, h);
    p.r(hx - 4, hy - 4, 5, 2, h); p.r(hx - 5, hy - 3, 2, 1, h);
  } else if (dir === 3) {
    p.e(hx, hy - 1, 7, 6, h);
  } else if (dir === 1) {
    p.r(hx, hy - 4, 7, 7, h); p.r(hx - 6, hy - 4, 3, 2, h);
  } else {
    p.r(hx - 6, hy - 4, 7, 7, h); p.r(hx + 4, hy - 4, 3, 2, h);
  }
  p.r(hx - 3, hy - 7, 4, 1, hl);
  if (st === 'long') {
    if (dir === 0) { p.r(hx - 7, hy - 3, 3, 12, h); p.r(hx + 5, hy - 3, 3, 12, h); }
    else if (dir === 3) p.r(hx - 7, hy - 3, 15, 13, h);
    else p.r(dir === 1 ? hx + 1 : hx - 6, hy - 3, 6, 12, h);
  } else if (st === 'bun') {
    if (dir === 0) p.e(hx, hy - 9, 3, 2, h);
    else if (dir === 3) p.e(hx, hy - 5, 4, 4, hl);
    else p.e(dir === 1 ? hx + 6 : hx - 6, hy - 6, 3, 3, h);
  } else if (st === 'curly') {
    for (var i = -6; i <= 6; i += 3) p.e(hx + i, hy - 6 + (Math.abs(i) > 3 ? 2 : 0), 2, 2, h);
    p.p(hx - 2, hy - 8, hl); p.p(hx + 4, hy - 6, hl);
    if (dir === 3) for (var j = -4; j <= 4; j += 4) p.e(hx + j, hy + 1, 2, 2, h);
  } else if (st === 'pony') {
    if (dir === 3) p.r(hx - 2, hy + 2, 5, 11, h);
    else if (dir === 1) p.r(hx + 5, hy - 3, 3, 10, h);
    else if (dir === 2) p.r(hx - 7, hy - 3, 3, 10, h);
    else p.r(hx + 6, hy - 2, 2, 7, h);
  } else if (st === 'braid') {
    var bx = dir === 0 ? hx + 5 : dir === 3 ? hx - 1 : dir === 1 ? hx + 3 : hx - 6;
    for (var k = 0; k < 4; k++) p.r(bx + (k % 2), hy + 1 + k * 3, 3, 3, k % 2 ? hl : h);
  }
}

/* ---------- portraits (64x64) ---------- */
var portraitCache = {};
var PBG = { juniper: '#5d7a66', cal: '#4a6276', nettie: '#765a78', theo: '#56683e', odette: '#7a4e3a', ines: '#7a6a3e', hollis: '#5a5048', drifter: '#4e4a52', you: '#70684f', dog: '#6b5a44', '': '#3a3532' };
function portrait(look, who, expr) {
  var key = who + expr + look.skin + look.hair + look.style + look.coat + look.acc + (look.hat ? 'h' : '') + (look.beard ? 'b' : '') + (look.cap ? 'c' : '');
  if (portraitCache[key]) return portraitCache[key];
  var c = sprite(64, 64, function (p) { drawPortrait(p, look, expr, PBG[who] || PBG['']); }, false);
  portraitCache[key] = c;
  return c;
}
function drawPortrait(p, L, expr, bg) {
  p.r(0, 0, 64, 64, bg);
  p.e(32, 26, 30, 28, tint(bg, 0.07));
  var hair = L.hair, hl = tint(hair, 0.2), skin = L.skin, sd = tint(skin, -0.14), coat = L.coat;
  if (L.style === 'long') p.e(32, 34, 21, 24, hair);
  if (L.style === 'pony') p.e(48, 34, 7, 16, hair);
  p.e(32, 68, 27, 18, coat);
  p.r(26, 42, 12, 12, sd);
  p.r(20, 52, 10, 5, tint(coat, 0.2)); p.r(34, 52, 10, 5, tint(coat, 0.2));
  p.r(31, 54, 2, 10, tint(coat, -0.25));
  if (L.acc === 'armband') { p.r(6, 55, 11, 6, '#c8473a'); p.r(10, 56, 3, 4, '#f2ece0'); }
  if (L.acc === 'backpack') { p.r(14, 52, 4, 12, '#7a603c'); p.r(46, 52, 4, 12, '#7a603c'); }
  if (L.acc === 'shawl') { p.e(32, 60, 29, 10, tint(coat, 0.18)); for (var fx = 6; fx < 60; fx += 5) p.r(fx, 62, 2, 2, tint(coat, -0.2)); }
  if (L.acc === 'scarf') { p.e(32, 52, 16, 6, '#a4573e'); p.r(18, 50, 28, 2, '#c98a52'); p.r(36, 54, 6, 10, '#a4573e'); for (var sx = 36; sx < 42; sx += 2) p.r(sx, 63, 1, 2, '#c98a52'); }
  p.e(17, 31, 3, 4, skin); p.e(47, 31, 3, 4, skin);
  p.e(32, 29, 15, 17, skin);
  p.e(32, 40, 10, 6, skin);
  p.r(19, 37, 3, 3, sd); p.r(43, 37, 3, 3, sd);
  var iris = L.hair === '#e6e2da' ? '#5a6d78' : '#4a2e1e';
  [23, 36].forEach(function (x, idx) {
    if (expr === 'happy') {
      p.r(x + 1, 29, 4, 1, '#2a1d17'); p.p(x, 30, '#2a1d17'); p.p(x + 5, 30, '#2a1d17');
    } else {
      var big = expr === 'surprised' ? 1 : 0;
      p.r(x, 28 - big, 6, 4 + big * 2, '#f3eee6');
      p.r(x + 2, 28 - big, 3, 4 + big * 2, iris);
      p.p(x + 3, 30, '#120c09'); p.p(x + 2, 28, '#fff');
      p.r(x, 27 - big, 6, 1, '#2a1d17');
      if (expr === 'sad') p.r(x, 28, 6, 1, sd);
    }
    var by = 24, inner = idx === 0 ? 1 : -1;
    if (expr === 'sad') { p.r(x, by + (inner > 0 ? 1 : 0), 3, 1, tint(hair, -0.1)); p.r(x + 3, by + (inner > 0 ? 0 : 1), 3, 1, tint(hair, -0.1)); }
    else if (expr === 'surprised') p.r(x, by - 2, 6, 1, tint(hair, -0.1));
    else if (expr === 'think') p.r(x, by - (idx === 1 ? 2 : 0), 6, 1, tint(hair, -0.1));
    else p.r(x, by, 6, 1, tint(hair, -0.1));
  });
  p.r(31, 32, 2, 4, sd); p.r(30, 36, 4, 1, tint(skin, -0.24));
  if (L.beard) { p.e(32, 42, 13, 9, hair); p.r(19, 32, 4, 10, hair); p.r(41, 32, 4, 10, hair); p.e(32, 37, 6, 2, hair); p.r(28, 40, 8, 3, sd); }
  var lip = '#8f4b3e';
  if (expr === 'happy') { p.r(27, 40, 10, 2, lip); p.r(29, 42, 6, 1, '#f1e8de'); p.p(26, 39, lip); p.p(37, 39, lip); }
  else if (expr === 'sad') { p.r(28, 41, 8, 1, lip); p.p(27, 42, lip); p.p(36, 42, lip); }
  else if (expr === 'surprised') p.e(32, 41, 2, 2, '#6c332b');
  else if (expr === 'think') p.r(30, 41, 7, 1, lip);
  else if (expr === 'blush') { p.r(28, 40, 8, 1, lip); p.p(27, 39, lip); p.p(36, 39, lip); }
  else p.r(28, 40, 8, 2, lip);
  if (expr === 'blush') { p.r(20, 35, 6, 3, 'rgba(232,92,92,.5)'); p.r(38, 35, 6, 3, 'rgba(232,92,92,.5)'); }
  if (L.stubble) for (var yy = 37; yy < 47; yy += 2) for (var xx = 22 + (yy % 4 ? 1 : 0); xx < 43; xx += 2) if (yy > 42 || xx < 26 || xx > 38) p.p(xx, yy, tint(skin, -0.34));
  /* front hair */
  p.e(32, 17, 16, 7, hair);
  p.r(16, 17, 4, 12, hair); p.r(44, 17, 4, 12, hair);
  if (L.style === 'curly') {
    [[18, 16], [23, 11], [30, 9], [37, 10], [43, 13], [47, 20], [17, 22], [26, 17], [37, 17]].forEach(function (q) { p.e(q[0], q[1], 5, 4, hair); p.p(q[0] - 1, q[1] - 2, hl); });
  } else if (L.style === 'bun') {
    p.e(32, 7, 8, 6, hair); p.e(30, 5, 3, 2, hl); p.r(20, 20, 10, 3, hair); p.r(19, 30, 2, 12, hair);
  } else if (L.style === 'braid') {
    p.r(20, 20, 9, 3, hair); p.r(35, 20, 9, 3, hair);
    for (var k = 0; k < 6; k++) p.e(48 + (k % 2 ? 1 : -1), 30 + k * 6, 4, 3, k % 2 ? hl : hair);
  } else {
    p.r(20, 19, 12, 4, hair); p.r(34, 19, 6, 2, hair);
  }
  p.r(24, 12, 9, 2, hl);
  if (L.acc === 'goggles') {
    p.r(16, 16, 32, 3, '#46372a');
    p.e(25, 16, 5, 4, '#d1a955'); p.e(39, 16, 5, 4, '#d1a955');
    p.e(25, 16, 3, 2, '#86bccd'); p.e(39, 16, 3, 2, '#86bccd'); p.p(24, 15, '#e8f6fa'); p.p(38, 15, '#e8f6fa');
  }
  if (L.hat) { p.e(32, 16, 24, 4, '#b08a46'); p.e(32, 10, 14, 7, '#c49e58'); p.r(19, 12, 27, 4, '#7c3b2a'); }
  else if (L.acc === 'cap' || L.cap) {
    var cc = L.cap || '#c8473a';
    p.e(32, 12, 17, 9, cc); p.r(15, 12, 34, 7, cc); p.r(12, 18, 40, 4, tint(cc, -0.3)); p.r(28, 7, 8, 7, '#e9e0cc'); p.r(30, 9, 4, 3, tint(cc, -0.1));
  }
}

/* ---------- dog ---------- */
var dogFrames = null;
function makeDog() {
  var tan = '#c59263', dk = '#85603f', lt = '#e8c79a';
  var right = [0, 1, 2, 3].map(function (f) {
    return sprite(30, 24, function (p) {
      if (f === 3) {
        p.e(11, 17, 6, 5, tan); p.r(12, 11, 8, 10, tan); p.r(16, 16, 3, 7, dk); p.r(20, 17, 3, 6, tan);
        p.e(20, 8, 5, 5, tan); p.r(23, 8, 5, 4, lt); p.r(16, 2, 3, 6, dk); p.p(22, 7, '#161010'); p.r(27, 8, 2, 2, '#161010');
        p.r(3, 19, 5, 2, dk); p.r(17, 13, 4, 4, lt);
      } else {
        var a = f === 1 ? 2 : (f === 2 ? -2 : 0);
        p.r(8 + a, 17, 3, 6, dk); p.r(19 - a, 17, 3, 6, dk); p.r(11 - a, 17, 3, 6, tan); p.r(16 + a, 17, 3, 6, tan);
        p.r(7, 11, 15, 7, tan); p.r(9, 15, 10, 3, lt);
        p.e(23, 9, 5, 5, tan); p.r(26, 9, 4, 4, lt); p.r(20, 3, 3, 6, dk); p.p(24, 7, '#161010'); p.r(29, 9, 1, 2, '#161010');
        p.l(7, 12, 3, 8 - (f === 1 ? 1 : 0), tan, 2);
      }
    });
  });
  dogFrames = { 2: right, 1: right.map(flipped) };
}

/* ---------- ruin creatures ---------- */
var enemySprites = {};
function makeEnemies() {
  enemySprites.mite = [0, 1].map(function (f) {
    return sprite(24, 20, function (p) {
      for (var i = 0; i < 3; i++) { p.l(7 + i * 4, 13, 4 + i * 4 + (f ? 1 : -1), 18, '#5a3020', 1); p.l(9 + i * 4, 13, 13 + i * 4 - (f ? 1 : -1), 18, '#5a3020', 1); }
      p.e(12, 11, 8, 5, '#a4522c'); p.r(12, 7, 1, 9, '#7a3a20'); p.e(9, 9, 2, 1, '#c97a48'); p.e(19, 11, 3, 3, '#7a3a20');
      p.p(20, 10, '#ffd94a'); p.p(20, 12, '#ffd94a');
    });
  });
  enemySprites.hound = [0, 1].map(function (f) {
    return sprite(34, 28, function (p) {
      p.r(7 + (f ? 2 : 0), 18, 4, 8, '#5b5550'); p.r(22 - (f ? 2 : 0), 18, 4, 8, '#5b5550');
      p.r(10 - (f ? 1 : 0), 18, 3, 8, '#77706a'); p.r(19 + (f ? 1 : 0), 18, 3, 8, '#77706a');
      p.r(6, 10, 20, 10, '#6e6660'); p.r(9, 8, 6, 4, '#8a4f30'); p.r(16, 13, 8, 3, '#8a4f30'); p.l(10, 12, 18, 18, '#4a443f', 1);
      p.r(23, 5, 9, 9, '#80776f'); p.r(30, 10, 4, 4, '#5b5550'); p.r(23, 2, 3, 4, '#5b5550'); p.r(28, 2, 3, 4, '#5b5550');
      p.r(28, 7, 2, 2, '#ffb02e'); p.l(6, 11, 1, 6 + (f ? 2 : 0), '#77706a', 2);
    });
  });
  enemySprites.wisp = [0, 1].map(function (f) {
    var c = mkCanvas(24, 24), g = c.getContext('2d'), p = pen(g);
    g.globalAlpha = 0.25; p.e(12, 12, 10, 10, '#7dffb0'); g.globalAlpha = 0.55; p.e(12, 12, 6 + f, 6 + f, '#a7ffcb');
    g.globalAlpha = 1; p.e(12, 12, 3, 3, '#f1fff6'); p.p(10, 11, '#2a6a48'); p.p(14, 11, '#2a6a48');
    return c;
  });
  /* pipe crawler: a run of rusted pipe on stubby legs */
  enemySprites.crawler = [0, 1].map(function (f) {
    return sprite(40, 24, function (p) {
      for (var i = 0; i < 5; i++) { var lx = 6 + i * 6; p.r(lx + (f ^ (i & 1) ? 1 : -1), 16, 2, 7, '#3a3230'); }
      for (var s = 0; s < 4; s++) { p.e(9 + s * 7, 12, 5, 5, s % 2 ? '#6d5a4a' : '#7d6a58'); p.r(7 + s * 7, 7, 4, 2, '#9a8470'); p.r(12 + s * 7, 8, 1, 9, '#3a3230'); }
      p.e(35, 11, 5, 5, '#5a4a3e'); p.e(36, 11, 2, 2, '#2a2220'); p.p(36, 9, '#ff8a3a'); p.p(37, 13, '#ff8a3a');
      p.l(34, 6, 38, 1 + f, '#5a4a3e', 1);
    });
  });
  /* spore puff: a pale fungus ball that wobbles toward you */
  enemySprites.spore = [0, 1].map(function (f) {
    return sprite(18, 18, function (p) {
      p.e(9, 10 - f, 7, 6 + f, '#c9b98e'); p.e(9, 8 - f, 5, 3, '#e3d6b0');
      [[5, 11], [12, 9], [9, 13], [13, 13], [6, 7]].forEach(function (q) { p.p(q[0], q[1] - f, '#8a7a52'); });
      p.r(7, 16, 4, 2, '#8a7a52'); p.p(7, 9 - f, '#3a3020'); p.p(11, 9 - f, '#3a3020');
    });
  });
  /* the warden: a heap of scrap and pipe that pulled itself together */
  enemySprites.warden = [0, 1].map(function (f) {
    return sprite(60, 52, function (p) {
      p.r(14 + f, 40, 9, 11, '#3a3230'); p.r(37 - f, 40, 9, 11, '#3a3230');
      p.e(30, 28, 22, 16, '#5a4a40'); p.e(28, 24, 18, 12, '#6d5a4a');
      p.r(14, 18, 10, 7, '#8a4c30'); p.r(34, 30, 12, 6, '#4f5a60'); p.r(20, 32, 8, 8, '#7a6450'); p.l(16, 28, 42, 36, '#3a3230', 2);
      p.r(4, 22 - f * 2, 10, 18, '#55626a'); p.r(2, 38 - f * 2, 14, 5, '#3f4c56');
      p.r(46, 20 + f * 2, 10, 18, '#55626a'); p.r(44, 36 + f * 2, 14, 5, '#3f4c56');
      p.e(30, 10, 11, 8, '#6d5a4a'); p.r(22, 4, 16, 4, '#8a7a6a'); p.r(25, 9, 4, 3, '#1e1713'); p.r(33, 9, 4, 3, '#1e1713');
      p.p(26, 10, '#ffb02e'); p.p(34, 10, '#ffb02e'); p.r(26, 15, 8, 2, '#2a2220');
    });
  });
}

/* ---------- crops (32x40, base at y=38) ---------- */
var cropSprites = {};
function makeCrops() {
  var leaf = '#5f9c3c', leafD = '#417a2a', stem = '#4e8230';
  Object.keys(CROPS).forEach(function (id) {
    cropSprites[id] = [0, 1, 2, 3].map(function (st) {
      return sprite(32, 40, function (p) {
        if (st === 0) {
          [[9, 33], [21, 35], [15, 28]].forEach(function (q) { p.r(q[0], q[1], 4, 2, '#f0e2a8'); p.r(q[0] + 1, q[1] - 1, 2, 1, '#cfe39a'); });
          return;
        }
        if (st === 1) { [[10, 35], [21, 36], [16, 33]].forEach(function (q) { p.r(q[0], q[1] - 3, 1, 4, stem); p.e(q[0] - 2, q[1] - 3, 2, 1, leaf); p.e(q[0] + 3, q[1] - 4, 2, 1, leaf); }); return; }
        var big = st === 3;
        if (id === 'mustard') {
          [[9, 36, 14], [16, 38, 20], [23, 36, 13]].forEach(function (q) {
            var h = big ? q[2] : q[2] * 0.6;
            p.l(q[0], q[1], q[0], q[1] - h, stem, 1); p.e(q[0] - 3, q[1] - 5, 3, 2, leaf); p.e(q[0] + 3, q[1] - 8, 3, 2, leafD);
            if (big) { p.e(q[0] - 2, q[1] - h, 2, 2, '#f1cf3a'); p.e(q[0] + 2, q[1] - h - 2, 2, 2, '#ffe15a'); p.e(q[0] + 1, q[1] - h + 3, 1, 1, '#ffe15a'); }
          });
        } else if (id === 'scrub') {
          var top = big ? 12 : 20;
          p.l(16, 38, 16, top, stem, 2); p.e(10, 30, 4, 2, leaf); p.e(22, 26, 4, 2, leaf); p.e(11, 21, 3, 2, leafD);
          if (big) {
            for (var a = 0; a < 10; a++) p.e(16 + Math.round(Math.cos(a * 0.628) * 7), top + Math.round(Math.sin(a * 0.628) * 7), 3, 3, a % 2 ? '#e8952c' : '#f4b13c');
            p.e(16, top, 5, 5, '#6a3d1c'); p.p(14, top - 2, '#a86a34'); p.p(17, top + 1, '#a86a34');
          } else { p.e(16, top, 3, 3, leafD); p.e(16, top - 2, 2, 2, '#e8952c'); }
        } else if (id === 'potato') {
          var r = big ? 11 : 8;
          p.e(16, 31, r, 6, leafD); p.e(11, 29, 6, 5, leaf); p.e(21, 28, 6, 5, leaf); p.e(16, 25, 5, 4, '#6cab45');
          p.p(9, 28, '#8fca5e'); p.p(20, 25, '#8fca5e');
          if (big) { p.e(14, 24, 1, 1, '#f4f1e6'); p.e(22, 29, 1, 1, '#f4f1e6'); p.e(9, 36, 3, 2, '#c4965a'); p.e(22, 37, 3, 2, '#c4965a'); }
        } else if (id === 'bean') {
          p.r(15, 8, 2, 30, '#8b6b43'); p.r(10, 14, 12, 1, '#8b6b43');
          var n = big ? 9 : 5;
          for (var i = 0; i < n; i++) p.e(16 + (i % 2 ? 5 : -5), 34 - i * 3, 3, 2, i % 3 ? leaf : leafD);
          if (big) { p.r(9, 24, 2, 7, '#a7c850'); p.r(22, 20, 2, 7, '#a7c850'); p.r(12, 15, 2, 6, '#b9d862'); }
        } else if (id === 'moon') {
          [[10, 36, 16], [17, 38, 22], [23, 36, 14]].forEach(function (q) {
            var h = big ? q[2] : q[2] * 0.6;
            p.l(q[0], q[1], q[0] + 1, q[1] - h, '#4a7a58', 1); p.e(q[0] - 2, q[1] - 5, 2, 1, '#5f9c6a');
            var y = q[1] - h;
            if (big) { p.e(q[0] - 1, y, 2, 2, '#bfe0ff'); p.e(q[0] + 3, y, 2, 2, '#bfe0ff'); p.e(q[0] + 1, y - 3, 2, 2, '#dff0ff'); p.e(q[0] + 1, y + 1, 1, 1, '#ffe9a0'); }
            else p.e(q[0] + 1, y, 2, 2, '#8fb6e0');
          });
        }
      }, '#22301a');
    });
  });
}

/* ---------- objects ---------- */
var objSprites = {};
function chunk(p, x, y, w, h, c) { p.r(x + 1, y, w - 2, h, c); p.r(x, y + 1, w, h - 2, c); p.r(x + 1, y + 1, w - 3, 2, tint(c, 0.18)); }
function makeObjects() {
  objSprites[OBJ.RUBBLE] = [0, 1, 2].map(function (v) {
    return sprite(32, 30, function (p) {
      var cs = ['#8c847a', '#777067', '#9a9288'];
      chunk(p, 3 + v, 14, 13, 11, cs[v]); chunk(p, 15, 17 - v, 14, 10, cs[(v + 1) % 3]); chunk(p, 9, 7 + v * 2, 11, 10, cs[(v + 2) % 3]);
      chunk(p, 22, 23, 6, 5, cs[v]); chunk(p, 2, 24, 7, 4, cs[2]);
      p.l(12, 9 + v, 24, 2 + v, '#7a3f28', 1); p.l(21, 17, 27, 10, '#7a3f28', 1);
    });
  });
  objSprites[OBJ.SCRAP] = [0, 1, 2].map(function (v) {
    return sprite(32, 32, function (p) {
      p.r(4, 18, 22, 9, '#8a4a2c'); p.r(6, 20, 18, 1, '#a8623c'); p.r(6, 24, 18, 1, '#6a3420');
      if (v === 0) { p.l(8, 20, 25, 7, '#8f959a', 4); p.e(9, 14, 6, 6, '#a0603a'); p.e(9, 14, 2, 2, '#3a241a'); }
      if (v === 1) { p.r(12, 7, 14, 13, '#6d7b80'); p.r(14, 9, 10, 2, '#98a6ab'); p.r(14, 13, 10, 2, '#4f5a5e'); p.r(5, 12, 9, 8, '#b56d3a'); }
      if (v === 2) { p.e(19, 14, 8, 8, '#8d6a48'); p.e(19, 14, 3, 3, '#3c2a1c'); for (var a = 0; a < 8; a++) p.r(18 + Math.round(Math.cos(a * 0.785) * 9), 13 + Math.round(Math.sin(a * 0.785) * 9), 3, 3, '#8d6a48'); p.l(4, 8, 15, 22, '#9a9fa4', 3); }
      p.r(3, 27, 6, 3, '#6d7478');
    });
  });
  objSprites[OBJ.LOG] = [0, 1].map(function (v) {
    return sprite(34, 24, function (p) {
      p.r(5, 9 + v, 23, 10, '#7a5434'); p.e(28, 14 + v, 3, 5, '#b88a58'); p.e(28, 14 + v, 1, 2, '#7a5434'); p.e(5, 14 + v, 2, 5, '#5e3e26');
      p.l(8, 12, 22, 12, '#5e3e26', 1); p.l(10, 16, 25, 16, '#5e3e26', 1); p.r(12, 5, 4, 5, '#6c4a2e'); p.r(20, 19, 3, 3, '#6c4a2e');
    });
  });
  objSprites[OBJ.DEADTREE] = [0, 1, 2].map(function (v) {
    return sprite(48, 72, function (p) {
      var w = '#6b5548', d = '#54423a';
      p.r(21, 34, 7, 36, w); p.r(19, 66, 11, 4, w); p.r(22, 40, 2, 24, d);
      p.l(24, 36, 24, 14 + v * 3, w, 4);
      p.l(23, 40, 9, 24 + v * 2, w, 3); p.l(9, 24 + v * 2, 5, 13 + v, w, 2); p.l(12, 27, 5, 29, w, 1);
      p.l(25, 34, 39, 20 - v, w, 3); p.l(39, 20 - v, 43, 9, w, 2); p.l(35, 23, 44, 25, w, 1);
      p.l(24, 20, 17, 7 + v, w, 2); p.l(24, 24, 31, 8, w, 2);
    });
  });
  objSprites[OBJ.TREE] = [0, 1, 2].map(function (v) {
    return sprite(56, 76, function (p) {
      p.r(25, 44, 7, 30, '#7a5436'); p.r(23, 70, 11, 4, '#7a5436'); p.r(26, 48, 2, 20, '#5d3e27');
      p.l(28, 46, 18, 34, '#7a5436', 3); p.l(29, 44, 40, 32, '#7a5436', 3);
      var cols = ['#3f7a31', '#4d8b39', '#5c9e43', '#6db14d'];
      [[16, 32, 13], [40, 30, 13], [28, 20, 15], [22, 42, 9], [37, 41, 9], [28, 32, 13]].forEach(function (c, i) { p.e(c[0], c[1], c[2], c[2] - 2, cols[i % 3]); });
      [[22, 14], [34, 16], [13, 27], [42, 25], [28, 28], [18, 38]].forEach(function (c) { p.e(c[0], c[1], 4, 3, cols[3]); p.p(c[0] - 1, c[1] - 2, '#9ed36d'); });
      if (v === 1) [[18, 30], [36, 24], [30, 40], [44, 34], [26, 18]].forEach(function (c) { p.e(c[0], c[1], 1, 1, '#f49ac1'); });
      if (v === 2) [[18, 30], [36, 24], [30, 40], [42, 36]].forEach(function (c) { p.e(c[0], c[1], 2, 2, '#e85a3c'); p.p(c[0] - 1, c[1] - 1, '#ffb09a'); });
    });
  });
  objSprites[OBJ.BUSH] = [0, 1, 2, 3].map(function (v) {
    var ripe = v >= 2;
    return sprite(40, 36, function (p) {
      p.e(20, 24, 17, 10, '#3a5a2c'); p.e(13, 20, 9, 8, '#4a6a34'); p.e(27, 19, 9, 8, '#4a6a34'); p.e(20, 15, 9, 7, '#5a7e3e');
      for (var k = 0; k < 9; k++) p.l(4 + k * 4, 30, 6 + k * 4, 22 + (k % 3) * 2, '#5d3e27', 1);
      [[10, 18], [30, 17], [18, 12], [24, 24], [8, 26], [32, 27]].forEach(function (c) { p.e(c[0], c[1], 2, 2, '#6e9a4a'); });
      if (ripe) [[12, 20], [17, 15], [26, 18], [29, 24], [15, 26], [22, 22], [9, 24], [31, 20]].slice(0, v === 2 ? 6 : 8).forEach(function (c) { p.e(c[0], c[1], 2, 2, '#5a2a4a'); p.p(c[0] - 1, c[1] - 1, '#a2486a'); });
    });
  });
  objSprites[OBJ.BOULDER] = [0, 1].map(function (v) {
    return sprite(34, 30, function (p) {
      p.e(17, 19, 14 - v, 9, '#75716c'); p.e(15, 16, 10, 8, '#86817b'); p.e(11 + v * 8, 12, 4, 3, '#9c978f'); p.l(19, 14, 23, 24, '#5a5652', 1);
    });
  });
}

/* ---------- structures ---------- */
var structCache = {};
function planks(p, x, y, w, h, c, gap) { p.r(x, y, w, h, c); for (var i = x + gap; i < x + w; i += gap) p.r(i, y, 1, h, tint(c, -0.28)); p.r(x, y, w, 2, tint(c, 0.12)); }
function structSprite(id, state) {
  var key = id + ':' + state;
  if (structCache[key]) return structCache[key];
  var c = null;
  if (id === 'shack') c = sprite(136, 128, function (p) { drawShack(p, state); });
  else if (id === 'radio') c = sprite(72, 184, function (p) {
    var steel = state === 'fixed' ? '#8a9298' : '#6b625c', rust = '#8a4c30';
    var tx = 36, top = state === 'fixed' ? 20 : 30, lx = state === 'fixed' ? 36 : 42;
    p.l(14, 180, lx - 3, top, steel, 3); p.l(58, 180, lx + 3, top, steel, 3);
    for (var y = 168; y > top + 8; y -= 22) {
      var k = (180 - y) / (180 - top), a = lerp(14, lx - 3, k), b = lerp(58, lx + 3, k);
      p.l(a, y, b, y, steel, 2); p.l(a, y, lerp(58, lx + 3, k + 0.13), y - 22, state === 'fixed' ? '#6f777d' : rust, 1);
      p.l(b, y, lerp(14, lx - 3, k + 0.13), y - 22, state === 'fixed' ? '#6f777d' : rust, 1);
    }
    p.r(8, 176, 14, 6, '#7c756c'); p.r(50, 176, 14, 6, '#7c756c');
    p.l(lx, top, state === 'fixed' ? tx : lx + 8, top - 16, steel, 2);
    if (state === 'fixed') { p.e(50, 56, 9, 11, '#c9c2b0'); p.e(48, 56, 5, 7, '#a59e8d'); p.l(50, 56, 60, 56, '#555', 1); p.r(34, 2, 5, 5, '#e5533f'); }
    else { p.e(54, 108, 10, 6, '#98907f'); p.l(48, 90, 54, 104, '#333', 1); p.r(lx + 6, top - 18, 4, 4, '#5a2b22'); }
    p.r(20, 150, 16, 14, '#56605f'); p.r(23, 153, 10, 3, state === 'fixed' ? '#9fd36a' : '#2e3433'); p.r(24, 158, 3, 3, '#e3b04b'); p.r(30, 158, 3, 3, '#c4663c');
  });
  else if (id === 'bench') c = sprite(66, 48, function (p) {
    planks(p, 2, 18, 62, 9, '#9a6e44', 16); p.r(6, 27, 5, 18, '#6c4a2e'); p.r(55, 27, 5, 18, '#6c4a2e'); p.r(10, 34, 46, 4, '#6c4a2e');
    p.r(8, 9, 12, 9, '#6d7478'); p.r(11, 6, 6, 4, '#8b9296'); p.l(26, 16, 40, 9, '#9aa0a4', 2); p.r(39, 6, 5, 6, '#b5643a');
    p.e(52, 14, 5, 4, '#8a4a2c'); p.e(52, 14, 2, 2, '#3a241a');
  });
  else if (id === 'barrel') c = sprite(32, 40, function (p) {
    p.r(6, 8, 20, 30, '#6d5134'); p.r(5, 14, 22, 3, '#575c60'); p.r(5, 30, 22, 3, '#575c60'); p.r(10, 10, 2, 26, '#805f3d'); p.r(18, 10, 2, 26, '#5a4129');
    p.e(16, 8, 10, 3, '#40596a'); p.e(14, 7, 5, 1, '#7fa7bd');
  });
  else if (id === 'pump') c = sprite(40, 56, function (p) {
    var iron = state === 'fixed' ? '#4f7c6d' : '#7a4a34';
    p.r(6, 46, 28, 8, '#8d877d'); p.r(14, 18, 10, 30, iron); p.e(19, 17, 7, 4, tint(iron, 0.15)); p.r(17, 8, 4, 8, iron);
    if (state === 'fixed') { p.l(19, 10, 35, 17, '#3f5a50', 3); p.r(32, 16, 5, 4, '#c9a35a'); p.r(23, 24, 10, 4, iron); p.r(30, 27, 4, 5, iron); p.r(31, 33, 2, 13, '#79c3e8'); p.r(25, 44, 13, 4, '#4f9cc8'); }
    else { p.l(19, 10, 6, 30, '#5a3a2a', 3); p.r(23, 24, 8, 4, iron); p.p(17, 30, '#b5643a'); p.p(21, 38, '#b5643a'); }
  });
  else if (id === 'fire') c = sprite(36, 26, function (p) {
    for (var a = 0; a < 9; a++) p.e(18 + Math.round(Math.cos(a * 0.698) * 13), 15 + Math.round(Math.sin(a * 0.698) * 7), 3, 2, a % 2 ? '#8a857d' : '#716c65');
    p.l(9, 18, 26, 12, '#6a4428', 3); p.l(10, 12, 27, 18, '#7c5232', 3); p.r(14, 14, 8, 3, '#2a1c14');
  });
  else if (id === 'table') c = sprite(68, 46, function (p) {
    planks(p, 6, 12, 56, 12, '#a07448', 14); p.r(10, 24, 4, 14, '#6c4a2e'); p.r(54, 24, 4, 14, '#6c4a2e');
    p.r(2, 32, 64, 5, '#8a6440'); p.r(6, 37, 3, 7, '#5d4029'); p.r(59, 37, 3, 7, '#5d4029');
    p.e(18, 14, 5, 2, '#c9c2b0'); p.e(18, 13, 3, 1, '#b56a3a'); p.e(34, 16, 5, 2, '#c9c2b0'); p.e(50, 14, 5, 2, '#c9c2b0'); p.e(50, 13, 3, 1, '#b56a3a');
    p.r(40, 6, 5, 8, '#8c959a');
  });
  else if (id === 'tents') c = sprite(100, 76, function (p) {
    [[2, 8, '#a99a72'], [50, 16, '#8d9372']].forEach(function (t) {
      var x = t[0], y = t[1], col = t[2];
      for (var i = 0; i < 48; i++) p.r(x + 24 - i / 2, y + i, i + 1, 1, col);
      for (var j = 0; j < 48; j++) p.r(x + 24 + j / 4, y + j, j / 4 + 1, 1, tint(col, -0.18));
      for (var k = 0; k < 26; k++) p.r(x + 22 - k / 4, y + 22 + k, k / 2 + 3, 1, '#3a3026');
      p.r(x + 23, y - 5, 2, 8, '#6c4a2e'); p.r(x, y + 48, 48, 3, tint(col, -0.35));
    });
  });
  else if (id === 'clinic') c = sprite(104, 96, function (p) {
    planks(p, 8, 46, 88, 44, '#d8d0bc', 22);
    for (var i = 0; i < 30; i++) p.r(8 - i / 3 + 8, 16 + i, 72 + i * 2 / 3, 1, '#c8bfa8');
    p.r(2, 44, 100, 6, '#a69d88'); p.r(44, 22, 16, 16, '#e8e2d2'); p.r(49, 24, 6, 12, '#c8473a'); p.r(46, 27, 12, 6, '#c8473a');
    p.r(38, 58, 28, 32, '#4a3c30'); p.r(40, 60, 11, 30, '#2c231c'); p.r(14, 60, 16, 12, '#8fb3c4'); p.r(74, 60, 16, 12, '#8fb3c4');
    p.r(12, 80, 20, 6, '#8a6440'); p.e(18, 78, 3, 3, '#5f8a4a'); p.r(24, 74, 4, 6, '#b7d8e0');
  });
  else if (id === 'shop') c = sprite(108, 96, function (p) {
    p.r(10, 34, 6, 56, '#6c4a2e'); p.r(92, 34, 6, 56, '#6c4a2e');
    for (var i = 0; i < 22; i++) p.r(2 + i / 4, 14 + i, 104 - i / 2, 1, '#7d8a90');
    for (var x = 8; x < 104; x += 9) p.r(x, 16, 2, 19, '#66737a');
    p.r(2, 36, 104, 4, '#8a4a2c');
    p.r(16, 40, 76, 30, '#4b3b2c'); p.l(24, 46, 24, 62, '#9aa0a4', 2); p.r(21, 44, 7, 5, '#9aa0a4'); p.e(40, 52, 7, 7, '#8a6a4a'); p.e(40, 52, 2, 2, '#4b3b2c');
    p.l(56, 46, 68, 62, '#b5643a', 3); p.r(74, 48, 12, 8, '#c9a35a');
    planks(p, 16, 66, 76, 9, '#9a6e44', 19); p.r(20, 75, 5, 15, '#6c4a2e'); p.r(84, 75, 5, 15, '#6c4a2e'); p.r(40, 58, 14, 8, '#6d7478');
  });
  else if (id === 'shed') c = sprite(104, 96, function (p) {
    planks(p, 12, 40, 80, 50, '#8e6641', 10);
    for (var i = 0; i < 26; i++) p.r(34 - i, 14 + i, 36 + i * 2, 1, '#8c3d32');
    p.r(6, 38, 92, 5, '#6f2f27'); p.r(40, 56, 24, 34, '#4a3322'); p.r(58, 72, 3, 3, '#d8b45a');
    [16, 72].forEach(function (x) { p.r(x, 54, 16, 2, '#5d4029'); p.r(x, 68, 16, 2, '#5d4029'); for (var j = 0; j < 3; j++) { p.r(x + 1 + j * 5, 47, 4, 7, '#a9d0c2'); p.r(x + 1 + j * 5, 61, 4, 7, '#d7c38a'); } });
  });
  else if (id === 'pharmacy') c = sprite(168, 128, function (p) {
    planks(p, 6, 30, 156, 94, '#b4ab9a', 26);
    for (var y = 36; y < 120; y += 10) p.r(6, y, 156, 1, '#9e9584');
    p.r(2, 22, 164, 10, '#8a8274'); p.r(10, 12, 60, 12, '#8a8274'); p.r(96, 16, 48, 8, '#8a8274');
    p.r(46, 40, 76, 20, '#2f4a3c'); p.r(58, 46, 8, 8, '#8fd09a'); p.r(60, 44, 4, 12, '#8fd09a'); p.r(56, 48, 12, 4, '#8fd09a');
    for (var i = 0; i < 6; i++) p.r(74 + i * 7, 47, 5, 7, i === 4 ? '#3c5c4b' : '#cfd8c8');
    p.r(64, 72, 40, 52, '#15110f'); p.r(64, 72, 40, 4, '#554c42');
    [[18, 72], [130, 72]].forEach(function (w) { p.r(w[0], w[1], 24, 24, '#27343a'); p.l(w[0], w[1] + 4, w[0] + 20, w[1] + 22, '#8fb7c6', 1); p.r(w[0] - 2, w[1] + 24, 28, 3, '#8a8274'); });
    p.l(20, 32, 40, 60, '#6c665c', 2); p.l(140, 30, 128, 66, '#6c665c', 2); p.r(130, 110, 30, 14, '#8c847a'); p.r(8, 114, 26, 10, '#777067');
  });
  else if (id === 'depot') c = sprite(168, 128, function (p) {
    planks(p, 6, 34, 156, 90, '#8c5a40', 12);
    for (var i = 0; i < 24; i++) p.r(6 + i * 2.4, 34 - i, 156 - i * 4.8, 1, '#6f7a80');
    p.r(2, 32, 164, 6, '#565f64'); p.r(30, 42, 108, 16, '#e0d2ae');
    for (var j = 0; j < 9; j++) p.r(36 + j * 11, 46, 7, 8, j === 2 || j === 6 ? '#c0b490' : '#5a3020');
    p.r(52, 64, 64, 60, '#15110f'); for (var k = 0; k < 5; k++) p.r(52, 64 + k * 5, 64, 3, '#7d868b'); p.r(52, 89, 64, 2, '#4a5054');
    p.r(18, 76, 22, 18, '#2b3236'); p.r(128, 76, 22, 18, '#2b3236'); p.r(12, 106, 30, 18, '#7a5434'); p.r(14, 98, 18, 9, '#8d6440'); p.r(130, 108, 28, 16, '#6d7478');
  });
  else if (id === 'school') c = sprite(168, 128, function (p) {
    planks(p, 6, 36, 156, 88, '#8a4a36', 14);
    for (var y = 40; y < 120; y += 6) p.r(6, y, 156, 1, '#74402e');
    for (var i = 0; i < 20; i++) p.r(6 + i * 2, 36 - i, 156 - i * 4, 1, '#5a5048');
    p.r(70, 2, 28, 22, '#8a4a36'); p.r(74, 6, 20, 14, '#2a2220'); p.e(84, 14, 5, 5, '#b08a46'); p.r(66, 0, 36, 4, '#5a5048');
    p.r(40, 42, 88, 12, '#e0d2ae'); for (var j = 0; j < 12; j++) p.r(44 + j * 7, 45, 5, 6, j === 6 ? '#e0d2ae' : '#3a2a20');
    p.r(68, 76, 32, 48, '#15110f'); p.r(68, 76, 32, 4, '#554c42'); p.l(84, 80, 84, 124, '#2a2220', 1);
    [[16, 64], [126, 64], [16, 96], [126, 96]].forEach(function (w) { p.r(w[0], w[1], 24, 20, '#27343a'); p.r(w[0] + 11, w[1], 2, 20, '#5a5048'); p.l(w[0] + 2, w[1] + 3, w[0] + 9, w[1] + 15, '#8fb7c6', 1); });
    p.r(124, 112, 36, 12, '#6d7478'); p.l(10, 118, 40, 112, '#4a3a2a', 3);
  });
  else if (id === 'car') c = sprite(100, 62, function (p) {
    p.r(10, 26, 80, 22, '#9a5434'); p.r(24, 10, 48, 18, '#8a4a2e'); p.r(29, 14, 17, 12, '#28333a'); p.r(50, 14, 18, 12, '#28333a');
    p.l(31, 16, 40, 24, '#6b8a96', 1); p.r(10, 36, 80, 3, '#7a3f28'); p.r(84, 29, 6, 6, '#d8c27a'); p.r(10, 30, 4, 6, '#a63a2a');
    p.e(26, 50, 9, 9, '#1c1918'); p.e(26, 50, 4, 4, '#6d7478'); p.e(74, 53, 9, 5, '#1c1918'); p.p(40, 30, '#c97a48'); p.r(56, 28, 8, 2, '#c97a48');
  });
  else if (id === 'gate') c = sprite(96, 56, function (p) {
    p.r(4, 6, 8, 48, '#6c4a2e'); p.r(84, 6, 8, 48, '#6c4a2e'); p.r(2, 2, 92, 9, '#8a6440');
    p.r(22, 3, 52, 7, '#e0d2ae'); for (var i = 0; i < 7; i++) p.r(26 + i * 7, 5, 4, 3, '#4a6b2e');
  });
  structCache[key] = c;
  return c;
}
function drawShack(p, state) {
  var cozy = state === 'cozy', broken = state === 'broken';
  var wall = cozy ? '#a9764a' : (broken ? '#6f5040' : '#7d5a44');
  var roof = cozy ? '#a44a38' : (broken ? '#6e4a3a' : '#8a5a42');
  planks(p, 14, 62, 108, 62, wall, cozy ? 9 : 12);
  if (cozy) for (var y = 70; y < 124; y += 9) p.r(14, y, 108, 1, tint(wall, -0.22));
  for (var i = 0; i < 40; i++) {
    var w = 92 + i * 1.0, x = 68 - w / 2;
    p.r(x, 24 + i, w, 1, i % 8 < 2 ? tint(roof, -0.2) : roof);
  }
  for (var rx = 24; rx < 116; rx += 10) p.r(rx, 28, 1, 36, tint(roof, -0.3));
  p.r(4, 63, 128, 5, tint(roof, -0.35));
  if (broken) {
    p.r(72, 30, 26, 16, '#1b1411'); p.r(76, 44, 14, 9, '#1b1411'); p.l(70, 30, 100, 52, '#4a3326', 3); p.l(84, 24, 80, 46, '#4a3326', 2);
    p.r(24, 80, 14, 20, '#1d1613'); p.r(96, 76, 16, 14, '#1d1613'); p.l(94, 92, 116, 74, '#8a6440', 3); p.r(56, 88, 24, 36, '#1f1814'); p.l(56, 90, 80, 122, '#6a4a34', 4);
  } else {
    var lit = cozy ? '#ffd97a' : '#e4b45a';
    p.r(56, 86, 24, 38, cozy ? '#5d3a26' : '#4a3424'); p.r(58, 88, 20, 2, tint(wall, 0.2)); p.r(74, 104, 3, 3, '#d8b45a');
    p.r(24, 82, 20, 18, lit); p.r(33, 82, 2, 18, '#6a452c'); p.r(24, 90, 20, 2, '#6a452c'); p.r(22, 100, 24, 3, '#5d3a26');
    if (cozy) {
      p.r(92, 82, 20, 18, lit); p.r(101, 82, 2, 18, '#6a452c'); p.r(92, 90, 20, 2, '#6a452c'); p.r(90, 100, 24, 3, '#5d3a26');
      p.r(24, 103, 20, 5, '#6b4a2e'); p.r(92, 103, 20, 5, '#6b4a2e');
      for (var f = 0; f < 5; f++) { p.e(26 + f * 4, 103, 2, 2, f % 2 ? '#f49ac1' : '#ffe15a'); p.e(94 + f * 4, 103, 2, 2, f % 2 ? '#bfe0ff' : '#f49ac1'); }
      p.r(100, 10, 12, 30, '#8d7f74'); p.r(98, 8, 16, 5, '#6d625a');
      for (var s = 0; s < 4; s++) p.r(46 + s * 2, 124 - s * 2, 44 - s * 4, 2, '#8d877d');
    } else {
      p.r(92, 78, 22, 24, '#8b9093'); p.p(94, 80, '#333'); p.p(111, 99, '#333'); p.l(92, 90, 114, 90, '#6d7478', 1);
      p.r(72, 34, 28, 18, '#56706a'); p.l(72, 34, 100, 52, '#415650', 1);
    }
  }
}

/* ---------- decorations ---------- */
var decorSprites = {};
function makeDecor() {
  decorSprites.fence = sprite(32, 34, function (p) { p.r(2, 12, 5, 20, '#9a7048'); p.r(25, 12, 5, 20, '#9a7048'); p.r(13, 14, 5, 18, '#8a6440'); p.r(0, 17, 32, 4, '#a87c52'); p.r(0, 26, 32, 4, '#a87c52'); });
  decorSprites.lamp = sprite(32, 58, function (p) { p.r(14, 18, 4, 38, '#575c60'); p.r(9, 52, 14, 4, '#6d7478'); p.r(9, 6, 14, 14, '#ffd97a'); p.r(8, 3, 16, 4, '#8a4a2c'); p.r(8, 19, 16, 3, '#8a4a2c'); p.r(15, 6, 2, 14, '#a9763c'); });
  decorSprites.planter = sprite(32, 32, function (p) {
    p.r(3, 19, 26, 11, '#8a6440'); p.r(3, 22, 26, 1, '#6c4a2e'); p.r(5, 30, 3, 2, '#5d4029'); p.r(24, 30, 3, 2, '#5d4029');
    for (var i = 0; i < 6; i++) { p.e(6 + i * 4, 17, 3, 3, '#4f8a34'); p.e(6 + i * 4, 12 + (i % 3) * 2, 2, 2, ['#f49ac1', '#ffe15a', '#ff8a4a', '#bfe0ff'][i % 4]); }
  });
  decorSprites.bench = sprite(34, 28, function (p) { planks(p, 2, 6, 30, 6, '#a07448', 30); planks(p, 2, 15, 30, 6, '#a07448', 30); p.r(4, 21, 4, 6, '#5d4029'); p.r(26, 21, 4, 6, '#5d4029'); p.r(4, 10, 3, 6, '#6c4a2e'); p.r(27, 10, 3, 6, '#6c4a2e'); });
  decorSprites.shroom = sprite(34, 30, function (p) {
    p.r(3, 18, 28, 9, '#6a4a30'); p.e(31, 22, 2, 4, '#b88a58'); p.l(6, 22, 26, 22, '#533722', 1);
    [[9, 14, 5], [18, 11, 6], [26, 16, 4]].forEach(function (m) { p.r(m[0] - 1, m[1], 3, 7, '#e8dcc0'); p.e(m[0], m[1], m[2], 3, '#c9b99a'); p.p(m[0] - 2, m[1] - 2, '#f5eedc'); });
  });
  decorSprites.sprinkler = sprite(32, 28, function (p) { p.r(14, 12, 4, 14, '#7d8a90'); p.r(9, 24, 14, 3, '#575c60'); p.r(8, 10, 16, 3, '#b5643a'); p.r(13, 6, 6, 5, '#c9a35a'); });
}

/* ---------- item icons (24x24) ---------- */
var iconCache = {};
function packet(p, c) { p.r(6, 3, 13, 18, '#d9c49a'); p.r(6, 3, 13, 4, '#b59a6c'); p.e(12, 13, 4, 4, c); p.p(11, 11, '#fff'); }
var ITEM_DRAW = {
  scrap: function (p) { p.r(4, 12, 14, 8, '#96583a'); p.l(5, 14, 20, 4, '#9aa2a8', 3); p.e(8, 9, 4, 4, '#b06a3e'); p.e(8, 9, 1, 1, '#3a241a'); },
  wood: function (p) { p.r(4, 7, 16, 6, '#8a5e38'); p.e(20, 10, 2, 3, '#c49060'); p.r(2, 14, 16, 6, '#7a5030'); p.e(18, 17, 2, 3, '#c49060'); },
  part: function (p) { p.e(12, 12, 7, 7, '#8fa0a8'); for (var a = 0; a < 8; a++) p.r(11 + Math.round(Math.cos(a * 0.785) * 8), 11 + Math.round(Math.sin(a * 0.785) * 8), 3, 3, '#8fa0a8'); p.e(12, 12, 3, 3, '#3b4448'); },
  s_mustard: function (p) { packet(p, '#f1cf3a'); },
  s_scrub: function (p) { packet(p, '#e8952c'); },
  s_potato: function (p) { p.e(10, 14, 6, 5, '#c79a5e'); p.e(16, 9, 4, 4, '#b98c52'); p.p(8, 12, '#f4f1e6'); p.p(17, 8, '#f4f1e6'); p.r(11, 7, 1, 4, '#6cab45'); },
  s_bean: function (p) { packet(p, '#8fbf48'); },
  s_moon: function (p) { packet(p, '#9fd0ff'); },
  greens: function (p) { p.e(9, 12, 5, 7, '#5f9c3c'); p.e(15, 11, 5, 7, '#4b8230'); p.l(12, 6, 12, 21, '#cfe39a', 1); },
  bloom: function (p) { for (var a = 0; a < 8; a++) p.e(12 + Math.round(Math.cos(a * 0.785) * 6), 12 + Math.round(Math.sin(a * 0.785) * 6), 3, 3, '#f0a232'); p.e(12, 12, 4, 4, '#6a3d1c'); },
  compost: function (p) { p.e(12, 16, 9, 5, '#5a3d26'); p.e(12, 13, 6, 4, '#6e4c30'); p.p(9, 12, '#a6c45a'); p.p(15, 15, '#e8c35a'); p.p(12, 10, '#a6c45a'); },
  potato: function (p) { p.e(12, 13, 8, 6, '#c2955a'); p.p(9, 11, '#8a6436'); p.p(15, 14, '#8a6436'); p.p(11, 10, '#e2bc82'); },
  bean: function (p) { p.l(5, 7, 14, 19, '#8fbf48', 4); p.l(12, 4, 20, 15, '#79a93a', 4); p.p(8, 11, '#c8e38c'); p.p(11, 15, '#c8e38c'); },
  moonpetal: function (p) { p.l(12, 22, 12, 12, '#4a7a58', 2); [[8, 9], [16, 9], [12, 5], [10, 14], [14, 14]].forEach(function (q) { p.e(q[0], q[1], 3, 3, '#c2e2ff'); }); p.e(12, 10, 2, 2, '#ffe9a0'); },
  bouquet: function (p) { p.l(12, 22, 7, 9, '#4a7a58', 1); p.l(12, 22, 17, 9, '#4a7a58', 1); p.l(12, 22, 12, 6, '#4a7a58', 1); p.e(7, 8, 4, 4, '#c2e2ff'); p.e(17, 8, 4, 4, '#c2e2ff'); p.e(12, 5, 4, 4, '#dff0ff'); p.r(9, 16, 7, 3, '#c8473a'); },
  roast: function (p) { p.e(12, 15, 9, 5, '#a8703a'); p.r(8, 12, 8, 3, '#f2d27a'); p.l(9, 3, 9, 8, '#eee', 1); p.l(14, 2, 14, 7, '#eee', 1); },
  stew: function (p) { p.e(12, 15, 9, 6, '#c9c2b0'); p.r(3, 11, 19, 3, '#e2dccb'); p.r(5, 10, 15, 3, '#a8562e'); p.p(8, 10, '#8fbf48'); p.p(13, 11, '#e2bc82'); p.p(16, 10, '#8fbf48'); p.l(10, 3, 10, 7, '#eee', 1); },
  peaches: function (p) { p.r(6, 4, 13, 17, '#b8bfc2'); p.r(6, 8, 13, 9, '#e8a54a'); p.e(12, 12, 3, 3, '#ff8a3c'); p.r(6, 4, 13, 2, '#8d969a'); },
  coffee: function (p) { p.r(6, 4, 13, 17, '#6c4a2e'); p.r(6, 9, 13, 8, '#d9c49a'); p.e(12, 13, 2, 3, '#6c4a2e'); p.r(6, 3, 13, 3, '#8d969a'); },
  gear: function (p) { p.e(12, 12, 7, 7, '#d5a94a'); for (var a = 0; a < 10; a++) p.r(11 + Math.round(Math.cos(a * 0.628) * 8), 11 + Math.round(Math.sin(a * 0.628) * 8), 3, 3, '#d5a94a'); p.e(12, 12, 3, 3, '#6a4a1c'); p.p(9, 8, '#fff0b8'); },
  photo: function (p) { p.r(3, 5, 18, 15, '#e9e0cc'); p.r(5, 7, 14, 9, '#8fb3c4'); p.r(5, 12, 14, 4, '#7aa04a'); p.e(10, 11, 2, 2, '#c99270'); p.e(15, 11, 2, 2, '#8a5a3a'); },
  fieldbook: function (p) { p.r(5, 4, 15, 17, '#4f6e3a'); p.r(5, 4, 3, 17, '#3c5630'); p.r(18, 6, 2, 13, '#e9e0cc'); p.e(13, 11, 3, 3, '#cfe39a'); },
  musicbox: function (p) { p.r(4, 10, 16, 11, '#8a4a5a'); p.r(4, 8, 16, 3, '#a9606e'); p.l(20, 14, 23, 11, '#d5a94a', 1); p.e(9, 5, 2, 2, '#f2d27a'); p.r(11, 2, 1, 4, '#f2d27a'); },
  medkit: function (p) { p.r(3, 8, 18, 13, '#cfd5d6'); p.r(8, 5, 8, 3, '#8d969a'); p.r(3, 13, 18, 3, '#4f8a4a'); p.r(10, 10, 4, 9, '#4f8a4a'); },
  binder: function (p) { p.r(5, 3, 15, 19, '#3f5f8a'); p.r(8, 6, 9, 5, '#e9e0cc'); p.r(5, 3, 2, 19, '#2e466a'); p.l(9, 15, 17, 15, '#a9c4e0', 1); p.l(9, 18, 15, 18, '#a9c4e0', 1); },
  seedjar: function (p) { p.r(6, 7, 13, 15, '#bfe0d8'); p.r(7, 3, 11, 4, '#b5643a'); p.r(8, 14, 9, 7, '#8a6a3a'); p.r(8, 9, 9, 4, '#e9e0cc'); },
  hat: function (p) { p.e(12, 16, 11, 4, '#b08a46'); p.e(12, 11, 7, 5, '#c49e58'); p.r(5, 12, 15, 2, '#7c3b2a'); },
  fuelpump: function (p) { p.r(4, 8, 14, 11, '#5a5f66'); p.r(6, 10, 10, 3, '#8d969a'); p.e(18, 13, 3, 3, '#3b4448'); p.l(18, 13, 22, 6, '#2a2a2a', 2); p.r(4, 19, 14, 2, '#3b4448'); p.p(8, 15, '#c8473a'); },
  songbook: function (p) { p.r(4, 3, 16, 19, '#7a3a34'); p.r(6, 5, 12, 15, '#e9e0cc'); p.r(8, 8, 7, 1, '#3a2a20'); p.r(8, 11, 7, 1, '#3a2a20'); p.e(9, 15, 1, 1, '#3a2a20'); p.r(10, 12, 1, 4, '#3a2a20'); p.e(14, 16, 1, 1, '#3a2a20'); p.r(15, 13, 1, 4, '#3a2a20'); p.e(17, 19, 3, 2, 'rgba(120,90,60,.5)'); },
  fish: function (p) { p.e(11, 12, 8, 4, '#8fa6b2'); p.e(11, 13, 7, 2, '#c9d6dc'); p.r(18, 8, 3, 9, '#7a92a0'); p.p(6, 11, '#1e1713'); for (var s = 8; s < 16; s += 3) p.p(s, 10, '#d88a7a'); },
  grilled: function (p) { p.e(12, 16, 10, 4, '#c9c2b0'); p.e(12, 13, 8, 4, '#b07a3e'); p.r(19, 10, 3, 7, '#8a5a2a'); for (var s = 7; s < 17; s += 3) p.l(s, 10, s + 2, 16, '#5a3a1e', 1); p.p(6, 12, '#1e1713'); },
  logbook: function (p) { p.r(4, 4, 16, 18, '#3a4a3e'); p.r(6, 6, 12, 14, '#c9c2a8'); p.r(8, 9, 8, 1, '#5a5048'); p.r(8, 12, 8, 1, '#5a5048'); p.e(12, 16, 3, 2, '#c8473a'); p.r(4, 4, 2, 18, '#2a3a2e'); },
  classnotes: function (p) { p.r(3, 6, 12, 14, '#e0a03a'); p.r(8, 4, 12, 14, '#7ab0d8'); p.r(5, 9, 12, 13, '#e9e0cc'); p.r(7, 12, 8, 1, '#3a2a20'); p.r(7, 15, 6, 1, '#3a2a20'); p.e(15, 18, 2, 2, '#c8473a'); },
  minnow: function (p) { p.e(12, 13, 6, 2, '#b9c6cc'); p.e(12, 12, 5, 1, '#e3ebee'); p.r(17, 11, 2, 5, '#93a4ac'); p.p(8, 12, '#1e1713'); },
  perch: function (p) { p.e(11, 13, 8, 5, '#9aa04a'); p.e(11, 15, 7, 2, '#d9c58a'); for (var s = 6; s < 17; s += 3) p.r(s, 9, 1, 7, '#4f5a2a'); p.r(4, 8, 9, 2, '#c8473a'); p.r(18, 9, 3, 9, '#7a8a3a'); p.p(5, 12, '#1e1713'); },
  catfish: function (p) { p.e(12, 14, 9, 4, '#5a5048'); p.e(12, 16, 8, 2, '#8a7e6e'); p.r(19, 11, 3, 8, '#4a4038'); p.p(5, 13, '#e9e0cc'); p.l(4, 15, 1, 19, '#3a3028', 1); p.l(5, 15, 3, 20, '#3a3028', 1); },
  eel: function (p) { for (var s = 0; s < 18; s++) p.r(3 + s, 12 + Math.round(Math.sin(s * 0.6) * 3), 2, 3, s % 4 ? '#4a5a3e' : '#3a4a30'); p.p(4, 12, '#e9e0cc'); },
  mossback: function (p) { p.e(11, 13, 10, 6, '#7a7038'); p.e(11, 9, 8, 2, '#4f7a3a'); p.e(11, 16, 8, 2, '#c9b07a'); p.r(20, 8, 3, 11, '#6a6030'); p.p(4, 12, '#d9d4c4'); for (var s = 6; s < 17; s += 3) p.p(s, 13, '#5a5028'); },
  panfish: function (p) { p.e(12, 16, 10, 4, '#3a3a3a'); p.e(12, 15, 8, 3, '#c98a3e'); p.r(19, 12, 3, 5, '#a66a2a'); p.l(2, 16, 0, 22, '#2a2a2a', 2); },
  smoked: function (p) { for (var s = 0; s < 16; s++) p.r(4 + s, 11 + Math.round(Math.sin(s * 0.5) * 2), 2, 4, '#6a3a1e'); p.l(5, 20, 19, 20, '#8a6440', 2); },
  chowder: function (p) { p.e(12, 15, 10, 6, '#6c4a2e'); p.e(12, 13, 8, 3, '#e3d6b0'); p.p(9, 13, '#c98a3e'); p.p(14, 12, '#c98a3e'); p.p(12, 14, '#8a9a4a'); p.r(9, 4, 1, 5, 'rgba(255,255,255,.4)'); p.r(14, 3, 1, 6, 'rgba(255,255,255,.4)'); },
  berries: function (p) { [[8, 13], [13, 11], [16, 15], [11, 16], [14, 19], [8, 18]].forEach(function (q) { p.e(q[0], q[1], 3, 3, '#5a2a4a'); p.p(q[0] - 1, q[1] - 1, '#c2688a'); }); p.e(12, 7, 4, 2, '#5a7e3e'); }
};
function itemIcon(id) {
  if (!iconCache[id]) iconCache[id] = sprite(24, 24, function (p) { (ITEM_DRAW[id] || ITEM_DRAW.scrap)(p); });
  return iconCache[id];
}
function iconEl(id, px) {
  var c = mkCanvas(24, 24);
  c.className = 'px';
  c.getContext('2d').drawImage(itemIcon(id), 0, 0);
  c.style.width = c.style.height = (px || 36) + 'px';
  return c;
}
var UI_DRAW = {
  hand: function (p) { p.r(5, 7, 7, 7, '#e8bd94'); p.r(5, 3, 2, 5, '#e8bd94'); p.r(7, 2, 2, 6, '#e8bd94'); p.r(9, 3, 2, 5, '#e8bd94'); p.r(11, 5, 2, 4, '#e8bd94'); p.r(3, 8, 3, 3, '#e8bd94'); },
  hoe: function (p) { p.l(3, 13, 11, 3, '#b98452', 2); p.r(9, 2, 5, 3, '#b8c0c4'); p.r(12, 4, 3, 4, '#b8c0c4'); },
  can: function (p) { p.r(3, 7, 8, 7, '#7fa9c4'); p.r(5, 4, 4, 2, '#5d87a2'); p.l(11, 9, 14, 5, '#7fa9c4', 2); p.p(15, 7, '#bfe4ff'); p.p(14, 9, '#bfe4ff'); p.r(1, 8, 2, 4, '#5d87a2'); },
  bag: function (p) { p.r(3, 6, 10, 8, '#a67c4a'); p.r(3, 6, 10, 3, '#c49a62'); p.r(6, 3, 4, 3, '#7a5a34'); p.p(8, 9, '#f2d27a'); },
  book: function (p) { p.r(3, 2, 10, 12, '#8a3f34'); p.r(4, 3, 8, 10, '#e9e0cc'); p.r(3, 2, 2, 12, '#6a2f27'); p.r(7, 5, 4, 1, '#8a7a5a'); p.r(7, 8, 4, 1, '#8a7a5a'); },
  map: function (p) { p.r(2, 3, 4, 11, '#d9c49a'); p.r(6, 2, 4, 11, '#c4ad7e'); p.r(10, 3, 4, 11, '#d9c49a'); p.l(3, 11, 7, 6, '#c8473a', 1); p.l(7, 6, 12, 9, '#c8473a', 1); p.p(12, 5, '#3a2c22'); p.p(11, 6, '#3a2c22'); },
  menu: function (p) { p.r(3, 4, 10, 2, '#ede7d7'); p.r(3, 8, 10, 2, '#ede7d7'); p.r(3, 12, 10, 2, '#ede7d7'); },
  clear: function (p) { p.e(8, 8, 4, 4, '#ffd34a'); p.r(8, 1, 1, 2, '#ffd34a'); p.r(8, 13, 1, 2, '#ffd34a'); p.r(1, 8, 2, 1, '#ffd34a'); p.r(13, 8, 2, 1, '#ffd34a'); },
  overcast: function (p) { p.e(6, 9, 4, 3, '#b8bec2'); p.e(11, 10, 4, 3, '#a4abb0'); p.e(9, 7, 4, 3, '#c6cbce'); },
  dust: function (p) { p.r(2, 5, 9, 2, '#d9a86a'); p.r(5, 8, 10, 2, '#c4925a'); p.r(1, 11, 8, 2, '#d9a86a'); },
  acid: function (p) { p.e(8, 5, 5, 3, '#9aa06a'); p.r(5, 10, 1, 3, '#cfe35a'); p.r(8, 11, 1, 3, '#cfe35a'); p.r(11, 10, 1, 3, '#cfe35a'); },
  rain: function (p) { p.e(8, 5, 5, 3, '#b8c4cc'); p.r(5, 10, 1, 3, '#7fc4f0'); p.r(8, 11, 1, 3, '#7fc4f0'); p.r(11, 10, 1, 3, '#7fc4f0'); }
};
function uiIcon(name, cv) {
  var g = cv.getContext('2d');
  g.clearRect(0, 0, cv.width, cv.height);
  g.drawImage(sprite(16, 16, function (p) { UI_DRAW[name](p); }, LINE, false), 0, 0);
}
/* small overlays for ground */
var tufts = [];
function makeTufts() {
  for (var v = 0; v < 6; v++) {
    tufts.push(sprite(10, 9, function (p) {
      var rng = makeRng(v * 97 + 5);
      if (v < 4) for (var i = 0; i < 5; i++) { var x = 1 + Math.floor(rng() * 8), h = 2 + Math.floor(rng() * 4); p.l(x, 8, x + (rng() < 0.5 ? -1 : 1), 8 - h, rng() < 0.5 ? '#8cc157' : '#3f6e2a', 1); }
      else { p.r(4, 5, 1, 4, '#3f6e2a'); var col = v === 4 ? '#ffe15a' : '#f6a9c9'; p.r(3, 3, 3, 3, col); p.p(4, 4, '#fff7d0'); p.p(7, 7, '#e9f3ff'); }
    }, false));
  }
}
function makeArt() {
  makeDog(); makeEnemies(); makeCrops(); makeObjects(); makeDecor(); makeTufts();
}
