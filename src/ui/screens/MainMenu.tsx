import { game } from '../../core/Game';
import { GAME_SUBTITLE, GAME_TITLE, GAME_VERSION } from '../../config/GameConfig';
import { gameStore, useGameStore } from '../../store/GameStore';
import { getCarById } from '../../vehicles/CarConfig';
import { getTrackById } from '../../tracks/TrackConfig';
import { formatTime } from '../../utils/MathUtils';
import { uiClick } from '../sound';

export function MainMenu() {
  const save = useGameStore((state) => state.save);
  const car = getCarById(save.carId);
  const track = getTrackById(save.trackId);
  const bestLap = useGameStore((state) =>
    state.save.bestLaps[`${state.save.trackId}:${state.save.carId}`],
  );
  const muted = useGameStore((state) => state.save.muted);

  const go = (screen: 'tracks' | 'garage' | 'settings' | 'about'): void => {
    uiClick();
    gameStore.setScreen(screen);
  };

  return (
    <div className="screen menu-screen">
      <header className="menu-top">
        <div className="brand">
          <span className="brand-mark">A</span>
          <div className="brand-text">
            <strong>{GAME_TITLE}</strong>
            <span>{GAME_SUBTITLE}</span>
          </div>
        </div>
        <div className="menu-top__actions">
          <button
            type="button"
            className="icon-btn"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute' : 'Mute'}
            onClick={() => {
              uiClick();
              game.toggleMuted();
            }}
          >
            {muted ? 'MUTED' : 'SOUND'}
          </button>
          <span className="version-tag">v{GAME_VERSION}</span>
        </div>
      </header>

      <div className="menu-layout">
        <div className="menu-panel">
          <p className="eyebrow">Arcade racing · solo championship</p>
          <h2 className="menu-title">
            CHASE THE
            <br />
            <em>APEX.</em>
          </h2>
          <p className="menu-copy">
            Four original machines. Three purpose-built circuits. Real rigid-body physics,
            synthesized engine notes and races that punish a missed braking point.
          </p>

          <nav className="menu-nav" aria-label="Main menu">
            <button type="button" className="menu-link menu-link--primary" onClick={() => go('tracks')}>
              <span className="menu-link__index">01</span>
              <span className="menu-link__label">
                Race
                <small>Choose a circuit and hit the grid</small>
              </span>
              <span className="menu-link__arrow" aria-hidden="true">→</span>
            </button>
            <button type="button" className="menu-link" onClick={() => go('garage')}>
              <span className="menu-link__index">02</span>
              <span className="menu-link__label">
                Garage
                <small>Inspect and select your machine</small>
              </span>
              <span className="menu-link__arrow" aria-hidden="true">→</span>
            </button>
            <button type="button" className="menu-link" onClick={() => go('settings')}>
              <span className="menu-link__index">03</span>
              <span className="menu-link__label">
                Settings
                <small>Graphics, audio, difficulty and controls</small>
              </span>
              <span className="menu-link__arrow" aria-hidden="true">→</span>
            </button>
            <button type="button" className="menu-link" onClick={() => go('about')}>
              <span className="menu-link__index">04</span>
              <span className="menu-link__label">
                About
                <small>The build, the tech and the credits</small>
              </span>
              <span className="menu-link__arrow" aria-hidden="true">→</span>
            </button>
          </nav>

          <div className="entry-strip">
            <div>
              <span className="eyebrow">Current entry</span>
              <strong>{car.name}</strong>
              <span>{car.category} · {save.difficulty} AI</span>
            </div>
            <div>
              <span className="eyebrow">Next circuit</span>
              <strong>{track.name}</strong>
              <span>{track.location}</span>
            </div>
            <div>
              <span className="eyebrow">Personal best</span>
              <strong>{formatTime(bestLap ?? null)}</strong>
              <span>at this circuit</span>
            </div>
            <button type="button" className="btn btn--gold entry-strip__cta" onClick={() => go('tracks')}>
              To the grid →
            </button>
          </div>
        </div>
      </div>

      <footer className="menu-footer">
        <span>An original browser racing simulator</span>
        <span className="menu-footer__line" aria-hidden="true" />
        <span>WASD / arrows · gamepad · touch</span>
      </footer>
    </div>
  );
}
