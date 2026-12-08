# Asset credits and third-party licences

## Original assets

Every visual, audio and textual asset shipped in this repository was created
for **Apex Circuit**:

- All four car body meshes and wheel/brake geometry are generated
  procedurally in `src/vehicles/CarFactory.ts`.
- All three circuits, terrain, barriers, grandstands, start gantry, vegetation,
  sky gradients and water are generated procedurally from
  `src/tracks/TrackConfig.ts` and `src/tracks/TrackBuilder.ts`.
- The showroom, lighting rig and environment reflections are procedural
  (`src/rendering/Showroom.ts`, `Environment.ts`, `Sky.ts`, `Lighting.ts`).
- UI, logo/favicon and screenshots in `docs/` are original work for this
  project.
- Every sound is synthesized at runtime with the Web Audio API
  (`src/audio/AudioManager.ts`). No sample files are bundled.
- No third-party 3D models, textures, audio files, fonts, or racing-game code
  are included.

The UI uses system font stacks only (`Bahnschrift`, `DIN Alternate`,
`Segoe UI`, system sans-serif/monospace). No font files are redistributed.

## Research references

The following public repositories were reviewed for architecture and physics
patterns. **No source code or assets were copied.** Projects without a clear
licence were treated as read-only inspiration.

| Project | Licence at review | Use |
| --- | --- | --- |
| `three-js-car-example` | MIT | Raycast-vehicle and scene-organisation patterns. |
| `nordschleife-racer` | MIT | Track spline and camera ideas. |
| Velocity Rush | unclear / no licence | Read-only gameplay inspiration; no reuse. |
| terrain-editor | unclear / no licence | Read-only terrain inspiration; no reuse. |
| Apex Drive | unclear / no licence | Read-only UI inspiration; no reuse. |

If any attribution is missing, please open an issue so it can be corrected.

## Runtime and build dependencies

Versions follow `package.json` and `package-lock.json`.

| Package | Version | Licence | Project |
| --- | --- | --- | --- |
| `three` | 0.187.x | MIT | https://threejs.org |
| `@dimforge/rapier3d-compat` | 0.21.x | Apache-2.0 | https://rapier.rs |
| `react` | 19.3.x | MIT | https://react.dev |
| `react-dom` | 19.3.x | MIT | https://react.dev |
| `vite` | 8.4.x | MIT | https://vite.dev |
| `@vitejs/plugin-react` | 6.3.x | MIT | https://github.com/vitejs/vite-plugin-react |
| `typescript` | 7.0.x | Apache-2.0 | https://www.typescriptlang.org |
| `oxlint` | 1.94.x | MIT | https://oxc.rs |
| `@types/three` | 0.187.x | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |
| `@types/react`, `@types/react-dom` | 19.3.x | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |
| `@types/node` | 26.6.x | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |

### Notes

- Rapier's `-compat` build embeds the WebAssembly module in the JavaScript
  bundle, so no separate `.wasm` request is made at runtime.
- Three.js addons used: `RoundedBoxGeometry`, `RoomEnvironment`, `GLTFLoader`.
  These are distributed under the same MIT licence as Three.js.
- React and Vite are development/runtime libraries; their licence notices are
  retained by npm packaging. A production distribution should include the
  relevant `LICENSE` files from `node_modules` if your legal review requires
  them.

## Adding new assets

1. Confirm the licence allows redistribution and commercial use.
2. Record author, source URL, licence and modifications in this file.
3. Keep source files (`.blend`, `.psd`, project audio sessions) out of the
   deployed bundle.
4. For GLB car bodies, see `public/models/README.md`.

The source code of Apex Circuit itself is released under the MIT licence; see
`LICENSE`.
