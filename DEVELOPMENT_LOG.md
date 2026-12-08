# Development log

Chronological build history for Apex Circuit. Dates use the local development
timezone. This file records decisions and the *why*, not just the diff.

---

## 2026-12-08 — Phase 0: research and technical plan

- Studied browser racing architecture and several public racing projects for
  patterns only. Licences were checked before looking at code:
  - `three-js-car-example` (MIT) and `nordschleife-racer` (MIT): reference
    patterns only.
  - Velocity Rush, terrain-editor and Apex Drive: no clear licence recorded, so
    treated as read-only inspiration. No code or assets copied.
- Chose a browser-native stack: **Three.js + TypeScript + React + Vite +
  Rapier**. Rejected Unity/Unreal/Godot because the target is a zero-install
  browser game.
- Chose vanilla Three.js outside React rather than React Three Fiber, so the
  fixed-step simulation never depends on React renders.
- Decided to generate the first car and circuit assets procedurally. This
  guarantees original, redistributable art and removes download/licence risk.
- Defined the scope: 4 cars, 3 circuits, 3-lap races against 3 AI, garage,
  cameras, synthesized audio, effects, presets, docs and deployment.

## 2026-12-08 — Phase 1: project scaffold

- Installed Node.js 26.14.0, npm 11.21.3 and Git 2.56.1 via winget.
- Scaffolded Vite + React + TypeScript.
- Added `three@0.187`, `@dimforge/rapier3d-compat@0.21`, `@types/three`.
- Set `base: './'` for portable GitHub Pages / Vercel builds.
- Removed template assets and replaced the app metadata, favicon and title.
- Added a `typecheck` script and kept strict TypeScript settings
  (`verbatimModuleSyntax`, `erasableSyntaxOnly`, unused-symbol checks).

## 2026-12-08 — Phase 2: game core

Implemented, in dependency order:

1. **Config and utilities** — graphics presets, difficulty, collision groups,
   race constants, math helpers, event bus, save system, external store.
2. **Rendering** — renderer + preset application, sky/lighting, PMREM
   environment, procedural showroom.
3. **Physics** — Rapier world wrapper with a fixed step.
4. **Vehicles** — four-car roster, procedural body factory, raycast vehicle
   controller, drivetrain/RPM simulation, collision cooldowns, visual wheel
   animation, headlights.
5. **Tracks** — spline configs, cached track samples, road trimesh, barriers,
   terrain, grandstands, scenery, start gantry, grid slots.
6. **Racing** — lap manager, checkpoint validation, race manager, standings,
   results.
7. **AI** — one controller producing ordinary throttle/brake/steer inputs;
   lookahead steering, corner-speed targets, overtaking, recovery.
8. **Presentation** — camera manager, tyre smoke/skids, synthesized audio,
   input (keyboard/gamepad/touch), fixed-step loop.

## 2026-12-08 — Phase 3: React interface

- Built the full screen flow: loading → main menu / garage / circuits /
  settings / about → race HUD → results.
- Wired the React store to the game with screen-driven lifecycle effects; the
  game core remains the owner of the canvas and race state.
- Added motorsport styling: broadcast timers, position/lap towers, sector map,
  RPM strip, countdown, penalties, toasts, responsive layouts and touch pads.
- Added persistence for car, circuit, camera, difficulty, graphics, audio and
  personal bests.

## 2026-12-08 — Phase 4: physics debugging

### Bug: cars sat on their chassis instead of their wheels

- Symptom: cars crawled at 5–10 km/h under full throttle and wheels showed no
  raycast contact.
- Cause: wheel queries used an interaction group with **zero membership**, so
  the query could never match the road collider.
- Fix: pass a predicate to `updateVehicle(dt, undefined, undefined, collider =>
  collider.parent()?.handle !== ownChassisHandle)`. All four wheels now report
  contact and suspension travel settles at ~0.246 m on the road.

### Bug: downforce accumulated every frame

- Symptom: high-speed cars were crushed into the road and eventually lost
  traction.
- Cause: `RigidBody.addForce` persists across steps; calling it every tick
  stacked the force indefinitely.
- Fix: apply downforce as a **per-step impulse** (`force × dt`) with an epsilon
  guard.

### Improvement: low centre of mass

- Replaced the box-density chassis with explicit mass properties and a centre
  of mass lowered by 55% of the chassis half-height.
- Result: less barrel-rolling on barrier contact, more forgiving arcade slides,
  while mass and inertia remain physically plausible.

### Bug: closed spline kinked across the start/finish

- Symptom: the grid spawned on a sharp kink and cars bounced or lost contact at
  `t = 0`.
- Cause: the first control point was the start line, and the last control point
  approached it diagonally (and, in an earlier attempted fix, from the wrong
  side, creating a near-cusp).
- Fix: cyclically rotate each control-point array so `t = 0` is the middle of a
  genuine straight. Coastal additionally received a wide final hairpin
  (≈19 m minimum radius) instead of a 5.7 m cusp.
- Verified curvature at `t = 0` is ~0.000–0.004 (effectively straight) on all
  three circuits.

### Bug: AI steered the wrong way

- Symptom: after fixing the player's steering convention, AI cars veered off
  the racing line and stalled.
- Cause: the player convention is **+1 = steer right**, which maps to a
  negative yaw change because the physics controller uses `STEER_SIGN = -1`.
  The AI fed raw yaw error straight into the steer input.
- Fix: negate the AI's yaw error and document the convention at both call
  sites.

## 2026-12-08 — Phase 5: browser verification

Tests used the dev build, manual fixed-step stepping and real DOM key events
(the local browser is software-rendered, so wall-clock FPS is not meaningful).

### Vehicle

- Full throttle from rest: **0 → 106 km/h in ~4.5 s**, all four wheels in
  contact, suspension lengths stable (front ~0.25 m, rear ~0.24 m).
- Steering: `D` decreases heading yaw, which is screen-right relative to the
  chase camera (camera right vector ≈ world `-X`). `A` mirrors it.
- No wheel-contact or chassis-contact instability after the collider fix.

### Race

- Countdown runs 3-2-1-GO and enables controls exactly at GO.
- AI completed **3 laps of Coastal in ~260 s** with checkpoint order intact
  (lap 0 → 1 → 2 → 3).
- Player autopilot completed 3 laps in **~288 s**; results screen appeared with
  classification, gaps, best lap and saved personal best.
- AI sampled on Forest and Apex Grand Prix for 150 s each: laps, checkpoints
  and recovery all advanced.
- Pause/resume, camera cycling (chase/close/hood/cockpit), reset and graphics
  switching were exercised through the public game API and the pause UI.

### Rendering

- Render info in race: **188 calls / 59k tris** (Low),
  **203 / 76k** (Medium), **206 / 76k** (High).
- Camera modes ranged 190–281 calls (close chase includes more scenery).
- Showroom, garage, circuit, settings and results screens were checked at
  ~800×611 CSS px and at narrow widths.

### Build

- `npm run typecheck` — clean.
- `npm run build` — clean; `dist` bundle ~1.93 MB gzip (Three.js + Rapier WASM
  dominate). Only the expected chunk-size warning from Vite.

## 2026-12-08 — Phase 6: asset pipeline and documentation

- Added an optional GLB body pipeline (`src/rendering/ModelLoader.ts`) with
  `modelUrl` support on `CarConfig`, automatic chassis fitting, shadow/env
  setup, disposal and graceful fallback to the procedural mesh.
- Documented model conventions in `public/models/README.md`.
- Added GitHub Pages deployment workflow.
- Wrote `README.md`, this log, `TODO.md`, `BUGS.md`, `ASSET_CREDITS.md` and the
  MIT licence.
- Captured reference screenshots in `docs/`.

## 2026-12-08 — Phase 7: UI and race-flow polish

- **Pause overlay visibility.** The pause screen inherited the global
  `screen-in` opacity animation. When the test tab was occluded, the animation
  froze at its first keyframe and the whole overlay was invisible even though
  the panel's own styles were correct. The global screen transition is now
  transform-only, the pause screen has no entrance animation, the panel uses a
  transform-only keyframe, and a `prefers-reduced-motion` fallback disables the
  transitions entirely.
- **Short-viewport main menu.** At 800×611 the vertically centred menu panel
  overflowed its flex row, so the entry strip overlapped the footer without a
  scrollbar. Below 780 px high the layout now stacks from the top, uses tighter
  title/nav spacing and scrolls if needed. Verified no overlap and no clipping.
- **Circuit CTA.** On stacked layouts the circuit preview pushed **Start Race**
  to y≈1018 on a 611 px viewport. Added a compact, accessible **Start Race**
  shortcut in the circuit header at ≤980 px; the full button remains in the
  detail panel. Verified it starts a race through the real UI.
- **Idle-race timeout.** Added `RACE_TIME_LIMIT_SECONDS = 600`. When the player
  has not finished after ten minutes the race is classified, a warning toast is
  emitted, and results appear. `RaceResults.totalTime` is now nullable so an
  unfinished player shows `--:--.---` rather than the elapsed race clock.
- **Airborne HUD flash.** The spawn drop could briefly show the `AIRBORNE`
  warning during the countdown. It now requires more than 25 km/h and no
  higher-priority warning.
- **Verification.** Drove pause → graphics switch (Medium → High) → resume →
  pause → quit through real DOM clicks. Restart resets the countdown and
  unpauses; quit disposes the race and returns to the menu showroom. Re-ran
  `npm run lint`, `npm run build` and the production preview, including a
  full menu → circuit → race → pause pass at 800×611 with no console errors or
  warnings.

## Known limitations at the end of this pass

- Real GPU frame-rate on the target hardware has not been measured; the test
  browser uses a software rasteriser and throttles to ~1 FPS when occluded.
- AI cars occasionally need their automatic recovery after contact-heavy
  corners. They always continue and finish, but the recovery is visually
  abrupt.
- The production bundle is a single ~1.9 MB gzip chunk. Code-splitting Rapier
  and the race scene is planned.
