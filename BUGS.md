# Bugs and known issues

Status values: **Open**, **Mitigated**, **Fixed**, **By design**.

## Open / mitigated

| # | Severity | Status | Issue |
| --- | --- | --- | --- |
| 1 | High | Open | Real GPU frame rate has not been measured. The in-app test browser is software-rendered (Intel UHD via ANGLE) and throttles to ~1 FPS when occluded, so 60 FPS on the target GTX 1650 is unverified. Draw-call/triangle counts are recorded in `DEVELOPMENT_LOG.md`. |
| 2 | Medium | Open | AI occasionally needs its automatic recovery after contact-heavy corners. Recovery teleports the car to the centreline, which is visually abrupt and can cost 3–5 s. Observed around Forest `t≈130 s` and the Coastal final hairpin. |
| 3 | Medium | Open | If the player never finishes (idle car, tab left open), the race has no timeout/DNF path, so the results screen never appears. Normal play is unaffected. |
| 4 | Medium | Mitigated | The production bundle is one ~1.93 MB gzip chunk (Three.js + Rapier WASM). Loading is covered by the loading screen but a slow connection will wait. Code-splitting is planned. |
| 5 | Low | Open | Apex Grand Prix contains a ~14 m-radius hairpin. It is drivable by the AI but easy to out-brake on a pad/keyboard; consider widening or adding brake markers. |
| 6 | Low | Open | The circuit-selection preview map is tall on ~600 px viewports; the **Start Race** button sits below the fold and requires scrolling. Layout scrolls correctly, but the CTA could be promoted. |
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
- **TypeScript build errors** — removed unused symbols, fixed store method
  calls (`gameStore.setScreen/selectCar/...` instead of `getState()` misuse) and
  escaped apostrophes in settings copy.
- **Pause overlay appears transparent in screenshots** — this is a test
  artefact: the in-app browser freezes CSS animations while the tab is
  occluded, so `screen-in` stays at `opacity: 0`. In a foreground browser the
  0.45 s fade completes normally.

## How to report

When filing a bug, include:

1. Preset, circuit, car, difficulty and camera.
2. Whether it reproduces in a fresh browser tab / production build.
3. Console errors (`F12 → Console`).
4. For physics issues: approximate speed, what the car was doing, and whether
   it recovered automatically.
