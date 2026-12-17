# Aftergreen

A phone-first farming and life game: an easygoing Stardew pace in a Fallout-style wasteland that you heal back to green. Heal poisoned soil, rebuild a homestead, search the ruins, and befriend or court the people who answer your radio.

## Play it

Needs only Python 3.

```sh
python3 tools/build.py
python3 -m http.server 8000 -d dist
```

Open http://localhost:8000. To play on a phone on the same Wi-Fi, open `http://<your computer's IP>:8000`.

`dist/` is a plain static site, so any static host works. Outside claude.ai, progress saves in the browser only.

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
| `tools/` | Build script and audio scripts |
| `tests/` | Browser tests at phone size |
| `CLAUDE.md` | Notes for Claude Code: design choices, conventions, open items |

Sound and font sources are listed in `CREDITS.md`.
