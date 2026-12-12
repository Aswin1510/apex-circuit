# APEX CIRCUIT

**A browser-based 3D arcade racing simulator.** Four original machines, three purpose-built circuits, real rigid-body physics, synthesized engine audio and a motorsport broadcast interface — all running in a plain browser tab.

Built from scratch with **Three.js**, **TypeScript**, **React**, **Vite** and **Rapier**. No game engine, no Unity/Unreal/Godot, and no copied assets or code from other racing projects.

![Coastal Circuit at sunset](docs/race-coastal.jpg)

---

## Contents

- [Features](#features)
- [Quick start](#quick-start)
- [Requirements and dependencies](REQUIREMENTS.md)
- [Controls](#controls)
- [The roster](#the-roster)
- [The circuits](#the-circuits)
- [How it works](#how-it-works)
- [Graphics presets and performance](#graphics-presets-and-performance)
- [GLB / glTF asset pipeline](#glb--gltf-asset-pipeline)
- [Deployment](#deployment)
- [Project status](#project-status)
- [Credits and licences](#credits-and-licences)

---

## Features

- **Four original cars** with distinct mass, drivetrain, grip, aero, steering and gearing.
- **Three original circuits** generated from a single closed centripetal Catmull-Rom spline: road mesh, barriers, terrain, scenery, minimap, AI racing line and lap checkpoints all derive from the same source.
- **Rapier physics** — every car is a dynamic rigid body driven by Rapier's `DynamicRayCastVehicleController` (raycast suspension, engine force per wheel, friction slip, brakes, handbrake). Vehicle motion is never written directly to transforms.
- **Fixed 60 Hz simulation** with a frame-time accumulator, a 5-substep cap and deterministic manual stepping for tests.
- **AI opponents** that produce the same throttle/brake/steer inputs as a human, sharing the identical physics. They follow a lookahead racing line, brake for corners, overtake, recover from spins and rubber-band gently.
- **Full race loop** — showroom → garage → circuit selection → countdown → 3 laps → live positions/lap timing → results → saved personal bests.
- **Checkpoint-validated laps** — six checkpoints, wrong-way detection and lap invalidation; cutting the course cannot fake a lap.
- **Four cameras** — TV chase, close chase, bonnet and cockpit — with camera collision.
- **Synthesized audio** — engine, gear shifts, tyre scrub, wind, impacts, countdown and UI, generated with the Web Audio API. No audio files.
- **Procedural showroom** with PMREM environment reflections, reusing the game renderer.
- **Three graphics presets** with resolution scaling, shadows, scenery density, smoke and headlights.
- **Local persistence** of car, circuit, camera, audio, difficulty, graphics and best lap times.
- **Responsive HUD** with minimap, RPM strip, sector/timer panel, position, penalties and touch controls.

![Forest Circuit](docs/race-forest.jpg)

---

## Quick start

Requirements: **Node.js 20.19+ or 22.12+** and **npm 10+**. The full toolchain, browser
requirements and dependency licences are listed in [REQUIREMENTS.md](REQUIREMENTS.md).
(Developed on Node 26; CI uses Node 22 LTS.)

```bash
npm install
npm run dev
```

Open the URL Vite prints (default `http://localhost:5173/`). Click **Enter the paddock** once to unlock Web Audio, then choose a car and circuit.

### Windows one-click launcher

Double-click **`play.cmd`** in the project folder. It:

- builds `dist/` if it is missing,
- serves the production build on `http://localhost:5201/`,
- listens on all interfaces so other devices on the same Wi-Fi can connect,
- stops when its console window is closed.

Pass a different port if needed: `play.cmd 8080`.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with HMR |
| `npm run typecheck` | TypeScript project build (`tsc -b`) |
| `npm run build` | Type-check and produce `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Oxlint |

---

## Controls

| Action | Keyboard |
| --- | --- |
| Throttle | `W` / `↑` |
| Brake / reverse | `S` / `↓` |
| Steer left / right | `A` `D` / `←` `→` |
| Handbrake | `Space` |
| Cycle camera | `C` |
| Reset car to racing line | `R` |
| Pause / resume | `Esc` or `P` |

A gamepad is supported (left stick steer, triggers throttle/brake). Touch controls appear automatically on narrow/touch layouts.

---

## The roster

| Car | Class | Drive | Mass | Gears | Top speed |
| --- | --- | --- | --- | --- | --- |
| **Vantage RS** | Sports Car | RWD | 1,180 kg | 6 | 252 km/h |
| **Stratos GT** | Supercar | AWD | 1,320 kg | 7 | 318 km/h |
| **Endurance GT3** | GT Racing | RWD | 1,250 kg | 6 | 286 km/h |
| **Falcon F1** | Formula | RWD | 790 kg | 8 | 332 km/h |

Each car has its own procedural bodywork (coupe, supercar, GT or open-wheel), paint/accent palette, brake calipers, headlights and physics tuning.

![Garage](docs/garage.jpg)

---

## The circuits

| Circuit | Length | Width | Corners | Difficulty |
| --- | --- | --- | --- | --- |
| **Coastal Circuit** — Cape Aurora, Portugal | 2.48 km | 13 m | 14 | Beginner |
| **Forest Circuit** — Blackpine Valley, Austria | 2.15 km | 12 m | 16 | Intermediate |
| **Apex Grand Prix** — Apex Park, Italy | 3.17 km | 15 m | 12 | Advanced |

The start/finish is placed mid-straight and the control-point arrays are cyclically rotated so the closed spline is genuinely straight across the grid, rather than kinking at `t = 0`.

![Circuit selection](docs/circuit.jpg)

---

## How it works

```
src/
  core/        Game orchestrator, fixed-step GameLoop, EventBus
  rendering/   Renderer, Sky, Lighting, Environment, ModelLoader
  physics/     Rapier world wrapper and fixed step
  vehicles/    Car roster, procedural CarFactory, raycast Vehicle
  racing/      LapManager, RaceManager, race grid/results
  ai/          AIController (drives the same Vehicle inputs)
  tracks/      TrackConfig splines, Track cache, TrackBuilder geometry/colliders
  camera/      Chase/close/hood/cockpit cameras with collision
  audio/       Synthesized Web Audio engine/tyres/wind/UI
  effects/     Tyre smoke and skid marks
  input/       Keyboard, gamepad and touch controls
  ui/          React menus, HUD, results, shared components
  store/       React-facing store and save persistence
  config/      Graphics presets, difficulty, collision groups, constants
```

**React never drives the game loop.** Three.js owns the canvas and the simulation; React owns menus and HUD, reading a lightweight external store. This keeps 60 Hz physics out of the React render cycle.

### Physics

- Fixed step `1/60 s`, accumulator capped at 5 substeps, frame delta clamped to 0.05 s.
- Chassis: Rapier dynamic cuboid with explicit mass properties and a lowered centre of mass for forgiving, roll-resistant arcade handling.
- Wheels: four raycast suspension wheels (front axle `+Z`), per-wheel engine force, brake, friction slip, stiffness/compression/relaxation and suspension travel.
- Wheel rays filter out only the car's own chassis via a query predicate — never a zero-membership collision group.
- Downforce is applied as a **per-step impulse**; Rapier forces persist across steps and would otherwise accumulate into an unplayable load.
- Collision groups keep car/road/barrier interactions explicit.

### Race rules

- 3 laps, 4 racers (player + 3 AI), standing start after a 3-2-1 countdown.
- Six checkpoints per lap; each must be crossed in order before the start/finish counts.
- Missing a checkpoint invalidates the lap and resets the lap timer.
- Reverse travel builds a wrong-way warning.
- Results classify finishers by total time and unfinished cars by laps/progress.
- If the player has not finished after ten minutes the race is automatically
  classified, so an idle car can never leave the session without results.

---

## Graphics presets and performance

| Preset | Resolution | Shadows | Scenery | Smoke | Headlights |
| --- | --- | --- | --- | --- | --- |
| **Low** | 1× DPR | off | 70 props | off | off |
| **Medium** | 1.5× DPR | 1024 px, PCF | 150 props | on | off |
| **High** | 2× DPR | 2048 px, PCF | 240 props | on | on |

Optimizations in place:

- Instanced trees and scenery props.
- Shared geometry/material caches and cached track samples.
- Particle pools for smoke/skids.
- Frustum culling, capped pixel ratio, low shadow-map cost.
- Race-scene disposal when returning to the showroom; geometry/material cleanup on car disposal.

Measured in the development browser on a software renderer (worst case, not representative of a GPU): **188–281 draw calls and ~59k–80k triangles** depending on preset and camera. The target on a GTX 1650 / Ryzen 7 / 16 GB is 60 FPS at High; Medium is the intended default for mid-range laptops. Because the in-app test browser is software-rendered and occluded, **real GPU frame-rate still needs validation on physical hardware** (see `BUGS.md`).

Production bundle: ~1.93 MB gzip (mostly Three.js + Rapier WASM). The loading screen covers startup; Rapier is required before a race can start.

---

## GLB / glTF asset pipeline

The shipped cars are procedural and licensing-clean. To swap in a GLB body:

1. Put the file in `public/models/` (see `public/models/README.md`).
2. Add `modelUrl: './models/your-car.glb'` to that entry in `src/vehicles/CarConfig.ts`.
3. Keep `+Z` forward and `+Y` up.

`src/rendering/ModelLoader.ts` loads the model with `GLTFLoader`, uniformly fits it to the physics chassis, enables shadows/env reflections and disposes the replaced procedural body. Wheels, suspension, colliders and handling stay with the shared `Vehicle` controller. Loading is asynchronous and falls back to the procedural mesh on failure, so a missing asset never blocks a race.

---

## Deployment

`vite.config.ts` uses `base: './'`, so the same `dist/` works at a domain root or a GitHub Pages subpath.

### GitHub Pages

A workflow is included at `.github/workflows/deploy-pages.yml`.

1. Push the repository to GitHub.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push to `main` (or run the workflow manually).
4. The build runs `npm ci && npm run build` and publishes `dist/`.

### Vercel

Import the repository and use:

- **Framework preset:** Vite
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Install command:** `npm ci`

No environment variables are required.

### Any static host

```bash
npm ci
npm run build
# upload the contents of dist/
```

---

## Project status

This is a complete, playable vertical slice: the menu flow, showroom, garage, circuit selection, race, AI, lap timing, results, pause, cameras, audio and persistence all work and were tested in-browser. See:

- [`DEVELOPMENT_LOG.md`](DEVELOPMENT_LOG.md) — build history, bugs found and fixes.
- [`TODO.md`](TODO.md) — planned improvements.
- [`BUGS.md`](BUGS.md) — open/known issues.
- [`ASSET_CREDITS.md`](ASSET_CREDITS.md) — asset provenance and library licences.

---

## Credits and licences

All cars, circuits, scenery, UI, audio synthesis and shaders in this repository were created for Apex Circuit. No third-party art, audio, models or racing-game source code is bundled. Libraries and their licences are listed in [`ASSET_CREDITS.md`](ASSET_CREDITS.md).

Source code is released under the MIT licence; see [`LICENSE`](LICENSE).
