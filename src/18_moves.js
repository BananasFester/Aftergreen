/* moves: how bodies and tools move when you work or fight. Wind-up, swing with a smear, impact sparks, a beat of hit-stop. */
var bursts = [], hitStop = 0;
var SWING_T = 0.28, SWING_HIT = 0.72;

/* ---------- tools, drawn upright with the grip at the bottom ---------- */
var TOOL_ART = {
  bar: [12, 32, function (p) {
    p.r(5, 7, 3, 22, '#8d969a'); p.r(5, 7, 1, 22, '#c4ccd0');
    p.r(5, 3, 6, 3, '#8d969a'); p.r(9, 3, 2, 6, '#8d969a'); p.r(5, 3, 6, 1, '#c4ccd0');
    p.r(4, 21, 5, 9, '#a63a2a'); p.r(4, 23, 5, 1, '#6e2418'); p.r(4, 26, 5, 1, '#6e2418');
  }],
  pick: [24, 32, function (p) {
    p.r(11, 7, 3, 23, '#9a6a3e'); p.r(11, 7, 1, 23, '#c49060');
    p.r(3, 4, 18, 4, '#8d969a'); p.r(3, 4, 18, 1, '#c4ccd0'); p.r(1, 6, 3, 3, '#8d969a'); p.r(20, 6, 3, 3, '#8d969a'); p.p(1, 8, '#d5dde0'); p.p(22, 8, '#d5dde0');
    p.r(10, 3, 5, 6, '#6d767a');
  }],
  axe: [20, 32, function (p) {
    p.r(7, 4, 3, 26, '#9a6a3e'); p.r(7, 4, 1, 26, '#c49060');
    p.r(10, 3, 6, 9, '#8d969a'); p.r(15, 2, 3, 11, '#d5dde0'); p.r(4, 5, 3, 5, '#6d767a');
  }],
  hoe: [18, 32, function (p) {
    p.r(6, 4, 3, 26, '#b98452'); p.r(6, 4, 1, 26, '#dcae7a');
    p.r(9, 3, 6, 4, '#b8c0c4'); p.r(12, 6, 4, 6, '#b8c0c4'); p.r(15, 6, 1, 6, '#e4eaec');
  }]
};
var toolCache = {};
function toolSprite(id) {
  if (!toolCache[id]) { var d = TOOL_ART[id]; toolCache[id] = sprite(d[0], d[1], d[2]); }
  return toolCache[id];
}

/* ---------- the swing: rest, wind back, strike through, settle ---------- */
function easeOut(q) { return 1 - (1 - q) * (1 - q); }
function easeIn(q) { return q * q * q; }
/* angles: 0 points up, growing clockwise; side views are drawn facing right and mirrored for left */
/* [rest, wound back, struck through] */
var SWING_ARC = { side: [0.6, -1.3, 2.3], down: [2.5, -0.5, 3.1], up: [-2.6, -3.3, 0.25] };
function swingAt(p, hitAt) {
  var W = hitAt * 0.62;
  if (p < W) return { ph: 0, q: easeOut(p / W) };
  if (p < hitAt) return { ph: 1, q: easeIn((p - W) / (hitAt - W)) };
  return { ph: 2, q: (p - hitAt) / (1 - hitAt) };
}
function swingAngle(arc, s) {
  if (s.ph === 0) return lerp(arc[0], arc[1], s.q);
  if (s.ph === 1) return lerp(arc[1], arc[2], s.q);
  return arc[2] - Math.sin(s.q * Math.PI) * 0.25;
}
/* body: lean back on the wind-up, lunge into the strike, squash on impact */
function swingPose(s) {
  var off, lift, sq = 0;
  if (s.ph === 0) { off = -1.5 * s.q; lift = -1 * s.q; }
  else if (s.ph === 1) { off = lerp(-1.5, 3, s.q); lift = lerp(-1, 1, s.q); }
  else { off = lerp(3, 0, easeOut(s.q)); lift = lerp(1, 0, s.q); sq = 1 - s.q; }
  return { off: off, lift: lift, sq: sq };
}
function facing(dir) { return [dir === 1 ? -1 : dir === 2 ? 1 : 0, dir === 3 ? -1 : dir === 0 ? 1 : 0]; }

/* what a task looks like while it runs */
function taskAnim(t, p) {
  if (!t) return null;
  if (t.kind === 'hit') { var o = G.objs[idx(t.tx, t.ty)], wood = o && (o[0] === OBJ.DEADTREE || o[0] === OBJ.LOG); return { tool: wood ? 'axe' : 'pick', p: p, hit: 0.86 }; }
  if (t.kind === 'till') return { tool: 'hoe', p: p, hit: 0.86 };
  if (t.kind === 'water') return { pour: true, p: p };
  if (t.kind === 'plant' || t.kind === 'harvest' || t.kind === 'pick') return { crouch: true, p: p };
  return null;
}

/* a person with whatever they're doing */
function drawActor(L, x, y, dir, moving, dist, anim, extra) {
  var f = facing(dir), dx = extra ? extra[0] : 0, dy = extra ? extra[1] : 0, sx = 1, sy = 1;
  if (!anim) { drawPersonAt(L, x, y, dir, moving, dist, dx, dy, 1, 1); return; }
  if (anim.crouch) {
    var c = Math.sin(anim.p * Math.PI);
    dy += 3 * c; sy = 1 - 0.1 * c; sx = 1 + 0.05 * c;
    drawPersonAt(L, x, y, dir, false, dist, dx, dy, sx, sy);
    /* a hand reaching for the ground ahead */
    ctx.fillStyle = L.skin; ctx.fillRect(Math.round(x + f[0] * (6 + 4 * c) + (f[1] ? 5 : 0) - 2), Math.round(y - 12 + f[1] * 4 * c + 6 * c), 4, 4);
    return;
  }
  if (anim.pour) { drawPersonAt(L, x, y, dir, false, dist, dx, dy, 1, 1); drawPour(x, y, dir, anim.p); return; }
  var s = swingAt(anim.p, anim.hit), pose = swingPose(s);
  dx += f[0] * pose.off; dy += f[1] * pose.off * 0.7 + pose.lift;
  sx = 1 + 0.07 * pose.sq; sy = 1 - 0.09 * pose.sq;
  var arc = f[0] ? SWING_ARC.side : f[1] > 0 ? SWING_ARC.down : SWING_ARC.up, a = swingAngle(arc, s);
  var hx = x + dx + (f[0] ? f[0] * 5 : f[1] > 0 ? 6 : -6), hy = y + dy - 15;
  /* over the shoulder on the wind-up, out in front on the strike */
  var behind = f[1] > 0 ? Math.cos(a) > 0.2 : f[1] < 0 ? Math.cos(a) >= 0 : a < -0.3;
  if (behind) drawTool(anim.tool, hx, hy, a, f[0] < 0);
  drawPersonAt(L, x, y, dir, false, dist, dx, dy, sx, sy);
  if (!behind) drawTool(anim.tool, hx, hy, a, f[0] < 0);
  if (s.ph === 1 || (s.ph === 2 && s.q < 0.35)) drawSmear(hx, hy, arc, a, s, f[0] < 0);
}
function drawPersonAt(L, x, y, dir, moving, dist, dx, dy, sx, sy) {
  var fr = moving ? WALK_SEQ[Math.floor(dist / 10) % 4] : 0, cv = charSprite(L, dir, fr);
  shadow(x, y, 9 * sx, 3.5);
  var w = cv.width * sx, h = cv.height * sy;
  ctx.drawImage(cv, Math.round(x + dx - w / 2), Math.round(y + 2 + dy - h), Math.round(w), Math.round(h));
}
function drawTool(id, hx, hy, a, flip) {
  var cv = toolSprite(id);
  ctx.save(); ctx.translate(Math.round(hx), Math.round(hy));
  if (flip) ctx.scale(-1, 1);
  ctx.rotate(a);
  ctx.drawImage(cv, -Math.round(cv.width / 2), -cv.height + 5);
  ctx.restore();
}
/* the swoosh behind the head of the tool */
function drawSmear(hx, hy, arc, a, s, flip) {
  var sg = Math.sign(arc[2] - arc[1]) || 1;
  var span = s.ph === 1 ? Math.min(1.8, Math.abs(a - arc[1])) : 1.6 * (1 - s.q / 0.35);
  var to = s.ph === 1 ? a : arc[2], from = to - sg * span, fade = s.ph === 1 ? 0.25 + 0.5 * s.q : 0.6 * (1 - s.q / 0.35), n = 10, k;
  ctx.save(); ctx.translate(Math.round(hx), Math.round(hy));
  if (flip) ctx.scale(-1, 1);
  ctx.beginPath();
  for (k = 0; k <= n; k++) { var aa = lerp(from, to, k / n), r = 27; ctx.lineTo(Math.sin(aa) * r, -Math.cos(aa) * r); }
  for (k = n; k >= 0; k--) { var ab = lerp(from, to, k / n), r2 = 27 - 12 * (k / n); ctx.lineTo(Math.sin(ab) * r2, -Math.cos(ab) * r2); }
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,240,205,' + (fade * 0.85).toFixed(3) + ')'; ctx.fill();
  ctx.beginPath();
  for (k = 0; k <= n; k++) { var ac = lerp(from, to, k / n); ctx.lineTo(Math.sin(ac) * 27, -Math.cos(ac) * 27); }
  ctx.strokeStyle = 'rgba(255,255,245,' + Math.min(1, fade * 1.3).toFixed(3) + ')'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}
/* tip the can forward and let it run */
function drawPour(x, y, dir, p) {
  var f = facing(dir), tilt = Math.min(1, p * 2.5) * 0.9, flip = f[0] < 0;
  var cx = x + (f[0] ? f[0] * 9 : f[1] > 0 ? 7 : -7), cy = y - 14 + (f[1] > 0 ? 2 : 0);
  ctx.save(); ctx.translate(Math.round(cx), Math.round(cy));
  if (flip) ctx.scale(-1, 1);
  ctx.rotate(tilt);
  ctx.fillStyle = '#2a201a'; ctx.fillRect(-6, -6, 12, 11);
  ctx.fillStyle = '#7fa9c4'; ctx.fillRect(-5, -5, 10, 9); ctx.fillStyle = '#a9cde0'; ctx.fillRect(-5, -5, 10, 2);
  ctx.fillStyle = '#5d87a2'; ctx.fillRect(4, -3, 7, 3); ctx.fillRect(-4, -9, 6, 2);
  ctx.restore();
  if (tilt > 0.6) {
    var sx = cx + (flip ? -1 : 1) * (f[0] ? 11 : 4), t0 = p * 10;
    ctx.fillStyle = 'rgba(160,215,245,.9)';
    for (var k = 0; k < 4; k++) { var q = (t0 + k / 4) % 1; ctx.fillRect(Math.round(sx + (flip ? -1 : 1) * q * 3), Math.round(cy + 2 + q * 14), 2, 3); }
  }
}

/* ---------- impact ---------- */
function burst(x, y, col, big) { bursts.push({ x: x, y: y, t: 0, c: col || '#fff3d6', big: !!big, r: Math.random() * Math.PI }); }
function impact(x, y, col, stop, big) { burst(x, y, col, big); hitStop = Math.max(hitStop, reduceMotion ? 0 : stop); }
function updateBursts(dt) { for (var i = bursts.length - 1; i >= 0; i--) { bursts[i].t += dt; if (bursts[i].t > 0.16) bursts.splice(i, 1); } }
function drawBursts() {
  bursts.forEach(function (b) {
    var q = b.t / 0.16, R1 = (b.big ? 16 : 11) * (0.4 + q * 0.8), R2 = R1 * 0.28;
    ctx.save(); ctx.translate(Math.round(b.x), Math.round(b.y)); ctx.rotate(b.r);
    ctx.globalAlpha = 1 - q * q;
    ctx.fillStyle = q < 0.4 ? '#ffffff' : b.c;
    ctx.beginPath();
    for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4, r = k % 2 ? R2 : R1; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  });
}

/* ---------- enemies: white flash when struck, a wind-up before they lunge ---------- */
function whiteOf(cv) {
  if (!cv._white) {
    var c = mkCanvas(cv.width, cv.height), g = c.getContext('2d');
    g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
    cv._white = c;
  }
  return cv._white;
}
function foeOffset(e) {
  var ax = G.rx - e.x, ay = G.ry - e.y, d = Math.sqrt(ax * ax + ay * ay) || 1, ox = 0, oy = 0;
  if (e.wind > 0) { var w = 1 - e.wind / (e.windT || 0.3); ox = -ax / d * 3 * w + (Math.random() - 0.5) * 1.6 * w; oy = -ay / d * 2 * w; }
  else if (e.lunge > 0) { var l = Math.sin((1 - e.lunge / 0.16) * Math.PI); ox = ax / d * 9 * l; oy = ay / d * 7 * l; }
  return [ox, oy];
}
