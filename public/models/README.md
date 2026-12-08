# Optional GLB car bodies

The game ships with 100% procedural cars, so this folder is empty by default.

To use a glTF/GLB body:

1. Place the file here, e.g. `public/models/vantage-rs.glb`.
2. Add `modelUrl: './models/vantage-rs.glb'` to that car in
   `src/vehicles/CarConfig.ts`.
3. Keep the model's origin at the centre of the car, with **+Z pointing
   forward** and **+Y up**. The loader uniformly scales it to the physics
   chassis and drops it onto the procedural wheels.

The body swap is optional and asynchronous: the procedural mesh remains until
the GLB is ready, and stays if loading fails. Wheels, suspension, colliders and
handling are always owned by the shared `Vehicle` controller, so any model
inherits the same physics tuning.

## Licensing

Only add assets you have the right to redistribute, and record them in
`ASSET_CREDITS.md` at the project root (author, source URL, licence, and any
modifications).
