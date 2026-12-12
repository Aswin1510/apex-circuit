# Requirements and dependencies

Everything needed to play **APEX CIRCUIT**, to develop it, and to publish it.
The goal is a zero-install game for players and a reproducible toolchain for developers.

---

## 1. Player requirements

The game is a static website. Players install nothing.

| Requirement | Minimum | Recommended |
| --- | --- | --- |
| Browser | Chrome / Edge 120+, Firefox 121+, Safari 17+ | Current Chrome or Edge |
| Graphics API | WebGL 2.0 | WebGL 2.0 with hardware acceleration |
| Audio | Web Audio API (all modern browsers) | Speakers or headphones |
| GPU | Integrated graphics (LOW preset) | GTX 1650 / RX 570 class for HIGH |
| Memory | 8 GB system RAM | 16 GB |
| Input | Keyboard **or** gamepad **or** touch | Keyboard + gamepad |
| Network | Only for the initial page load | — |

Notes:

- The first click (**Enter the paddock**) is required by browsers to unlock Web Audio.
- If the frame rate is low, switch to **LOW** in *Settings → Graphics*; resolution scaling is the biggest lever.
- No account, no download, no installer, no external asset CDN. The build is self-contained.

---

## 2. Developer requirements

| Tool | Version | Why |
| --- | --- | --- |
| Node.js | `^20.19.0` or `>=22.12.0` (tested on 26.14.0) | Required by Vite 8 |
| npm | `>=10` (tested on 11.21.3) | Uses lockfile v3 |
| Git | `>=2.40` | Version control and GitHub push |
| GitHub CLI (`gh`) | `>=2.60` *(optional)* | Creating the remote repository and inviting collaborators |
| Free TCP ports | `5173` (dev), `5201` (preview launcher) | Override with `--port` |
| Internet access | During `npm install` only | Packages are fetched from the npm registry |

Operating system: Windows 10/11, macOS 13+, or a modern Linux distribution. The launcher
`play.cmd` is Windows-only; on other systems use `npm run dev` / `npm run build && npm run preview`.

---

## 3. Runtime dependencies

Installed with `npm ci` / `npm install`; pinned by the committed `package-lock.json`.

| Package | Declared range | Purpose | Licence |
| --- | --- | --- | --- |
| `three` | `^0.187.0` | Renderer, scene graph, materials, procedural geometry | MIT |
| `@dimforge/rapier3d-compat` | `^0.21.0` | Rigid-body physics and `DynamicRayCastVehicleController` | Apache-2.0 |
| `react` | `^19.3.1` | Menus, HUD and screen state | MIT |
| `react-dom` | `^19.3.1` | React DOM renderer | MIT |

The simulation itself is framework-free TypeScript. React is never used inside the
Three.js render loop, so dependency upgrades cannot destabilise vehicle physics.

---

## 4. Development dependencies

| Package | Declared range | Purpose | Licence |
| --- | --- | --- | --- |
| `vite` | `^8.4.0` | Dev server, HMR and production bundling | MIT |
| `@vitejs/plugin-react` | `^6.3.0` | React fast refresh and JSX transform | MIT |
| `typescript` | `~7.0.2` | Type checking (`tsc -b`) | Apache-2.0 |
| `oxlint` | `^1.94.0` | Linting (`npm run lint`) | MIT |
| `@types/three` | `^0.187.0` | Three.js typings | MIT |
| `@types/react` | `^19.3.0` | React typings | MIT |
| `@types/react-dom` | `^19.3.0` | React DOM typings | MIT |
| `@types/node` | `^26.6.6` | Node typings for config files | MIT |

No native modules, no post-install scripts and no compiler toolchain are required.

---

## 5. Reproduce the environment

```bash
# 1. Install exactly what the lockfile pins
npm ci

# 2. Verify the toolchain
npm run typecheck
npm run lint

# 3. Build the static site into dist/
npm run build

# 4. Play
npm run dev            # http://localhost:5173/
# or
npm run preview        # serves dist/ (used by play.cmd on port 5201)
```

On Windows the one-click path is simply:

```bat
play.cmd
```

`play.cmd` installs dependencies when `node_modules/` is missing, builds `dist/` when
needed, and serves the result on `http://localhost:5201/`.

---

## 6. Adding a dependency

1. Prefer browser-native APIs; the current bundle is already deliberately small.
2. Only accept licences compatible with this project (MIT, BSD, Apache-2.0, ISC, Zlib).
3. Never add assets or code with unclear licensing — see `ASSET_CREDITS.md`.
4. Install with an exact major (`npm install <pkg>@^x.y.z`), commit both `package.json`
   and `package-lock.json`, then run `npm run typecheck && npm run lint && npm run build`.
5. Record the addition in `DEVELOPMENT_LOG.md` and, if it ships to players, in
   `ASSET_CREDITS.md`.

---

## 7. Publishing requirements

To publish the repository to GitHub:

| Requirement | Detail |
| --- | --- |
| GitHub account | Owner of the target account/organisation |
| Authentication | GitHub CLI `gh auth login`, or a classic PAT with the `repo` scope |
| Remote | `git remote add origin https://github.com/<owner>/apex-circuit.git` |
| Collaborator access | The invitation is sent by the repository owner; the invitee must accept it |

For GitHub Pages hosting, the included workflow `.github/workflows/deploy-pages.yml`
requires **Settings → Pages → Source = GitHub Actions**. The site is fully static, so any
host (Vercel, Netlify, S3, nginx) works with the contents of `dist/`.
