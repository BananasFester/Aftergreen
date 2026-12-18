# Aftergreen

A phone-first farming and life game: an easygoing Stardew pace in a Fallout-style wasteland that you heal back to green. Heal poisoned soil, rebuild a homestead, search the ruins, and befriend or court the people who answer your radio.

The valley has five places: your homestead, Harlow Street (where your neighbors move into the old houses), the Old District with its ruins, the creek and woods, and the trading post on the highway. Every house has a room you can walk into. Gatherings in the town square, a notice board of requests, a trader and travelers at the post, fishing, and storm nights keep the days changing. A pencil map left in your shack shows where every road goes. Places you haven't seen stay blank, with only the old owner's guesses and a few question marks pointing at things he hid.

## Play it

Needs only Python 3.

```sh
python3 tools/build.py
python3 -m http.server 8000 -d dist
```

Open http://localhost:8000. To play on a phone on the same Wi-Fi, open `http://<your computer's IP>:8000`.

`dist/` is a plain static site, so any static host works. Outside claude.ai, progress saves in the browser only.

## Play it as an app

Every push to `main` builds the game and deploys it to GitHub Pages:
**https://bananasfester.github.io/Aftergreen/**

Open that on a phone and add it to the home screen (iPhone Safari: Share, then Add to Home Screen.
Chrome on Android: the menu, then Install app or Add to home screen). It opens full screen with its own
icon, keeps your save in the browser and plays offline once it has loaded. A new deploy reaches installed
copies the next time they open while online.

## Check your changes

Needs Node and Chrome (or Playwright's Chromium).

```sh
npm install
pip install -r requirements.txt
python3 -m playwright install chromium   # skip if you have Chrome

npm run check                # build, syntax, undeclared or duplicate names
python3 tests/play.py        # opening: character, clearing, planting, sleeping
python3 tests/deep.py        # neighbors, courting, meals, ruins, building, save
python3 tests/audio.py       # music and sound effects
python3 tests/app.py         # install as an app: manifest, icons, offline play
python3 tests/zones.py       # every place and room, neighbors moving between them, events, old saves
python3 tests/touch.py       # taps land under the finger, even when the phone misreports the screen
python3 tests/map.py         # the map, Walt's hidden spots, walking to a place from the map
python3 tests/fight.py       # combat timing: swings, wind-ups, hit-stop
python3 tests/talk.py        # dialogue: markup, beats and moods, openers, heart-to-hearts
```

The other scripts in `tests/` cover account saving, placing decorations, farming pace and screenshots. Screenshots land in `tests/shots/`.

## Rebuild the audio

Only needed if you change the music or sound effects. The finished files are already in `assets/`.

```sh
# macOS: brew install fluid-synth ffmpeg
# Linux: sudo apt-get install fluidsynth ffmpeg
python3 tools/audio/fetch_assets.py
python3 tools/audio/compose.py assets/music
python3 tools/audio/sfx.py assets/sfx.json
```

## Layout

| Path | What is in it |
|---|---|
| `src/` | The game, joined in filename order into one HTML file |
| `assets/` | Six music tracks and the sound effects pack |
| `assets/app/` | The installable app: icon (SVG and rendered PNGs), web manifest, offline service worker |
| `tools/` | Build script, audio scripts, and `icons.py`, which renders the icon PNGs from `assets/app/icon.svg` |
| `.github/workflows/pages.yml` | Runs the quick checks, builds and deploys to GitHub Pages on every push to `main` |
| `tests/` | Browser tests at phone size |
| `CLAUDE.md` | Notes for Claude Code: design choices, conventions, open items |

Sound and font sources are listed in `CREDITS.md`.
