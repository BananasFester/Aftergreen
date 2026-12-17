#!/usr/bin/env python3
"""Join src/ into dist/index.html. With --test also writes dist/test.html with a debug hook."""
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
(DIST / "app.js").write_text("(function(){\n'use strict';\n" + "".join(js) + "start();\n})();\n", encoding="utf-8")
