# Aftergreen: notes for Claude Code

Phone-first HTML5 canvas game. Original names, art and music. Target is iPhone Safari, portrait, touch.

## The brief

"Casual like Stardew but gritty like Fallout": a gritty, dystopian land that you build into something beautiful, with depth and connection.

Choices already made by the owner:
- Tone: rough but hopeful. Scarcity, scars and sad stories; no gore; fine for all ages.
- Threats: weather and scarcity, plus light combat inside ruins only.
- Connection: friendships and romance, and growing a community.
- Offered and not picked: raids on your home, a family you build, a radio mystery. Ask before adding any of these.

## Commands

```sh
npm run check            # run after any change in src/
python3 tests/play.py    # opening flow
python3 tests/deep.py    # most of the game, including save and reload
python3 tests/audio.py   # run after audio changes
python3 tests/app.py     # installable app: manifest, icons, service worker, offline start
python3 tests/cloud.py   # account save against a mock of window.claude
python3 tests/place.py   # placing decorations
python3 tests/balance.py # 50-day farming bot
python3 tests/healed.py  # screenshots of the healed valley and weather
```

Tests need `python3 tools/build.py --test` first (`npm run check` does it). That build adds `tests/hook.js`, which lets tests read game state; never ship `dist/test.html`. After visual changes, look at the screenshots in `tests/shots/`. Set `CHROME_PATH` to use a specific browser.

## Code

`src/` is concatenated in name order inside one function: `00_head.html` opens it and `99_tail.html` closes it. No modules, no runtime dependencies.

| File | Holds |
|---|---|
| `01_util` | helpers |
| `02_data` | items, crops, projects, decorations, people, schedules |
| `03_story` | dialogue (`{name}` is the player, `{dog}` the dog) |
| `04_art` | every sprite, drawn in code |
| `05_world` | map, state, soil toxicity, paths, the nightly update |
| `06_actors` | player, task queue, farming, neighbors, dog |
| `07_life` | talking, gifts, arrivals, meals, projects, sleeping |
| `08_ruins` | salvage floors and combat |
| `09_render` | camera, ground, sprites, light, weather |
| `10_ui` | HUD, toasts, coach tips, dialog, sheets, title |
| `11_audio` | music and effects over Web Audio |
| `12_save` | local save, plus account save when available |
| `13_main` | input, loop, boot |

Conventions:
- `var` only, one shared scope. `npm run check` catches undeclared and duplicate names.
- Phone first: check at 390x844, keep touch targets large, never hide anything tappable under the HUD.
- No emoji in the UI and no `alert()`. Wrap `localStorage` in try/catch.
- Dialogue uses contractions and sounds like people talking.
- Sound uses real instrument samples and recorded foley only. No oscillator beeps or synth music.

## Saves

`localStorage` key `aftergreen-save-v1`; state has `v: 1` and `deserialize` rejects anything else. When you add state, give old saves a default so they still load. The account save uses `window.claude`, which exists only when published as a claude.ai artifact. It must never write before a confirmed read.

## GitHub Pages and the app

`.github/workflows/pages.yml` runs `npm run check` and deploys on every push to `main`
(https://bananasfester.github.io/Aftergreen/). There the game installs as an app (Add to Home Screen)
and plays offline: `registerApp()` in `13_main` registers `sw.js`, skipping frames such as the artifact
and `test.html`. `tools/build.py` stamps `sw.js` with a hash of everything shipped, so each deploy refreshes
installed copies. When the page starts loading a new file, add it to `shipped` in `tools/build.py` and to the
`cp` line in the workflow. The Google Fonts are cached on first load in their own cache. The icon is drawn in
`assets/app/icon.svg`; `python3 tools/icons.py` renders the PNGs, which are committed.

## Audio

`assets/` is committed and `tools/build.py` copies it into `dist/`. Track ids: title, dust, green, home, night, ruins. One theme starts lonely in `dust` and returns full in `home`.

- On iPhone the first `play()` has to come from a finished tap (`audioUnlock` in `11_audio.js`).
- Music is routed through Web Audio so the volume slider works on iOS.
- Sounds centered below about 200 Hz disappear on phone speakers.

## Not verified yet

- A real iPhone: layout, pinch zoom, press-and-hold tooltips, audio, the silent switch.
- Nobody has listened to the audio. It was checked by measurement only.
- The account save has only run against a mock.

## Pacing, the likely first fix

A full day runs about 10 minutes. The bot in `tests/balance.py` reaches roughly 60% green by day 50 playing steadily (90% of daily energy), about 43% playing moderately, and about 23% playing lightly with no pump. That is many hours before the valley looks healed. Ask the owner how it feels before retuning.
