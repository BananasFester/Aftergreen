/* render: camera, ground, sprites, light, weather */
var cvs = $('game'), ctx = cvs.getContext('2d');
var DPR = 1, VW = 390, VH = 844;
var cam = { x: 0, y: 0, k: 4, free: false, focus: null };
var lightCv = mkCanvas(2, 2), lightG = lightCv.getContext('2d');
var chunks = [], CH_T = 8, CH_PX = CH_T * TS, CH_W = Math.ceil(MW / CH_T), CH_H = Math.ceil(MH / CH_T);
var NOISE, GRAIN, CRACK, BLOT, tilledCv, drops = [], critters = [];

function zoomLimits() { return [Math.max(1, Math.round(DPR * 0.85)), Math.max(2, Math.round(DPR * 2.4))]; }
function resize() {
  DPR = Math.min(3, window.devicePixelRatio || 1);
  /* measure the canvas itself: an installed iPhone app can report a window height that
     leaves out the status bar, which stretches the picture away from where taps land */
  var r = cvs.getBoundingClientRect();
  VW = r.width || window.innerWidth; VH = r.height || window.innerHeight;
  cvs.width = Math.round(VW * DPR); cvs.height = Math.round(VH * DPR);
  var lim = zoomLimits();
  cam.k = clamp(cam.zoomed ? cam.k : Math.round(DPR * 1.3), lim[0], lim[1]);
  if (R) cam.k = ruinZoom();
  else if (ZONE && ZONE.indoor && G && !G.demo) cam.k = roomZoom();
  lightCv.width = Math.max(2, Math.ceil(cvs.width / 4)); lightCv.height = Math.max(2, Math.ceil(cvs.height / 4));
}
var RUIN_TOP = 120;
function ruinZoom() {
  var fit = Math.min(cvs.width / (RW * TS * 0.8), (cvs.height - (RUIN_TOP + 8) * DPR) / (RH * TS));
  return clamp(Math.max(Math.round(DPR), Math.floor(fit)), 1, zoomLimits()[1]);
}
function ruinView(on) {
  if (on) { if (!cam.vk) cam.vk = cam.k; cam.k = ruinZoom(); }
  else if (cam.vk) { cam.k = cam.vk; cam.vk = 0; }
  $('app').classList.toggle('inruin', !!on);
}
function zoomBy(d) { var lim = zoomLimits(); cam.k = clamp(Math.round(cam.k) + d, lim[0], lim[1]); cam.zoomed = true; }
function worldSize() { return R ? [RW * TS, RH * TS] : [MW * TS, MH * TS]; }
function camTarget() {
  if (cam.focus) return cam.focus;
  return R ? [G.rx, G.ry - 14] : [G.px, G.py - 14];
}
function clampCam() {
  var w = worldSize(), vw = cvs.width / cam.k, vh = cvs.height / cam.k;
  /* room to bring the top and bottom rows (and the roads leading off them) clear of the hud */
  var topPad = Math.max(40, 128 * DPR / cam.k), botPad = Math.max(56, 92 * DPR / cam.k);
  cam.x = vw >= w[0] ? (w[0] - vw) / 2 : clamp(cam.x, 0, w[0] - vw);
  if (R || ZONE.indoor) {
    /* keep the whole floor below the HUD when it fits */
    var top = RUIN_TOP * DPR / cam.k, room = vh - top;
    cam.y = room >= w[1] ? -(top + (room - w[1]) / 2) : clamp(cam.y, -top, w[1] - vh + botPad);
    return;
  }
  cam.y = vh >= w[1] ? (w[1] - vh) / 2 : clamp(cam.y, -topPad, w[1] - vh + botPad);
}
/* while a conversation frames the camera, a new focus waits until the talk ends,
   so a scene that lets go of the camera inside its done() isn't undone by sceneEnd */
function focusCam(x, y) {
  var f = x === null || x === undefined ? null : [x, y];
  if (sceneCam) sceneCam.prev = f; else cam.focus = f;
  cam.focusAt = Date.now();
  cam.free = false;
}
function updateCam(dt) {
  /* a focus is for a moment or a conversation: never leave the camera pinned once both are over */
  if (cam.focus && !sceneCam && !dlg.open && !fishing && Date.now() - (cam.focusAt || 0) > 3000) cam.focus = null;
  if (cam.free) { clampCam(); return; }
  var t = camTarget(), tx = t[0] - cvs.width / cam.k / 2, ty = t[1] - cvs.height / cam.k / 2;
  var a = Math.min(1, dt * 7);
  cam.x += (tx - cam.x) * a; cam.y += (ty - cam.y) * a;
  clampCam();
}
function snapCam() {
  var t = camTarget();
  cam.free = false;
  cam.x = t[0] - cvs.width / cam.k / 2; cam.y = t[1] - cvs.height / cam.k / 2;
  clampCam();
}
/* screen point to world point, through the canvas as it is actually shown */
function toWorld(cx, cy) {
  var r = cvs.getBoundingClientRect(), sx = r.width ? cvs.width / r.width : DPR, sy = r.height ? cvs.height / r.height : DPR;
  return [cam.x + (cx - r.left) * sx / cam.k, cam.y + (cy - r.top) * sy / cam.k];
}
/* the canvas changed size without a resize event (iOS does this when an app opens or the toolbar moves) */
function sizeDrifted() {
  var r = cvs.getBoundingClientRect();
  return r.width > 0 && (Math.abs(r.width - VW) > 1 || Math.abs(r.height - VH) > 1);
}

/* ---------- textures ---------- */
function makeTextures() {
  var N = 256, i, x, y;
  NOISE = new Float32Array(N * N); GRAIN = new Float32Array(N * N); CRACK = new Float32Array(N * N); BLOT = new Float32Array(N * N);
  function layer(period, seed) {
    var n = N / period, lat = new Float32Array(n * n);
    for (var j = 0; j < n * n; j++) lat[j] = hash2(j % n, (j / n) | 0, seed);
    return function (x, y) {
      var fx = x / period, fy = y / period, xi = fx | 0, yi = fy | 0, u = fx - xi, v = fy - yi;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      var x1 = (xi + 1) % n, y1 = (yi + 1) % n;
      var a = lat[yi * n + xi], b = lat[yi * n + x1], c = lat[y1 * n + xi], d = lat[y1 * n + x1];
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
  }
  var a = layer(32, 1), b = layer(16, 2), c = layer(8, 3), d = layer(64, 4), e = layer(16, 5);
  for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
    i = y * N + x;
    NOISE[i] = a(x, y) * 0.5 + b(x, y) * 0.3 + c(x, y) * 0.2;
    BLOT[i] = d(x, y) * 0.65 + e(x, y) * 0.35;
    GRAIN[i] = hash2(x >> 1, y >> 1, 9);
  }
  var cell = 16, nc = N / cell, pts = [];
  for (i = 0; i < nc * nc; i++) pts.push([hash2(i, 1, 31) * cell, hash2(i, 2, 31) * cell]);
  for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
    var wx = x + (NOISE[y * N + x] - 0.5) * 9, wy = y + (BLOT[y * N + x] - 0.5) * 9;
    var cx = Math.floor(wx / cell), cy = Math.floor(wy / cell), f1 = 999, f2 = 999;
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      var gx = cx + dx, gy = cy + dy, p = pts[((gy % nc) + nc) % nc * nc + ((gx % nc) + nc) % nc];
      var ddx = gx * cell + p[0] - wx, ddy = gy * cell + p[1] - wy, dd = Math.sqrt(ddx * ddx + ddy * ddy);
      if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd;
    }
    CRACK[y * N + x] = f2 - f1;
  }
  tilledCv = {};
}
/* turned soil: lumpy furrows; neighbouring beds join, open sides stay ragged and round */
function tilledSprite(wet, variant, mask) {
  var c = mkCanvas(32, 32), g = c.getContext('2d'), img = g.createImageData(32, 32), d = img.data;
  var base = wet ? [70, 47, 34] : [110, 78, 52];
  var up = !(mask & 1), right = !(mask & 2), down = !(mask & 4), left = !(mask & 8);
  for (var y = 0; y < 32; y++) for (var x = 0; x < 32; x++) {
    var h = hash2(x, y, 40 + variant), soft = vnoise(x / 4, y / 4, 50 + variant);
    var dl = left ? x : 99, dr = right ? 31 - x : 99, dt = up ? y : 99, db = down ? 31 - y : 99;
    var edge = Math.min(dl, dr, dt, db), cx = Math.min(dl, dr), cy = Math.min(dt, db);
    if (cx < 9 && cy < 9) edge = Math.min(edge, 9 - Math.hypot(9 - cx, 9 - cy));
    var rag = vnoise(x / 2.5, y / 2.5, 60 + variant) * 2.6;
    if (edge < 1 + rag) continue;
    var wave = Math.sin((y + (vnoise(x / 6, y / 9, 70 + variant) - 0.5) * 4) * Math.PI * 2 / 10.6);
    var v = wave * 18 + (soft - 0.5) * 24 + (h - 0.5) * 16;
    if (h > 0.93 && wave > 0) v += 24;
    if (edge < 2.6 + rag) v -= 20;
    var i = (y * 32 + x) * 4;
    d[i] = clamp(base[0] + v, 0, 255); d[i + 1] = clamp(base[1] + v * 0.82, 0, 255); d[i + 2] = clamp(base[2] + v * 0.62, 0, 255); d[i + 3] = 255;
    if (wet && h > 0.975) { d[i] = 132; d[i + 1] = 168; d[i + 2] = 196; }
  }
  g.putImageData(img, 0, 0);
  return c;
}
function tilledFor(x, y, wet) {
  function t(x, y) { return inMap(x, y) && G.plots[idx(x, y)] ? 1 : 0; }
  var mask = t(x, y - 1) | (t(x + 1, y) << 1) | (t(x, y + 1) << 2) | (t(x - 1, y) << 3), v = (x * 7 + y * 3) & 1;
  var key = (mask << 2) | (wet << 1) | v;
  return tilledCv[key] || (tilledCv[key] = tilledSprite(wet, v, mask));
}

/* ---------- ground ---------- */
function markAllDirty() { chunks.forEach(function (c) { if (c) c.dirty = true; }); }
function markTileDirty(i) {
  var x = i % MW, y = (i / MW) | 0;
  for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
    var cx = Math.floor((x + dx) / CH_T), cy = Math.floor((y + dy) / CH_T), c = chunks[cy * CH_W + cx];
    if (c) c.dirty = true;
  }
}
function paintChunk(c, cx, cy) {
  var g = c.cv.getContext('2d'), img = g.createImageData(CH_PX, CH_PX), out = new Uint32Array(img.data.buffer);
  var ox = cx * CH_PX, oy = cy * CH_PX, pond = Z === 'home' ? G.pond : Z === 'creek' ? clamp(0.25 + G.green / 40, 0, 1) : 0, tox = G.tox;
  var indoor = !!ZONE.indoor, pal = ZONE.pal, dash = ZONE.dash || [];
  function T(x, y) { return x < 0 || y < 0 || x >= MW || y >= MH ? (indoor ? 5 : 3) : terrain[y * MW + x]; }
  function X(x, y) { return tox[(y < 0 ? 0 : y >= MH ? MH - 1 : y) * MW + (x < 0 ? 0 : x >= MW ? MW - 1 : x)]; }
  for (var py = 0; py < CH_PX; py++) {
    var wy = oy + py;
    for (var px = 0; px < CH_PX; px++) {
      var wx = ox + px, ni = ((wy & 255) << 8) | (wx & 255);
      var n1 = NOISE[ni], n2 = GRAIN[ni], cr = CRACK[ni], bl = BLOT[ni];
      var jx = wx + (NOISE[((wy & 255) << 8) | ((wx + 91) & 255)] - 0.5) * 20;
      var jy = wy + (NOISE[(((wy + 57) & 255) << 8) | (wx & 255)] - 0.5) * 20;
      var ter = indoor ? T(Math.floor(wx / TS), Math.floor(wy / TS)) : T(Math.floor(jx / TS), Math.floor(jy / TS));
      var r, gg, b, m;
      if (ter === 4) {
        var plank = Math.floor(wy / 8), seam = (wy & 7) === 0, joint = ((wx + plank * 23) % 56) === 0;
        m = (n1 - 0.5) * 22 + (hash2(plank, Math.floor((wx + plank * 23) / 56), 3) - 0.5) * 18 + (n2 - 0.5) * 6;
        r = pal.floor[0] + m; gg = pal.floor[1] + m * 0.85; b = pal.floor[2] + m * 0.7;
        if (seam || joint) { r -= 34; gg -= 30; b -= 26; }
        else if ((wy & 7) === 1) { r += 10; gg += 9; b += 8; }
      } else if (ter === 5) {
        var ty5 = Math.floor(wy / TS), tx5 = Math.floor(wx / TS);
        if (ty5 <= 1 && tx5 > 0 && tx5 < MW - 1) {
          m = (n2 - 0.5) * 10 + (bl - 0.5) * 14;
          r = pal.wall[0] + m; gg = pal.wall[1] + m; b = pal.wall[2] + m;
          if ((wx % 16) === 0) { r -= 16; gg -= 14; b -= 12; }
          var fy = wy - 2 * TS;
          if (fy > -8) { r = pal.wall[0] * 0.55; gg = pal.wall[1] * 0.5; b = pal.wall[2] * 0.48; if (fy > -3) { r -= 14; gg -= 12; b -= 10; } }
          else if (wy < 4) { r -= 30; gg -= 28; b -= 24; }
        } else {
          r = 42 + (n2 - 0.5) * 8; gg = 34 + (n2 - 0.5) * 8; b = 30 + (n2 - 0.5) * 6;
        }
      } else if (ter === 6) {
        m = (n1 - 0.5) * 26 + (n2 - 0.5) * 12;
        r = 124 + m; gg = 100 + m * 0.9; b = 72 + m * 0.7;
        if (n2 > 0.95) { r += 26; gg += 24; b += 20; }
        else if (cr < 0.9 && bl > 0.5) { r -= 16; gg -= 14; b -= 12; }
      } else if (ter === 7) {
        m = (n1 - 0.5) * 18;
        r = 140 + m; gg = 102 + m; b = 64 + m * 0.8;
        if ((wx % 7) === 0) { r -= 40; gg -= 34; b -= 26; }
        if ((wy & 31) < 3 || (wy & 31) > 28) { r = 92; gg = 64; b = 40; }
      } else if (ter === 8) {
        m = (n2 - 0.5) * 14 + (bl - 0.5) * 16;
        r = 120 + m; gg = 116 + m; b = 108 + m;
        if ((wx & 31) === 0 || (wy & 31) === 0) { r -= 22; gg -= 22; b -= 20; }
        else if (cr < 0.8) { r -= 26; gg -= 24; b -= 22; if (X(wx >> 5, wy >> 5) < 40 && n2 > 0.4) { r = 92; gg = 128; b = 56; } }
        if (bl > 0.72 && n1 > 0.6) { r -= 14; gg -= 12; b -= 8; }
      } else if (ter === 2) {
        r = 108 - 56 * pond; gg = 112 + 14 * pond; b = 56 + 108 * pond;
        m = (bl - 0.5) * 36; r += m * 0.6; gg += m; b += m;
        if (((wy + n1 * 26) % 15) < 1.6 && n2 > 0.45) { r += 26; gg += 30; b += 30; }
        if (T(Math.floor(jx / TS), Math.floor((jy - 7) / TS)) !== 2) { r -= 34; gg -= 34; b -= 28; }
        else if (T(Math.floor(jx / TS), Math.floor((jy + 3) / TS)) !== 2) { r += 34; gg += 34; b += 24; }
        if (pond < 0.5 && n2 > 0.985) { r = 188; gg = 190; b = 110; }
      } else if (ter === 3) {
        m = bl * 40; r = 62 + m; gg = 54 + m * 0.9; b = 48 + m * 0.8;
        if (cr < 2.2) { r -= 26; gg -= 24; b -= 20; }
        else if (cr > 7 && n1 > 0.55) { r += 16; gg += 14; b += 12; }
        r += (n2 - 0.5) * 14; gg += (n2 - 0.5) * 14; b += (n2 - 0.5) * 12;
      } else if (ter === 1) {
        m = (n2 - 0.5) * 16 + (n1 - 0.5) * 18; r = 92 + m; gg = 88 + m; b = 82 + m;
        if (cr < 1.1 && bl > 0.42) { r -= 30; gg -= 28; b -= 26; if (X(wx >> 5, wy >> 5) < 34 && n2 > 0.35) { r = 96; gg = 132; b = 58; } }
        for (var dk = 0; dk < dash.length; dk++) {
          var dd = dash[dk], on = dd[0] === 'v' ? Math.abs(wx - dd[1] * TS) < 2 && wy >= dd[2] * TS && wy < dd[3] * TS && (wy % 44) < 22
            : Math.abs(wy - dd[1] * TS) < 2 && wx >= dd[2] * TS && wx < dd[3] * TS && (wx % 44) < 22;
          if (on && n2 > 0.3) { r = 178; gg = 156; b = 88; }
        }
      } else {
        var u = wx / TS - 0.5, v = wy / TS - 0.5, x0 = Math.floor(u), y0 = Math.floor(v), fu = u - x0, fv = v - y0;
        var t = (X(x0, y0) * (1 - fu) + X(x0 + 1, y0) * fu) * (1 - fv) + (X(x0, y0 + 1) * (1 - fu) + X(x0 + 1, y0 + 1) * fu) * fv;
        t += (n1 - 0.5) * 28 + (n2 - 0.5) * 6;
        if (t > 57) {
          r = 108 + n1 * 30; gg = 92 + n1 * 26; b = 78 + n1 * 20;
          if (t > 80 && bl > 0.66) { r = 112 + n1 * 16; gg = 108 + n1 * 16; b = 62; }
          if (cr < 1.25) { r -= 36; gg -= 33; b -= 29; }
          else if (cr < 2.6 && n2 > 0.5) { r += 8; gg += 7; b += 6; }
          else if (n2 > 0.975) { r += 30; gg += 28; b += 26; }
          r += (n2 - 0.5) * 10; gg += (n2 - 0.5) * 10; b += (n2 - 0.5) * 10;
        } else if (t > 34) {
          r = 96 + n1 * 34; gg = 72 + n1 * 30; b = 46 + n1 * 18;
          if (n2 > 0.84 && bl > 0.5) { r = 96; gg = 118; b = 52; }
          else if (n2 < 0.1) { r -= 18; gg -= 15; b -= 12; }
          if (cr < 0.6 && t > 47) { r -= 22; gg -= 20; b -= 16; }
        } else {
          var lush = t < 13;
          r = lush ? 68 : 94; gg = lush ? 126 : 126; b = lush ? 48 : 56;
          m = (bl - 0.5) * 44; r += m * 0.5; gg += m; b += m * 0.3;
          if (n2 > 0.86) { r += 20; gg += 30; b += 8; }
          else if (n2 < 0.12) { r -= 16; gg -= 24; b -= 10; }
          if (lush && n2 > 0.993) { r = 242; gg = 220; b = 110; }
        }
      }
      r = r < 0 ? 0 : r > 255 ? 255 : r | 0; gg = gg < 0 ? 0 : gg > 255 ? 255 : gg | 0; b = b < 0 ? 0 : b > 255 ? 255 : b | 0;
      out[py * CH_PX + px] = (255 << 24) | (b << 16) | (gg << 8) | r;
    }
  }
  g.putImageData(img, 0, 0);
  for (var ty = cy * CH_T - 1; ty < (cy + 1) * CH_T + 1; ty++) for (var tx = cx * CH_T - 1; tx < (cx + 1) * CH_T + 1; tx++) {
    if (!inMap(tx, ty)) continue;
    var ii = idx(tx, ty);
    if (!ground[ii]) continue;
    var tv = tox[ii], h = hash2(tx, ty, 5), sx = tx * TS - ox, sy = ty * TS - oy;
    var jx2 = Math.floor(hash2(tx, ty, 6) * 22), jy2 = Math.floor(hash2(tx, ty, 7) * 22);
    if (tv < 30) {
      if (h < 0.62) g.drawImage(tufts[Math.floor(h * 6.4) % 4], sx + jx2, sy + jy2);
      if (h < 0.3) g.drawImage(tufts[(Math.floor(h * 40)) % 4], sx + 22 - jx2, sy + 24 - jy2);
      if (tv < 14 && hash2(tx, ty, 8) < 0.2) g.drawImage(tufts[4 + (tx & 1)], sx + 24 - jx2, sy + jy2);
    } else if (tv < 52) {
      if (h < 0.09) g.drawImage(tufts[1], sx + jx2, sy + jy2);
    } else if (h < 0.055) {
      var d = hash2(tx, ty, 10);
      if (d < 0.33) { g.fillStyle = '#8b959a'; g.fillRect(sx + jx2, sy + jy2, 6, 4); g.fillStyle = '#b5643a'; g.fillRect(sx + jx2, sy + jy2 + 1, 6, 1); }
      else if (d < 0.66) { g.fillStyle = '#6a3f2c'; g.fillRect(sx + jx2, sy + jy2 + 3, 11, 1); g.fillRect(sx + jx2 + 10, sy + jy2, 1, 4); }
      else { g.fillStyle = '#d8cfbc'; g.fillRect(sx + jx2, sy + jy2, 7, 2); g.fillRect(sx + jx2 - 1, sy + jy2 - 1, 2, 2); g.fillRect(sx + jx2 + 6, sy + jy2 + 1, 2, 2); }
    }
  }
  c.dirty = false;
}
function drawGround() {
  var vw = cvs.width / cam.k, vh = cvs.height / cam.k, budget = 2;
  var x0 = Math.max(0, Math.floor(cam.x / CH_PX)), x1 = Math.min(CH_W - 1, Math.floor((cam.x + vw) / CH_PX));
  var y0 = Math.max(0, Math.floor(cam.y / CH_PX)), y1 = Math.min(CH_H - 1, Math.floor((cam.y + vh) / CH_PX));
  for (var cy = y0; cy <= y1; cy++) for (var cx = x0; cx <= x1; cx++) {
    var k = cy * CH_W + cx, c = chunks[k];
    if (!c) { c = chunks[k] = { cv: mkCanvas(CH_PX, CH_PX), dirty: true }; paintChunk(c, cx, cy); }
    else if (c.dirty && budget > 0) { budget--; paintChunk(c, cx, cy); }
    ctx.drawImage(c.cv, cx * CH_PX, cy * CH_PX);
  }
}

/* ---------- entities ---------- */
function shadow(x, y, rx, ry) {
  ctx.fillStyle = 'rgba(20,12,8,.28)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
var WALK_SEQ = [1, 0, 2, 0];
function drawPerson(L, x, y, dir, moving, dist) {
  var f = moving ? WALK_SEQ[Math.floor(dist / 10) % 4] : 0;
  shadow(x, y, 9, 3.5);
  ctx.drawImage(charSprite(L, dir, f), Math.round(x - 12), Math.round(y - 36));
}
function drawDog() {
  var d = G.dog;
  if (!d) return;
  var f = dogRun.moving ? Math.floor(dogRun.dist / 9) % 3 : (dogRun.idle > 2.5 ? 3 : 0);
  shadow(d.x, d.y, 10, 3);
  ctx.drawImage(dogFrames[dogRun.dir][f], Math.round(d.x - 15), Math.round(d.y - 22));
}
function npcNews(id) {
  var n = G.npc[id], h = hearts(id), q = TALK[id].quest;
  if ((h >= 2 && !n.seen[2]) || (h >= 4 && !n.seen[4]) || (h >= 6 && !n.seen[6])) return '!';
  if (count(q.item) > 0 && n.quest < 2) return '!';
  if (G.built[q.project] && n.quest < 4) return '!';
  if (n.quest === 0 && (h >= 1 || G.day >= n.arrived + 2)) return '!';
  if (TALK[id].promise && n.court && !n.partner && h >= 8 && n.seen.promise !== G.day) return '♥';
  if (n.talk !== G.day) return '…';
  return '';
}
function bubble(x, y, s, t) {
  var by = y + Math.sin(t * 3) * 1.5;
  ctx.fillStyle = '#1e1713'; ctx.fillRect(x - 8, by - 8, 16, 15); ctx.fillRect(x - 2, by + 7, 4, 2);
  ctx.fillStyle = s === '!' ? '#f2b447' : '#ede7d7'; ctx.fillRect(x - 7, by - 7, 14, 13); ctx.fillRect(x - 1, by + 6, 2, 2);
  ctx.fillStyle = s === '♥' ? '#d8486a' : '#1e1713';
  ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, s === '…' ? by - 3 : by);
}
function drawValley(t) {
  var k = cam.k, vw = cvs.width / k, vh = cvs.height / k;
  ctx.setTransform(k, 0, 0, k, -Math.round(cam.x * k), -Math.round(cam.y * k));
  drawGround();
  var x0 = Math.max(0, Math.floor(cam.x / TS) - 2), x1 = Math.min(MW - 1, Math.floor((cam.x + vw) / TS) + 2);
  var y0 = Math.max(0, Math.floor(cam.y / TS) - 1), y1 = Math.min(MH - 1, Math.floor((cam.y + vh) / TS) + 6);
  var list = [], x, y, i;
  for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) {
    i = idx(x, y);
    if (terrain[i] === 2 && !reduceMotion) {
      var ph = (t * 0.6 + hash2(x, y, 12) * 7) % 3;
      if (ph < 1) { ctx.fillStyle = 'rgba(230,245,230,' + (0.32 * Math.sin(ph * Math.PI)) + ')'; ctx.fillRect(x * TS + 6 + ph * 8, y * TS + 8 + hash2(x, y, 13) * 18, 9, 1.5); }
    }
    var pl = G.plots[i];
    if (pl) ctx.drawImage(tilledFor(x, y, pl.w ? 1 : 0), x * TS, y * TS);
  }
  queue.forEach(function (q, n) {
    if (q.tx === undefined || q.kind === 'walk') return;
    ctx.strokeStyle = n === 0 ? '#ffe08a' : 'rgba(255,235,170,.55)'; ctx.lineWidth = 1.5;
    var X = q.tx * TS + 3, Y = q.ty * TS + 3, S_ = TS - 6, c = 6;
    ctx.beginPath();
    ctx.moveTo(X, Y + c); ctx.lineTo(X, Y); ctx.lineTo(X + c, Y);
    ctx.moveTo(X + S_ - c, Y); ctx.lineTo(X + S_, Y); ctx.lineTo(X + S_, Y + c);
    ctx.moveTo(X + S_, Y + S_ - c); ctx.lineTo(X + S_, Y + S_); ctx.lineTo(X + S_ - c, Y + S_);
    ctx.moveTo(X + c, Y + S_); ctx.lineTo(X, Y + S_); ctx.lineTo(X, Y + S_ - c);
    ctx.stroke();
  });
  if (placing) {
    ctx.strokeStyle = 'rgba(255,240,190,.28)'; ctx.lineWidth = 1;
    for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) { i = idx(x, y); if (farmable[i] && !G.objs[i] && !G.decor[i] && !G.plots[i]) ctx.strokeRect(x * TS + 4, y * TS + 4, TS - 8, TS - 8); }
  }
  for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) {
    i = idx(x, y);
    var p2 = G.plots[i], o = G.objs[i], dc = G.decor[i];
    if (p2 && p2.c) list.push({ y: y * TS + 24, x: x * TS, cv: cropSprites[p2.c][plotStage(p2)], dx: 0, dy: y * TS - 8 });
    if (o) {
      var arr = objSprites[o[0]], cv = o[0] === OBJ.BUSH ? arr[(o[1] ? 2 : 0) + (o[2] & 1)] : arr[o[2] % arr.length];
      var sh = shakes[i] ? Math.sin(shakes[i] * 70) * 2.5 : 0;
      list.push({ y: y * TS + 26, cv: cv, x: x * TS + TS / 2 - cv.width / 2 + sh, dx: 0, dy: (y + 1) * TS - cv.height, sw: o[0] === OBJ.TREE || o[0] === OBJ.DEADTREE ? [x * TS + 16, y * TS + 28, o[0] === OBJ.TREE ? 16 : 10] : null });
    }
    if (dc) { var dv = decorSprites[dc]; list.push({ y: y * TS + 27, cv: dv, x: x * TS + TS / 2 - dv.width / 2, dx: 0, dy: (y + 1) * TS - dv.height, sw: dc === 'sprinkler' ? null : [x * TS + 16, y * TS + 29, 11] }); }
  }
  if (ZONE.indoor) drawRoomDecor();
  shownStructs().forEach(function (s) {
    var b = structBox(s);
    if (b.x > cam.x + vw || b.x + b.cv.width < cam.x || b.y > cam.y + vh || b.y + b.cv.height < cam.y) return;
    var flat = s.id === 'bridge' || s.id === 'dock' || s.f === 'rug';
    list.push({ y: flat ? (s.y * TS - 40) : (s.y + s.h) * TS - (s.id === 'fire' ? 10 : 4), cv: b.cv, x: b.x, dx: 0, dy: b.y, sw: s.id === 'fire' || s.id === 'barrel' || s.id === 'pump' || s.id === 'slamp' ? [s.x * TS + 16, (s.y + 1) * TS - 4, 14] : null, s: s });
  });
  if (Z === 'home') {
    var gx = 38 * TS - 16, gy = (MH - 1) * TS;
    list.push({ y: gy + 8, cv: structSprite('gate', ''), x: gx, dx: 0, dy: gy - 40 });
  }
  PIDS.forEach(function (id) {
    var n = G.npc[id];
    if (!npcHere(id)) return;
    var R_ = npcRun[id];
    list.push({ y: n.y, npc: id, fn: function () { drawPerson(PEOPLE[id].look, n.x, n.y, n.dir, R_ && R_.moving, R_ ? R_.dist : 0); } });
  });
  visitorsHere().forEach(function (v) { list.push({ y: v.y, fn: function () { drawPerson(v.look, v.x, v.y, v.dir || 0, false, 0); } }); });
  if (G.dog) list.push({ y: G.dog.y, fn: drawDog });
  if (!G.demo) list.push({ y: G.py, fn: function () { drawActor(G.look, G.px, G.py, G.dir, P.moving, P.dist, P.act ? taskAnim(P.act, 1 - P.actT / (ACT_TIME[P.act.kind] || 0.2)) : null); } });
  list.sort(function (a, b) { return a.y - b.y; });
  for (var n = 0; n < list.length; n++) {
    var e = list[n];
    if (e.fn) { e.fn(); continue; }
    if (e.sw) shadow(e.sw[0], e.sw[1], e.sw[2], 4);
    ctx.drawImage(e.cv, Math.round(e.x + e.dx), Math.round(e.dy));
  }
  if (Z === 'street' && G.built.fire) drawFlame(22.5 * TS, 22.55 * TS, t);
  drawFishing(t);
  drawSalvageGlints(t);
  drawCritters(t, x0, y0, x1, y1);
  PIDS.forEach(function (id) {
    var n = G.npc[id];
    if (!npcHere(id)) return;
    /* while they talk, a sign of how they feel replaces the news bubble */
    if (dialogOpen()) { drawEmote(Math.round(n.x), Math.round(n.y - 46), speakerMood(id), t); return; }
    var news = npcNews(id);
    if (news) bubble(Math.round(n.x), Math.round(n.y - 46), news, t);
  });
  visitorsHere().forEach(function (v) { if (!dialogOpen() && v.news) bubble(Math.round(v.x), Math.round(v.y - 46), v.news, t); });
  drawParts();
  drawBursts();
  applyLight(t);
  ctx.setTransform(k, 0, 0, k, -Math.round(cam.x * k), -Math.round(cam.y * k));
  drawGlows(t, x0, y0, x1, y1);
  if (Z === 'street' && G.flags.lights) drawStringLights(t);
  drawExitLabels();
  drawFloats();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawWeather(t);
}
function drawFlame(x, y, t) {
  for (var i = 0; i < 7; i++) {
    var p = (t * 1.6 + i / 7) % 1;
    ctx.fillStyle = p < 0.35 ? '#ffe27a' : p < 0.7 ? '#f49a35' : 'rgba(170,70,40,.7)';
    var w = 5 * (1 - p) + 1;
    ctx.fillRect(x + Math.sin(i * 2.4 + t * 5) * 4 * (1 - p * 0.5) - w / 2, y - p * 18, w, w);
  }
}
function drawParts() {
  for (var i = 0; i < parts.length; i++) { var p = parts[i]; ctx.fillStyle = p.c; ctx.fillRect(p.x - 1, p.y - 1, 2.5, 2.5); }
}
function drawFloats() {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.font = "bold 11px 'Atkinson Hyperlegible', system-ui, sans-serif";
  floats.forEach(function (f) {
    var a = f.t < 0.9 ? 1 : 1 - (f.t - 0.9) / 0.4;
    ctx.globalAlpha = Math.max(0, a);
    ctx.strokeStyle = '#1e1713'; ctx.lineWidth = 3;
    var y = f.y - f.t * 20;
    ctx.strokeText(f.s, f.x, y); ctx.fillStyle = f.c; ctx.fillText(f.s, f.x, y);
  });
  ctx.globalAlpha = 1;
}

/* ---------- light ---------- */
var LIGHT_KEYS = [[0, [255, 208, 186]], [100, [255, 250, 240]], [600, [255, 246, 232]], [720, [255, 200, 148]], [820, [176, 130, 168]], [920, [92, 100, 160]], [1080, [66, 74, 128]]];
var WEATHER_TINT = { clear: [255, 255, 255], overcast: [212, 216, 224], dust: [240, 188, 130], acid: [204, 214, 160], rain: [172, 190, 218] };
function ambient(min) {
  var i = 0;
  while (i < LIGHT_KEYS.length - 2 && min > LIGHT_KEYS[i + 1][0]) i++;
  var a = LIGHT_KEYS[i], b = LIGHT_KEYS[i + 1], f = clamp((min - a[0]) / (b[0] - a[0]), 0, 1);
  var w = WEATHER_TINT[G.weather] || WEATHER_TINT.clear;
  return [0, 1, 2].map(function (c) { return lerp(a[1][c], b[1][c], f) * w[c] / 255; });
}
function lamp(x, y, r, col, strength) {
  var s = cam.k / 4, sx = (x - cam.x) * s, sy = (y - cam.y) * s, sr = r * s;
  if (sx < -sr || sy < -sr || sx > lightCv.width + sr || sy > lightCv.height + sr) return;
  var g = lightG.createRadialGradient(sx, sy, 0, sx, sy, sr);
  g.addColorStop(0, 'rgba(' + col + ',' + strength + ')'); g.addColorStop(0.55, 'rgba(' + col + ',' + strength * 0.45 + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
  lightG.fillStyle = g; lightG.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
}
function composeLight() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(lightCv, 0, 0, cvs.width, cvs.height);
  ctx.imageSmoothingEnabled = false;
  ctx.globalCompositeOperation = 'source-over';
}
function indoorAmbient(min) {
  var day = [244, 232, 212], night = [104, 86, 92];
  var f = clamp((min - 700) / 220, 0, 1);
  return [0, 1, 2].map(function (c) { return lerp(day[c], night[c], f); });
}
function applyLight(t) {
  var a = ZONE.indoor ? indoorAmbient(G.min) : ambient(G.demo ? 640 : G.min);
  if (a[0] + a[1] + a[2] > 735) return;
  lightG.globalCompositeOperation = 'source-over';
  lightG.fillStyle = rgb(a); lightG.fillRect(0, 0, lightCv.width, lightCv.height);
  lightG.globalCompositeOperation = 'lighter';
  var dark = clamp((600 - (a[0] + a[1] + a[2])) / 300, 0, 1);
  if (dark > 0) {
    var fl = 0.92 + Math.sin(t * 9) * 0.05 + Math.sin(t * 23) * 0.03;
    if (ZONE.indoor) {
      lamp(MW * TS / 2, 3 * TS, MW * TS * 0.55, '255,196,130', 0.75 * dark * fl);
      shownStructs().forEach(function (s) { if (s.f === 'stove' && (s.id !== 'stove' || G.built.home)) lamp((s.x + 0.5) * TS, (s.y + 0.6) * TS, 90 * fl, '255,150,70', 0.8 * dark); });
    } else {
      lamp(G.px, G.py - 16, 78, '255,190,120', 0.55 * dark);
      Object.keys(G.decor).forEach(function (k) { if (G.decor[k] === 'lamp') lamp((+k % MW + 0.5) * TS, ((+k / MW) | 0) * TS - 6, 100, '255,200,120', 0.85 * dark); });
      shownStructs().forEach(function (s) {
        var b = structBox(s);
        if (s.id === 'shack') { lamp(b.x + 34, b.y + 91, 62, '255,190,100', 0.8 * dark); if (G.built.home) lamp(b.x + 102, b.y + 91, 62, '255,190,100', 0.8 * dark); }
        else if (s.id === 'radio' && G.built.radio) lamp(b.x + 36, b.y + 4, 44, '255,90,70', (0.5 + 0.4 * Math.sin(t * 2.5)) * dark);
        else if (s.id === 'fire' && G.built.fire) lamp((s.x + 0.5) * TS, (s.y + 0.4) * TS, 130 * fl, '255,160,80', 0.9 * dark);
        else if (s.kind === 'house' && houseState(s) !== 'boarded') lamp((s.x + s.w / 2) * TS, (s.y + s.h) * TS - 34, 64, '255,200,130', 0.7 * dark);
        else if (s.id === 'slamp' && G.flags.lights) lamp((s.x + 0.5) * TS, s.y * TS - 18, 90, '255,214,150', 0.75 * dark);
        else if (s.id === 'rig' && G.built.rig) lamp(b.x + 18, b.y + b.cv.height - 30, 70, '255,240,200', 0.6 * dark);
      });
      visitorsHere().forEach(function (v) { if (v.lamp) lamp(v.x + 18, v.y - 20, 70, '255,190,110', 0.7 * dark); });
    }
  }
  composeLight();
}
function drawGlows(t, x0, y0, x1, y1) {
  var night = G.min > 780 && !G.demo;
  ctx.globalCompositeOperation = 'lighter';
  for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
    var pl = G.plots[idx(x, y)];
    if (pl && pl.c === 'moon' && pl.r) {
      var p = 0.5 + 0.5 * Math.sin(t * 2 + x + y * 2);
      ctx.fillStyle = 'rgba(120,180,255,' + ((night ? 0.22 : 0.07) + p * 0.08) + ')';
      ctx.beginPath(); ctx.arc(x * TS + 16, y * TS + 12, 11 + p * 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

/* ---------- weather and wildlife ---------- */
function drawWeather(t) {
  if (G.demo || ZONE.indoor) return;
  var w = G.weather, n = reduceMotion ? 20 : 80, i, s = DPR;
  if (w === 'rain' || w === 'acid') {
    ctx.strokeStyle = w === 'rain' ? 'rgba(180,215,245,.5)' : 'rgba(205,230,110,.45)'; ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    for (i = 0; i < n; i++) {
      var x = ((hash2(i, 1, 2) * cvs.width + t * 90 * s) % (cvs.width + 60)) - 30;
      var y = ((hash2(i, 2, 2) * cvs.height + t * (w === 'rain' ? 900 : 620) * s * (0.8 + hash2(i, 3, 2) * 0.4)) % (cvs.height + 40)) - 20;
      ctx.moveTo(x, y); ctx.lineTo(x - 3 * s, y - 14 * s);
    }
    ctx.stroke();
  } else if (w === 'dust') {
    ctx.fillStyle = 'rgba(196,142,82,.16)'; ctx.fillRect(0, 0, cvs.width, cvs.height);
    ctx.fillStyle = 'rgba(232,196,140,.65)';
    for (i = 0; i < n; i++) {
      var dx = ((hash2(i, 4, 2) * cvs.width + t * (260 + hash2(i, 5, 2) * 240) * s) % (cvs.width + 40)) - 20;
      var dy = hash2(i, 6, 2) * cvs.height + Math.sin(t * 2 + i) * 14 * s;
      ctx.fillRect(dx, dy, (3 + hash2(i, 7, 2) * 7) * s, 1.4 * s);
    }
  }
}
function drawCritters(t, x0, y0, x1, y1) {
  if (reduceMotion || G.demo && G.green < 1 || ZONE.indoor) return;
  if (G.weather === 'dust' || G.weather === 'acid' || G.weather === 'rain' || G.min > 760) return;
  var want = Math.min(7, Math.floor(G.green / 3)), i;
  if (critters.length < want && Math.random() < 0.05) {
    for (var k = 0; k < 20; k++) {
      var x = x0 + Math.floor(Math.random() * (x1 - x0 + 1)), y = y0 + Math.floor(Math.random() * (y1 - y0 + 1));
      if (inMap(x, y) && ground[idx(x, y)] && G.tox[idx(x, y)] < 24) { critters.push({ x: x * TS + 16, y: y * TS + 8, p: Math.random() * 6, c: anyOf(['#ffd94a', '#f49ac1', '#bfe0ff', '#ff9a4a']), life: 14 }); break; }
    }
  }
  for (i = critters.length - 1; i >= 0; i--) {
    var c = critters[i];
    c.life -= 1 / 60; c.p += 0.03;
    c.x += Math.cos(c.p * 1.3) * 0.5; c.y += Math.sin(c.p * 2.1) * 0.4;
    var flap = Math.floor(t * 12 + c.p * 3) % 2 ? 3 : 1;
    ctx.fillStyle = c.c; ctx.fillRect(c.x - flap - 0.5, c.y - 1, flap, 2.5); ctx.fillRect(c.x + 0.5, c.y - 1, flap, 2.5);
    ctx.fillStyle = '#2a1d17'; ctx.fillRect(c.x - 0.5, c.y - 1, 1, 3);
    if (c.life <= 0) critters.splice(i, 1);
  }
  if (G.green >= 16) {
    var bt = (t * 0.045) % 1;
    if (bt < 0.45) {
      var bx = cam.x - 40 + bt / 0.45 * (cvs.width / cam.k + 80), by = cam.y + 70 + Math.sin(bt * 9) * 14;
      ctx.strokeStyle = '#2a2420'; ctx.lineWidth = 1.4;
      for (i = 0; i < 3; i++) {
        var ox = bx - i * 16, oy = by + (i % 2) * 9, f = Math.sin(t * 9 + i) * 3;
        ctx.beginPath(); ctx.moveTo(ox - 6, oy - f); ctx.lineTo(ox, oy); ctx.lineTo(ox + 6, oy - f); ctx.stroke();
      }
    }
  }
}

/* ---------- ruins ---------- */
function drawRuinScene(t) {
  var k = cam.k, sh = R.shake > 0 ? Math.sin(R.shake * 90) * 3 : 0, i;
  ctx.setTransform(k, 0, 0, k, -Math.round((cam.x + sh) * k), -Math.round(cam.y * k));
  ctx.drawImage(R.floorCv, 0, 0);
  var list = [];
  R.map.forEach(function (v, n) {
    if (v !== 2) return;
    var x = n % RW, y = (n / RW) | 0, arr = objSprites[OBJ.RUBBLE], cv = arr[(x + y) % arr.length];
    list.push({ y: y * TS + 24, fn: function () { ctx.drawImage(cv, x * TS, (y + 1) * TS - cv.height); } });
  });
  /* the warden's slam: a ring on the floor that fills in as it winds up */
  R.enemies.forEach(function (e) {
    if (!(e.slam > 0)) return;
    var k2 = 1 - e.slam / SLAM_WIND;
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(1, 1 / 1.4);
    ctx.fillStyle = 'rgba(229,98,77,' + (0.12 + 0.25 * k2).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(0, 0, SLAM_R * k2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,140,110,' + (0.5 + 0.5 * Math.abs(Math.sin(t * 18))).toFixed(2) + ')'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, SLAM_R, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  });
  R.crates.forEach(function (c) {
    list.push({ y: c.y * TS + 26, fn: function () { shadow(c.x * TS + 16, c.y * TS + 28, 13, 4); ctx.drawImage(crateSprite(c.open, c.quest), c.x * TS + 2, c.y * TS + 3); } });
  });
  R.enemies.forEach(function (e) {
    list.push({ y: e.y, fn: function () {
      var fr = enemySprites[e.type][Math.floor(t * (e.awake ? 8 : 2) + e.x) % 2], bob = e.type === 'wisp' ? Math.sin(t * 4 + e.y) * 3 - 8 : 0;
      shadow(e.x, e.y, { hound: 14, crawler: 17, warden: 26, spore: 7 }[e.type] || 9, e.type === 'warden' ? 6 : 3.5);
      var face = G.rx < e.x ? -1 : 1, off = foeOffset(e), sq = e.flash > 0 ? e.flash / 0.18 : 0;
      if (e.wind > 0) sq = -0.6 * (1 - e.wind / (e.windT || 0.3));
      if (e.slam > 0) sq = -0.5 * (1 - e.slam / SLAM_WIND);
      ctx.save(); ctx.translate(Math.round(e.x + off[0]), Math.round(e.y + bob + off[1])); ctx.scale(face * (1 + 0.18 * sq), 1 - 0.16 * sq);
      ctx.drawImage(e.flash > 0.08 ? whiteOf(fr) : fr, -fr.width / 2, -fr.height + 4);
      ctx.restore();
    } });
  });
  list.push({ y: G.ry, fn: function () {
    var rc = R.recoil > 0 ? [R.rcx * 4 * R.recoil / 0.16, R.rcy * 3 * R.recoil / 0.16] : null;
    if (R.iframe > 0 && Math.floor(t * 30) % 2) ctx.globalAlpha = 0.45;
    drawActor(G.look, G.rx, G.ry, G.dir, P.moving, P.dist, R.swing > 0 ? { tool: 'bar', p: 1 - R.swing / SWING_T, hit: SWING_HIT } : null, rc);
  } });
  list.sort(function (a, b) { return a.y - b.y; });
  list.forEach(function (e) { e.fn(); });
  ctx.globalAlpha = 1;
  R.enemies.forEach(function (e) {
    var max = ENEMY[e.type].hp, boss = ENEMY[e.type].boss;
    if (e.hp >= max && !(boss && e.awake)) return;
    var w = boss ? 44 : 22, top = boss ? e.y - 58 : e.y - 34;
    ctx.fillStyle = '#1e1713'; ctx.fillRect(e.x - w / 2, top, w, 5);
    ctx.fillStyle = '#e5624d'; ctx.fillRect(e.x - w / 2 + 1, top + 1, (w - 2) * e.hp / max, 3);
  });
  drawParts();
  drawBursts();
  lightG.globalCompositeOperation = 'source-over';
  lightG.fillStyle = ['', 'rgb(86,80,96)', 'rgb(58,54,74)', 'rgb(38,36,56)', 'rgb(30,30,48)', 'rgb(26,24,42)'][R.floor] || 'rgb(26,24,42)';
  lightG.fillRect(0, 0, lightCv.width, lightCv.height);
  lightG.globalCompositeOperation = 'lighter';
  lamp(G.rx, G.ry - 14, 150 + Math.sin(t * 8) * 3, '255,206,150', 0.95);
  lamp((R.up[0] + 0.5) * TS, R.up[1] * TS, 80, '255,230,180', 0.7);
  R.enemies.forEach(function (e) { if (e.type === 'wisp') lamp(e.x, e.y - 18, 66, '120,255,170', 0.7); });
  R.crates.forEach(function (c) { if (c.quest && !c.open) lamp(c.x * TS + 16, c.y * TS + 16, 55, '160,230,170', 0.75); });
  composeLight();
  ctx.setTransform(k, 0, 0, k, -Math.round((cam.x + sh) * k), -Math.round(cam.y * k));
  R.enemies.forEach(function (e) {
    var face = G.rx < e.x ? -1 : 1;
    ctx.fillStyle = e.type === 'hound' ? '#ffb02e' : e.type === 'mite' ? '#ffd94a' : '#eafff2';
    if (e.type === 'hound') ctx.fillRect(e.x + face * 12 - 1, e.y - 17, 2, 2);
    else if (e.type === 'mite') ctx.fillRect(e.x + face * 8 - 1, e.y - 6, 2, 2);
  });
  drawFloats();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#151311'; ctx.fillRect(0, 0, cvs.width, cvs.height);
  ctx.imageSmoothingEnabled = false;
  if (!G) return;
  if (R) drawRuinScene(t); else drawValley(t);
}

/* ---------- touches for the zones ---------- */
function drawRoomDecor() {
  var p = pen(ctx);
  (ZONE.windows || []).forEach(function (x) {
    var X = x * TS + 4, Y = 10, night = G.min > 820;
    p.r(X - 2, Y - 2, 28, 30, '#3a2a20');
    p.r(X, Y, 24, 26, night ? '#2a3350' : (G.weather === 'rain' ? '#7d94a6' : G.weather === 'dust' ? '#c49a6a' : '#9cc4d8'));
    if (!night) { p.r(X + 2, Y + 16, 20, 8, G.green > 15 ? '#6a9a48' : '#8a7a5a'); p.r(X + 3, Y + 2, 6, 3, 'rgba(255,255,255,.35)'); }
    else p.r(X + 15, Y + 5, 2, 2, '#f2e8c0');
    p.r(X + 11, Y, 2, 26, '#3a2a20'); p.r(X, Y + 12, 24, 2, '#3a2a20');
    p.r(X - 4, Y + 26, 32, 4, '#5a4030');
  });
  var mx = ZONE.mat * TS, my = (MH - 1) * TS;
  p.r(mx + 3, my + 4, 26, 20, '#5a4a2e'); p.r(mx + 5, my + 6, 22, 16, '#8a7448');
  for (var s = 0; s < 4; s++) p.r(mx + 7 + s * 5, my + 8, 2, 12, '#6e5a36');
  (ZONE.rugs || []).forEach(function (r) {
    if (r.show && !r.show()) return;
    var X = r.x * TS + 4, Y = r.y * TS + 4, W = r.w * TS - 8, H = r.h * TS - 8;
    p.r(X, Y, W, H, '#7a3a34'); p.r(X + 4, Y + 4, W - 8, H - 8, '#a4573e'); p.r(X + 10, Y + 10, W - 20, H - 20, '#c98a52');
    for (var i = X; i < X + W; i += 6) { p.r(i, Y - 3, 2, 3, '#c9b08a'); p.r(i, Y + H, 2, 3, '#c9b08a'); }
  });
}
function drawStringLights(t) {
  var ls = STRUCTS.filter(function (s) { return s.id === 'slamp'; });
  for (var i = 0; i < ls.length - 1; i++) {
    var a = ls[i], b = ls[i + 1], ax = (a.x + 0.5) * TS, bx = (b.x + 0.5) * TS, y = a.y * TS - 26;
    var n = Math.max(4, Math.round((bx - ax) / 18));
    ctx.strokeStyle = 'rgba(40,30,24,.7)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (var k = 0; k <= n; k++) { var f = k / n, x = lerp(ax, bx, f), yy = y + Math.sin(f * Math.PI) * 14; if (k) ctx.lineTo(x, yy); else ctx.moveTo(x, yy); }
    ctx.stroke();
    for (var j = 1; j < n; j++) {
      var f2 = j / n, on = 0.75 + 0.25 * Math.sin(t * 2 + j * 1.7);
      ctx.fillStyle = ['rgba(255,214,120,', 'rgba(255,150,120,', 'rgba(190,230,255,'][j % 3] + on + ')';
      ctx.fillRect(lerp(ax, bx, f2) - 1.5, y + Math.sin(f2 * Math.PI) * 14, 3, 3);
    }
  }
}
function drawExitLabels() {
  if (G.demo) return;
  ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.font = "bold 11px 'Atkinson Hyperlegible', system-ui, sans-serif";
  ZONE.links.forEach(function (l) {
    if (!l.edge) return;
    var x = (l.tiles[0][0] + (l.tiles.length > 1 && l.side !== 'w' && l.side !== 'e' ? 1 : 0.5)) * TS, y = (l.tiles[0][1] + (l.tiles.length > 1 && (l.side === 'w' || l.side === 'e') ? 1 : 0.5)) * TS;
    var text = l.side === 'e' ? l.label + ' \u203a' : l.side === 'w' ? '\u2039 ' + l.label : l.side === 'n' ? '\u2191 ' + l.label : '\u2193 ' + l.label;
    if (l.side === 'n') y += 30; else if (l.side === 's') y -= ZONE.indoor ? 10 : 30;
    if (l.side === 'e') { ctx.textAlign = 'right'; x -= 8; y -= 22; } else if (l.side === 'w') { ctx.textAlign = 'left'; x += 8; y -= 22; } else ctx.textAlign = 'center';
    ctx.strokeStyle = '#1e1713'; ctx.lineWidth = 3; ctx.strokeText(text, x, y);
    ctx.fillStyle = '#f2d27a'; ctx.fillText(text, x, y);
  });
}
