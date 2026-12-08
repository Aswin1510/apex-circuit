# TODO

Prioritised backlog. `P0` = needed before a public release, `P1` = next
iteration, `P2` = longer-term polish.

## P0 — release readiness

- [ ] **Measure real frame rate on target hardware** (GTX 1650 / Ryzen 7 /
      16 GB) at 1080p for all three presets, with 1% lows. The current test
      browser is software-rendered, so only draw calls/triangles are known.
- [ ] Run the production `dist/` on GitHub Pages and Vercel and confirm the
      relative-base build loads all assets.
- [ ] Add an automated browser smoke test: load → enter → race → countdown →
      finish results (Playwright).
- [ ] Verify every screen at 1366×768, 1440×900, 2560×1440 and a phone
      viewport; fix any below-the-fold call-to-action.
- [ ] Check the race in a foreground browser with audio for clipping, engine
      loop artefacts and mute behaviour.
- [ ] Test with a physical gamepad and a real touch device.

## P1 — next iteration

### Performance
- [ ] Code-split the race scene and Rapier WASM so the menu loads faster.
- [ ] Reduce draw calls (merge static start-area scenery; instance grandstand
      segments).
- [ ] Add a frame-time graph in dev mode and a dynamic resolution option.
- [ ] Add an asset-unload audit: confirm geometries, materials, textures and
      PMREM targets are released on every race exit.

### AI and racing
- [ ] Smooth recovery: fade/blend the car back to the racing line instead of
      teleporting.
- [ ] Improve multi-car avoidance in the final hairpin and first corner.
- [ ] Add a blue-flag/lapping awareness pass.
- [ ] Tune per-circuit AI target speeds and gear selection.
- [ ] Add a qualifying/time-trial mode with a ghost car.

### Content
- [ ] Optional licensed GLB car bodies (Vantage RS first) via the new pipeline.
- [ ] Kerbs, brake markers, marshal posts, pit wall and pit lane for Apex GP.
- [ ] Crowd/ambient animation at start areas (instanced, preset-scaled).
- [ ] Weather variants (overcast, light rain) with grip reduction.
- [ ] Additional circuit using the existing spline pipeline.

### Game feel and UI
- [ ] Assists: traction control, stability control, racing line and auto-brake,
      with UI toggles and save.
- [ ] Key rebinding and FOV/seat adjustment per camera.
- [ ] Camera shake intensity and motion-blur toggle.
- [ ] Session leaderboard and local championship standings.
- [ ] Pause-menu grid/classification panel and a race telemetry page.

### Audio
- [ ] Per-car engine sample synthesis tuning and gear-shift transients.
- [ ] Positional tyre/impact audio and a subtle reverb send.
- [ ] Separate music/effects/engine buses in settings.

## P2 — polish and platform

- [ ] Mobile quality auto-detection and a fullscreen/orientation prompt.
- [ ] Accessibility: reduced-motion mode, colour-blind-safe position markers,
      captions for audio cues, full keyboard navigation.
- [ ] Photo mode (free camera, depth of field, hide HUD).
- [ ] Damage model with visual deformation and a repair/endurance mode.
- [ ] Replay recording (fixed-step input + state snapshots).
- [ ] Localisation of UI strings.
- [ ] OGG/Opus fallback or an "audio off" first-run option for locked contexts.
- [ ] CI: typecheck, lint, unit tests for lap math and a build artifact.
