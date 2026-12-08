import { GAME_SUBTITLE, GAME_TITLE, GAME_VERSION } from '../../config/GameConfig';
import { gameStore, useGameStore } from '../../store/GameStore';
import { uiBack } from '../sound';

export function AboutScreen() {
  const races = useGameStore((state) => state.save.racesStarted);

  return (
    <div className="screen about-screen">
      <header className="sub-header">
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            uiBack();
            gameStore.setScreen('menu');
          }}
        >
          ← Back
        </button>
        <div className="sub-header__title">
          <span className="eyebrow">About this build</span>
          <h2>Inside Apex Circuit</h2>
        </div>
        <div className="sub-header__meta">
          <span>Version</span>
          <strong>v{GAME_VERSION}</strong>
        </div>
      </header>

      <div className="about-layout">
        <section className="about-hero panel">
          <div className="brand brand--about">
            <span className="brand-mark">A</span>
            <div className="brand-text">
              <strong>{GAME_TITLE}</strong>
              <span>{GAME_SUBTITLE}</span>
            </div>
          </div>
          <p className="about-lede">
            A complete browser racing game built from scratch with Three.js, TypeScript, React
            and the Rapier physics engine. No game engine editor, no downloaded car models —
            every mesh and every circuit is generated procedurally in code.
          </p>
          <div className="about-stats">
            <div><strong>4</strong><span>Machines</span></div>
            <div><strong>3</strong><span>Circuits</span></div>
            <div><strong>3</strong><span>Lap races</span></div>
            <div><strong>{races}</strong><span>Races started</span></div>
          </div>
        </section>

        <section className="panel about-panel">
          <span className="eyebrow">Simulation</span>
          <h3>Real rigid bodies, arcade manners</h3>
          <p>
            Each car is a Rapier dynamic rigid body suspended on four ray-cast wheels. A fixed
            1/60 s timestep with an accumulator keeps handling identical at any frame rate.
            Downforce, weight transfer, slip-dependent tyre forces and a handbrake model are
            layered on top for arcade playability.
          </p>
          <ul className="feature-list">
            <li><span>01</span> Ray-cast suspension and per-wheel friction</li>
            <li><span>02</span> Six-checkpoint lap validation with cut detection</li>
            <li><span>03</span> AI opponents sharing the exact player physics</li>
            <li><span>04</span> Procedural spline circuits with trimesh colliders</li>
            <li><span>05</span> Synthesized engine, tyre, wind and impact audio</li>
            <li><span>06</span> Object pooling for smoke and skid marks</li>
          </ul>
        </section>

        <section className="panel about-panel">
          <span className="eyebrow">Technology</span>
          <h3>Open-source foundations</h3>
          <div className="tech-list">
            <div><strong>Three.js</strong><span>WebGL rendering · MIT</span></div>
            <div><strong>Rapier</strong><span>Rigid-body physics · Apache-2.0</span></div>
            <div><strong>React</strong><span>Interface layer · MIT</span></div>
            <div><strong>Vite</strong><span>Build tooling · MIT</span></div>
            <div><strong>Web Audio API</strong><span>All sounds synthesized live</span></div>
            <div><strong>TypeScript</strong><span>Application code · Apache-2.0</span></div>
          </div>
          <p className="about-fineprint">
            Vehicle and circuit designs are original. The project is inspired by the browser
            racing community but contains no code or assets from LibreCorsa or other racers.
            Third-party licenses remain with their respective authors.
          </p>
        </section>

        <section className="panel about-panel about-panel--wide">
          <span className="eyebrow">Credits</span>
          <h3>Built for the joy of driving</h3>
          <p>
            Design, programming and procedural asset creation by the Apex Circuit team. Special
            thanks to the Three.js and Rapier maintainers, whose open-source work makes
            browser-native simulations like this possible.
          </p>
          <div className="about-signature">
            <span>APEX CIRCUIT</span>
            <span className="about-signature__rule" />
            <span>EST. 2026</span>
          </div>
        </section>
      </div>

      <footer className="sub-footer">
        <span>Made with TypeScript, geometry and a lot of test laps</span>
        <span>v{GAME_VERSION}</span>
      </footer>
    </div>
  );
}
