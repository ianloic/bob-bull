# Bob the Bull — Bubble Ranch 🐂🫧

A web-based arcade action game styled after the classic **Bubble Bobble**, with a
bull protagonist named **Bob** — plus a full cast of farm critters to bubble-trap.

Built with zero external assets: every sprite, background, and sound effect is
generated procedurally at runtime (Canvas 2D + WebAudio).

## ▶️ Play it now

**https://ianloic.github.io/bob-bull/**

## Run locally

```bash
python3 -m http.server 8123
# then open http://127.0.0.1:8123
```

You can also just open `index.html` directly in a browser (no build step, no
dependencies).

## Controls

| Action | Keys | Touch |
|---|---|---|
| Move | `←` `→` / `A` `D` | on-screen ◀ ▶ |
| Jump (hold = jump higher) | `SPACE` / `↑` / `W` | ▲ |
| Blow bubble | `Z` / `X` / `SHIFT` | BUBBLE |
| Pause | `P` / `Esc` | — |
| Sound on/off | `M` | — |

## How to play

- Walk Bob around the farm; **blow bubbles** to trap critters inside them.
- The trapped bubble floats upward — **touch the bubble to pop it** and defeat
  the enemy for points. Pop several quickly for a **chain bonus** (×2, ×4, ×8…).
- If a trapped bubble reaches the top of the screen it pops and the enemy falls
  back down, stunned — get ready to re-trap it!
- Clear **every** enemy to finish the round; falling off the bottom of the
  screen also removes them from play.
- After a round clears, a **fruit rain** bonus shower falls — collect fruit for
  bonus points, then the next round begins. Rounds get faster and more crowded;
  watch the timer!
- You have **3 lives**. Enemies hurt on contact, and running out of time costs
  a life. High score is saved locally.

## Enemy types

| Enemy | Appears | Behavior |
|---|---|---|
| 🐔 Chicken | Round 1 | slow waddler, turns at platform edges |
| 🐷 Pig | Round 3 | bouncier, jumps around |
| 🐝 Bee | Round 5 | flies in sine waves, ignores platforms |
| 🌵 Cactus | Round 7 | fast, aggressive hopper |

## Project structure

```
index.html         — arcade cabinet shell, CSS, overlays, touch controls
js/audio.js        — WebAudio SFX + chiptune music loop (synthesized)
js/sprites.js      — procedural art: Bob, enemies, bubbles, fruits, background
js/levels.js       — platform layouts, enemy table, fruit definitions
js/game.js         — engine: physics, entities, trap/pop logic, scoring, HUD
js/main.js         — app shell: states, input, fixed-timestep loop
tests/logic.test.js — deterministic engine tests (node tests/logic.test.js)
screenshots/       — headless-captured title & gameplay screenshots
```

## Dev / test hooks

Append these to the URL (they auto-play the game for headless verification):

- `#autotest` — runs ~800 s of simulated play, reports JS errors + state in
  `document.title`.
- `#shot` — freezes on a photogenic mid-game frame (used for screenshots).
- `#pixelcheck` — freezes a frame and reports canvas pixel statistics.

## Tests

```bash
node tests/logic.test.js   # engine mechanics, no browser needed
```
