#!/usr/bin/env python3
"""Download the soundfont and foley recordings into vendor/. Only needed to rebuild the audio.
Each pack is pinned to the version the shipped audio was made from."""
import pathlib
import subprocess

VENDOR = pathlib.Path(__file__).resolve().parents[2] / "vendor"
PACKS = [  # folder, repository, commit, file that proves it arrived
    ("GeneralUser-GS", "https://github.com/mrbumpy409/GeneralUser-GS",
     "684543d5e5efaef08d02be50dcda8d552478fa60", "GeneralUser-GS.sf2"),
    ("kenney-rpg-audio", "https://github.com/Boyquotes/kenney-rpg-audio-for-godot",
     "22eb79bb843bbcadcaa6ed119353a33265ffad11", "addons"),
    ("kenney-impact-sounds", "https://github.com/Boyquotes/kenney-impact-sounds-for-godot",
     "999dd1684873f8b020a3aa5b26e713da21688924", "addons"),
]


def git(folder, *args):
    subprocess.run(["git", "-C", str(folder), *args], check=True)


def main():
    for name, url, commit, proof in PACKS:
        folder = VENDOR / name
        if (folder / proof).exists():
            print("already have", name)
            continue
        folder.mkdir(parents=True, exist_ok=True)
        git(folder, "init", "-q")
        git(folder, "fetch", "-q", "--depth", "1", url, commit)
        git(folder, "checkout", "-q", "FETCH_HEAD")
        print("fetched", name)


if __name__ == "__main__":
    main()
