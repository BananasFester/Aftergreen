# Aftergreen: notes for Claude Code

Phone-first HTML5 canvas game. Original names, art and music. Target is iPhone Safari, portrait, touch.

## The brief

"Casual like Stardew but gritty like Fallout": a gritty, dystopian land that you build into something beautiful, with depth and connection.

Choices already made by the owner:
- Tone: rough but hopeful. Scarcity, scars and sad stories; no gore; fine for all ages.
- Threats: weather and scarcity, plus light combat inside ruins only.
- Connection: friendships and romance, and growing a community.
- Places: the homestead is its own land now, with Harlow Street, the Old District, the creek and the trading post around it; houses have walk-in rooms. Six neighbors: Juniper, Cal, Nettie, Theo, Odette and Ines. Events: gatherings, a notice board, visitors at the post, storm nights.
- Offered and not picked: raids on your home, a family you build, a radio mystery. Ask before adding any of these.
- Decided 2026-12-20, after the owner played it:
  - Story arc: what poisoned the valley. Trace the sickness upstream to a new place (an old reservoir or dam works), in chapters, and heal the creek at its source.
  - Hunting is active: animals roam the woods and you stalk them with a sling or bow. This is the one exception to "combat in ruins only". Keep it all-ages: no blood or gore, a catch just becomes an item.
  - Customization, all four: fix up Harlow Street (houses, square, lamps), lay out the homestead with movable buildings, decorate rooms, and a much bigger decoration catalogue.
  - Fishing gets reworked first, into a minigame (cast, bite, reel), with fish by place, weather and time, and a catch log Theo reacts to. Then the places get audited so each one earns its visits, then the ruins get deeper.
  - Done 2026-12-21: fishing; every ruined building is a salvage spot with its own story; a third ruin (the Harlow school); ruins go five floors with pipe crawlers, spore puffs and a warden at the bottom, and a Dodge button. The depot warden guards the foreman's logbook, which points upstream to the dam works: that is the hook for the story arc, and Cal reacts to it. Still to do: hunting, the four customization features, and the story arc itself.

## Commands

```sh
npm run check            # run after any change in src/
python3 tests/play.py    # opening flow
python3 tests/deep.py    # most of the game, including save and reload
python3 tests/audio.py   # run after audio changes
python3 tests/app.py     # installable app: manifest, icons, service worker, offline start
python3 tests/zones.py   # places, rooms, neighbor travel, events, save and v1 migration
python3 tests/cloud.py   # account save against a mock of window.claude
python3 tests/place.py   # placing decorations
python3 tests/touch.py   # taps land under the finger, near misses still count
python3 tests/map.py     # the map, Walt's spots, walking to a place from the map
python3 tests/fight.py   # swings land mid-swing, enemies wind up before they bite
python3 tests/talk.py    # line markup everywhere, beats and moods, openers, every heart-to-heart
python3 tests/camera.py  # the camera follows you again after arrivals, meals and build reveals
python3 tests/fish.py    # fishing: cast, spook, strike, reel and snap, what bites where, the log, Theo, Mossback
python3 tests/ruins.py   # salvage spots, the school, floors 4 and 5, the warden's slam, dodging, what wardens guard, who reacts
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
| `08_ruins` | the three ruins (pharmacy, depot, school), five floors each, creatures, the warden on floor 5 and what it guards, combat, the dodge |
| `09_render` | camera, ground, sprites, light, weather |
| `10_ui` | HUD, toasts, coach tips, dialog, sheets, title |
| `11_audio` | music and effects over Web Audio |
| `12_save` | local save, plus account save when available |
| `13_main` | input, loop, boot |
| `14_zones` | every place and room: layout, links, debris, moving between them, neighbors across places |
| `15_events` | gatherings, notice board, Hollis and drifters at the post, Odette's counter, storm nights |
| `16_places` | art for houses, ruined shells, furniture and the props of the new places |
| `17_map` | Walt's map: the map sheet, what you've seen of each place, his six hidden spots, walking to a place, Nettie recognizing his hand |
| `18_moves` | how bodies and tools move: tool art, wind-up and strike, the swing smear, impact sparks, hit-stop, enemy flash and lunge |
| `19_talk` | the deeper layer of everyday talk: openers that notice how you are, heart-to-hearts behind "Got a minute?", answers to "How are you holding up?", callbacks to old choices |
| `20_scene` | how a conversation plays: line markup, typing with beats, living portraits (blink, mouth, mood effects), the speaker's emote, camera framing |
| `21_fish` | fishing: the spots, which fish bite where and when, the cast/wait/strike/reel minigame and its panel, Old Mossback, Theo's remarks, the catch log tab |
| `22_salvage` | searching the ruined buildings in town: each one's story the first time, its loot, refilling every 3 days, the glint over the ones worth searching |

Conventions:
- `var` only, one shared scope. `npm run check` catches undeclared and duplicate names.
- Phone first: check at 390x844, keep touch targets large, never hide anything tappable under the HUD.
- Screen to world goes through `toWorld` in `09_render`, which measures the canvas as shown. Don't size or map from `window.innerHeight`: an installed iPhone app can report it short, which stretches the picture away from the taps.
- No emoji in the UI and no `alert()`. Wrap `localStorage` in try/catch.
- Dialogue uses contractions and sounds like people talking: whole sentences, joined the way people join them ("I found a button on the road today. Just a plain old button, but I'm keeping it."), not strings of one- to three-word fragments ("Just a button. I'm keeping it."). The owner found the clipped style weird. Save `|` for a real pause before a turn or a hard truth, one or two per line at most; sentence ends already pause on their own. `[sad]` (any portrait mood) changes the face from that point, and `*word*` leans on a word. `tests/talk.py` checks the markup in every line.
- Sound uses real instrument samples and recorded foley only. No oscillator beeps or synth music.

## Places

One place is live at a time. `useZone(id)` in `14_zones` sets the shared map globals (`MW`, `MH`, `terrain`, `farmable`, `STRUCTS`, ...) and points `G.objs`, `G.plots`, `G.decor` and `G.tox` at `G.zones[id]`. Use `withZone(id, fn)` to touch another place. Only the homestead (`home`) is farmland, and the valley's green % is always measured there; soil colour elsewhere follows that green. Links between places are either map edges (walk onto the tile) or doors (tap the house). Neighbors keep a `zone`; schedules in `02_data` are `[minute, zone, x, y]`, and off-screen neighbors hop between places along `nextHop`.

The Map button opens Walt's pencil map (Walt was Nettie's late husband). It shows every road. A place you haven't been to shows only his guess; a place you have shows what you've seen, in 4x4-tile cells kept in `G.mapSeen` (the homestead is always drawn in full). "Head there" walks you through the exits along `nextHop`, and any tap stops it. His six spots (`MARKS`, `G.marks`) are `kind: 'mark'` structs added to their places when `17_map` loads. The oak is over the creek, so it needs the footbridge. The last spot only appears once the other five are found.

Places: `home` (homestead), `street` (Harlow Street, the houses and the square with the cookfire and notice board), `district` (the Old District and both ruins), `creek` (Theo, the dock, the footbridge), `post` (Odette's trading post on the highway). Rooms end in `_in`. The player sleeps in `home_in`.

## Saves

`localStorage` key `aftergreen-save-v1`; state has `v: 2`. `deserialize` migrates a `v: 1` save (from before the places existed) through `migrateV1` in `12_save`, and `fillDefaults` gives every save the fields added since. When you add state, add its default to `newState`, `newNpc` or `newEvents` so `fillDefaults` covers old saves. The account save uses `window.claude`, which exists only when published as a claude.ai artifact. It must never write before a confirmed read.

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
- The places overhaul (zones, rooms, events, Theo, Odette, Ines) and the map have only been played by the test scripts.
- Fishing's timing (bite window, how fast the line tightens when a fish runs) was tuned by reasoning and a test bot, not by a person on a phone. Tune in `FISH` and `updateFishing` in `21_fish`.
- The warden, the dodge and floors 4 and 5 were tuned the same way. Tune in `ENEMY`, `SLAM_R`, `SLAM_WIND` and `dodge()` in `08_ruins`. Salvage adds scrap and the odd machine part every few days, which `tests/balance.py` doesn't model.

## Pacing, the likely first fix

A full day runs about 10 minutes. The bot in `tests/balance.py` reaches roughly 61% green by day 50 playing steadily (90% of daily energy), about 45% playing moderately, and about 25% playing lightly with no pump. The new homestead was sized to keep the farmland the same (1759 tiles against 1761), so these match the old single map. Walking between places now takes some of each day too. That is many hours before the valley looks healed. Ask the owner how it feels before retuning.
