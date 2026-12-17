/* Aftergreen service worker: keeps the game playable offline once it has been opened.
   tools/build.py fills in __VERSION__ (a hash of everything shipped) and __FILES__, so each new
   build installs a fresh cache and drops the old one.
   The page is fetched network first, so an update shows up on the next visit when online.
   Music, icons and the effects pack are served from the cache first: they only change with a build.
   The two Google Fonts are kept in their own cache the first time they load, so text keeps its look offline. */
var CACHE = 'aftergreen-__VERSION__';
var FONTS = 'aftergreen-fonts';
var FILES = __FILES__;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('aftergreen-') === 0 && k !== CACHE && k !== FONTS; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') { e.respondWith(font(req)); return; }
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      if (res.ok) caches.open(CACHE).then(function (c) { c.put('./', copy); });
      return res;
    }).catch(function () { return caches.match('./'); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    if (!hit) return fetch(req);
    return req.headers.get('range') ? partial(req.headers.get('range'), hit) : hit;
  }));
});

/* fonts: the cached copy when there is one, otherwise the network, keeping what comes back */
function font(req) {
  return caches.open(FONTS).then(function (c) {
    return c.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res.ok || res.type === 'opaque') c.put(req, res.clone());
        return res;
      });
    });
  });
}

/* Safari asks for audio in byte ranges and refuses a whole file in reply, so cut the range from the cached copy */
function partial(range, res) {
  var m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || (!m[1] && !m[2])) return res;
  return res.arrayBuffer().then(function (buf) {
    var size = buf.byteLength, start, end;
    if (m[1]) { start = +m[1]; end = m[2] ? Math.min(+m[2], size - 1) : size - 1; }
    else { start = Math.max(0, size - +m[2]); end = size - 1; }
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
    return new Response(buf.slice(start, end + 1), {
      status: 206, statusText: 'Partial Content',
      headers: {
        'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
        'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
        'Content-Length': String(end - start + 1),
        'Accept-Ranges': 'bytes'
      }
    });
  });
}
