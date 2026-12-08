# Bugs and known issues

Status values: **Open**, **Mitigated**, **Fixed**, **By design**.

## Open / mitigated

| # | Severity | Status | Issue |
| --- | --- | --- | --- |
| 1 | High | Open | Real GPU frame rate has not been measured. The in-app test browser is software-rendered (Intel UHD via ANGLE) and throttles to ~1 FPS when occluded, so 60 FPS on the target GTX 1650 is unverified. Draw-call/triangle counts are recorded in `DEVELOPMENT_LOG.md`. |
| 2 | Medium | Open | AI occasionally needs its automatic recovery after contact-heavy corners. Recovery teleports the car to the centreline, which is visually abrupt and can cost 2–3 s. Measured on Coastal: one 0.7 s stop and two ~2.8 s recoveries over 100 s of racing at `t≈0.53` and `t≈0.70`. Cars always continue and finish. |
| 3 | Low | Fixed | An idle player used to leave the race running forever because results only appeared when the player crossed the line. The race is now classified after a 10-minute time limit (`RACE_TIME_LIMIT_SECONDS`); unfinished cars show their lap count and a `--:--.---` total time. |
| 4 | Medium | Mitigated | The production bundle is one ~1.93 MB gzip chunk (Three.js + Rapier WASM). Loading is covered by the loading screen but a slow connection will wait. Code-splitting is planned. |
| 5 | Low | Open | Apex Grand Prix contains a ~14 m-radius hairpin. It is drivable by the AI but easy to out-brake on a pad/keyboard; consider widening or adding brake markers. |
| 6 | Low | Mitigated | The circuit-selection preview map is tall on ~600 px viewports, so the main **Start Race** button sits below the fold. A compact **Start Race** shortcut is now pinned in the header at ≤980 px, while the full button remains at the end of the circuit detail. |
| 7 | Low | Open | Web Audio is locked until the first gesture. If the game is embedded without the loading-screen click, engine/UI audio stays silent until the first input. |
| 8 | Low | Open | Programmatically changing `trackId` while a race is already running does not rebuild the scene (the App lifecycle only starts a race when not already in one). The normal menu → circuit → start flow is correct; this only affects debug scripting. |
| 9 | Low | Open | Camera cycling through a barrier can briefly clip the car body; the chase camera collision reduces but does not eliminate this. |
| 10 | Info | By design | Results list unfinished opponents as `2/3 laps` when the player crosses the line first/earlier. Classification is correct (finishers by time, then progress). |

## Fixed during development

### Physics and handling

- **Wheel rays never hit the road** — queries used a zero-membership interaction
  group. Fixed with an own-chassis-excluding predicate; all four wheels now
  report contact and rest at ~0.246 m suspension length.
- **Downforce accumulated every frame** — `addForce` persists across Rapier
  steps. Replaced with a per-step impulse.
- **Cars barrel-rolled too easily on contact** — chassis used pure box density.
  Replaced with explicit mass/inertia and a centre of mass lowered by 55% of the
  chassis half-height.
- **Steering direction inverted for the player** — the physics controller must
  use `STEER_SIGN = -1` so `steer = +1` (D/right) turns screen-right. Verified
  against the chase camera's world-space right vector.
- **AI steered opposite to the player convention** — AI yaw error is now
  negated before being fed to the same steer input.

### Tracks

- **Start/finish kinked the closed spline** — the grid sat on a cusp, causing
  loss of wheel contact and erratic launches. Control-point arrays are now
  cyclically rotated so `t = 0` is mid-straight; Coastal received a wide final
  hairpin instead of a 5.7 m cusp.
- **Early attempted Coastal/GP run-up points created a 180° cusp** at the last
  control point. Replaced with the rotated-array approach.

### Rendering / UI

- **PCFSoftShadowMap deprecation warning** — switched to `PCFShadowMap`.
- **Template assets and titles** — removed and replaced with the Apex Circuit
  identity.
- **Mobile/tablet overflow** (≤980 px) — garage/track/settings/about/results
  columns now use `flex: 0 0 auto; overflow: visible` so the whole screen
  scrolls instead of clipping.
- **Pause overlay could be invisible** — the overlay inherited the `screen-in`
  opacity animation. In a background/occluded tab the animation freezes at its
  first keyframe (`opacity: 0`), so the panel vanished in screenshots. The
  global screen transition is now transform-only, the pause screen has no
  entrance animation, and reduced-motion disables transitions.
- **Main menu overlapped its footer on short viewports** — the vertically
  centred flex panel overflowed its fixed-height row at ~800×611, so the entry
  strip collided with the footer with no scrollbar. Below 780 px high the menu
  now stacks naturally and scrolls.
- **Start Race was below the fold on stacked circuit layouts** — a compact
  header shortcut is shown at ≤980 px.
- **Race could run forever with an idle player** — added a 10-minute
  classification limit; unfinished cars are listed by progress and display a
  `--:--.---` total time instead of a misleading race-clock value.
- **AIRBORNE flashed during the countdown** — the spawn settle briefly left all
  wheels unloaded. The warning now requires >25 km/h and no other warning.
- **TypeScript build errors** — removed unused symbols, fixed store method
  calls (`gameStore.setScreen/selectCar/...` instead of `getState()` misuse) and
  escaped apostrophes in settings copy.

## How to report

When filing a bug, include:

1. Preset, circuit, car, difficulty and camera.
2. Whether it reproduces in a fresh browser tab / production build.
3. Console errors (`F12 → Console`).
4. For physics issues: approximate speed, what the car was doing, and whether
   it recovered automatically.
