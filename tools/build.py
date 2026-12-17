#!/usr/bin/env python3
"""Join src/ into dist/index.html, beside the music, effects and the installable app files
(manifest, icons, sw.js). With --test also writes dist/test.html with a debug hook."""
import hashlib
import json
import pathlib
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
DIST = ROOT / "dist"
ASSETS = ROOT / "assets"
DIST.mkdir(exist_ok=True)
shutil.copy(ASSETS / "sfx.json", DIST / "sfx.json")
shutil.copytree(ASSETS / "music", DIST / "music", dirs_exist_ok=True)

head = (SRC / "00_head.html").read_text(encoding="utf-8")
tail = (SRC / "99_tail.html").read_text(encoding="utf-8")
js = [p.read_text(encoding="utf-8") for p in sorted(SRC.glob("*.js"))]

(DIST / "index.html").write_text(head + "".join(js) + tail, encoding="utf-8")
print("index.html", (DIST / "index.html").stat().st_size, "bytes")

if "--test" in sys.argv:
    hook = (ROOT / "tests" / "hook.js").read_text(encoding="utf-8")
    (DIST / "test.html").write_text(head + "".join(js) + hook + tail, encoding="utf-8")
    print("test.html written")

# The installable app: manifest, icons and an offline service worker beside the page.
# sw.js is stamped with a hash of every file players load, so each change refreshes installed copies.
APP = ASSETS / "app"
(DIST / "icons").mkdir(exist_ok=True)
icons = sorted(APP.glob("*.png"))
for f in icons:
    shutil.copy(f, DIST / "icons" / f.name)
shutil.copy(APP / "manifest.webmanifest", DIST / "manifest.webmanifest")
shipped = ["index.html", "sfx.json", "manifest.webmanifest"]
shipped += ["icons/" + f.name for f in icons]
shipped += ["music/" + f.name for f in sorted((ASSETS / "music").glob("*.mp3"))]
digest = hashlib.sha256()
for name in shipped:
    digest.update(name.encode())
    digest.update((DIST / name).read_bytes())
files = ["./"] + [n for n in shipped if n != "index.html"]
sw = (APP / "sw.js").read_text(encoding="utf-8")
sw = sw.replace("__VERSION__", digest.hexdigest()[:12]).replace("__FILES__", json.dumps(files))
(DIST / "sw.js").write_text(sw, encoding="utf-8")
print("sw.js caches", len(files), "files")

(DIST / "app.js").write_text("(function(){\n'use strict';\n" + "".join(js) + "start();\n})();\n", encoding="utf-8")
