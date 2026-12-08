import { useState } from 'react';
import { game } from '../../core/Game';
import {
  GRAPHICS_PRESETS,
  DIFFICULTY_SETTINGS,
  type CameraMode,
  type Difficulty,
  type GraphicsPreset,
} from '../../config/GameConfig';
import { gameStore, useGameStore } from '../../store/GameStore';
import { uiBack, uiClick } from '../sound';

const GRAPHICS: Array<{ id: GraphicsPreset; title: string; copy: string }> = [
  {
    id: 'low',
    title: 'Low',
    copy: 'No shadows, 1× resolution and lighter scenery. Best for integrated graphics.',
  },
  {
    id: 'medium',
    title: 'Medium',
    copy: 'Soft shadows at 1024 px, 1.5× resolution and tyre smoke. The recommended balance.',
  },
  {
    id: 'high',
    title: 'High',
    copy: '2048 px shadows, 2× resolution, denser scenery and headlights. Needs a discrete GPU.',
  },
];

const CAMERAS: Array<{ id: CameraMode; label: string; copy: string }> = [
  { id: 'chase', label: 'Chase', copy: 'Classic TV chase camera' },
  { id: 'close', label: 'Close', copy: 'Tight, speed-focused chase' },
  { id: 'hood', label: 'Hood', copy: 'Bonnet cam, no bodywork' },
  { id: 'cockpit', label: 'Cockpit', copy: "Driver's eye view" },
];

const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard'];

export function SettingsScreen() {
  const save = useGameStore((state) => state.save);
  const [confirmReset, setConfirmReset] = useState(false);

  const back = (): void => {
    uiBack();
    gameStore.setScreen('menu');
  };

  return (
    <div className="screen settings-screen">
      <header className="sub-header">
        <button type="button" className="btn btn--ghost" onClick={back}>
          ← Back
        </button>
        <div className="sub-header__title">
          <span className="eyebrow">Race control</span>
          <h2>Settings</h2>
        </div>
        <div className="sub-header__meta">
          <span>Build</span>
          <strong>v1.0.0</strong>
        </div>
      </header>

      <div className="settings-layout">
        <section className="panel settings-panel">
          <div className="panel__heading">
            <span className="eyebrow">Graphics</span>
            <span className="panel__count">Live preview</span>
          </div>
          <div className="graphics-grid">
            {GRAPHICS.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`graphics-card ${save.graphics === option.id ? 'is-active' : ''}`}
                onClick={() => {
                  uiClick();
                  game.setGraphics(option.id);
                }}
              >
                <span className="graphics-card__top">
                  <strong>{option.title}</strong>
                  <span className="graphics-card__dot" />
                </span>
                <span className="graphics-card__copy">{option.copy}</span>
                <span className="graphics-card__spec">
                  {GRAPHICS_PRESETS[option.id].shadows ? `${GRAPHICS_PRESETS[option.id].shadowMapSize}px shadows` : 'No shadows'}
                  {' · '}
                  {GRAPHICS_PRESETS[option.id].pixelRatio}× DPR
                  {' · '}
                  {GRAPHICS_PRESETS[option.id].treeCount} props
                </span>
              </button>
            ))}
          </div>
          <p className="settings-note">
            Resolution, shadows and smoke change instantly. Scenery density is rebuilt the next
            time you start a race.
          </p>

          <div className="settings-divider" />

          <div className="panel__heading">
            <span className="eyebrow">Difficulty</span>
            <span className="panel__count">AI pace</span>
          </div>
          <div className="segmented segmented--wide">
            {DIFFICULTIES.map((level) => (
              <button
                key={level}
                type="button"
                className={`segment ${save.difficulty === level ? 'is-active' : ''}`}
                onClick={() => {
                  uiClick();
                  game.setDifficulty(level);
                }}
              >
                <strong>{DIFFICULTY_SETTINGS[level].label}</strong>
                <span>{Math.round(DIFFICULTY_SETTINGS[level].speedScale * 100)}% pace</span>
              </button>
            ))}
          </div>
        </section>

        <section className="panel settings-panel">
          <div className="panel__heading">
            <span className="eyebrow">Audio</span>
            <span className="panel__count">Synthesized</span>
          </div>
          <div className="audio-row">
            <span className="audio-row__icon" aria-hidden="true">♪</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(save.volume * 100)}
              onChange={(event) => game.setVolume(Number(event.target.value) / 100)}
              aria-label="Master volume"
            />
            <strong>{Math.round(save.volume * 100)}%</strong>
          </div>
          <button
            type="button"
            className={`toggle-row ${save.muted ? 'is-off' : ''}`}
            onClick={() => {
              uiClick();
              game.setMuted(!save.muted);
            }}
          >
            <span>
              <strong>Master audio</strong>
              <small>{save.muted ? 'Muted — engine and effects off' : 'Engine, tyres, wind and interface sounds'}</small>
            </span>
            <span className="toggle" aria-hidden="true"><span /></span>
          </button>

          <div className="settings-divider" />

          <div className="panel__heading">
            <span className="eyebrow">Default camera</span>
            <span className="panel__count">C to cycle</span>
          </div>
          <div className="camera-grid">
            {CAMERAS.map((camera) => (
              <button
                key={camera.id}
                type="button"
                className={`camera-card ${save.camera === camera.id ? 'is-active' : ''}`}
                onClick={() => {
                  uiClick();
                  game.setCameraMode(camera.id);
                }}
              >
                <strong>{camera.label}</strong>
                <span>{camera.copy}</span>
              </button>
            ))}
          </div>

          <div className="settings-divider" />

          <div className="panel__heading">
            <span className="eyebrow">Progress</span>
            <span className="panel__count">Local storage</span>
          </div>
          <div className="reset-row">
            <p>
              Best lap times, selected car, circuit and settings are stored in this browser.
            </p>
            <button
              type="button"
              className={`btn ${confirmReset ? 'btn--danger' : 'btn--ghost'}`}
              onClick={() => {
                if (!confirmReset) {
                  setConfirmReset(true);
                  return;
                }
                gameStore.resetProgress();
                const next = gameStore.getState().save;
                game.setGraphics(next.graphics);
                game.applyAudioSettings();
                setConfirmReset(false);
                uiClick();
              }}
            >
              {confirmReset ? 'Confirm reset' : 'Reset progress'}
            </button>
          </div>
        </section>

        <section className="panel settings-panel settings-panel--controls">
          <div className="panel__heading">
            <span className="eyebrow">Controls</span>
            <span className="panel__count">Keyboard · gamepad · touch</span>
          </div>
          <div className="control-table">
            <div><span><kbd>W</kbd> <kbd>↑</kbd></span><strong>Throttle</strong></div>
            <div><span><kbd>S</kbd> <kbd>↓</kbd></span><strong>Brake / reverse</strong></div>
            <div><span><kbd>A</kbd> <kbd>D</kbd> <kbd>←</kbd> <kbd>→</kbd></span><strong>Steer</strong></div>
            <div><span><kbd>Space</kbd></span><strong>Handbrake</strong></div>
            <div><span><kbd>C</kbd></span><strong>Cycle camera</strong></div>
            <div><span><kbd>R</kbd></span><strong>Reset to racing line</strong></div>
            <div><span><kbd>Esc</kbd> / <kbd>P</kbd></span><strong>Pause</strong></div>
            <div><span><kbd>M</kbd></span><strong>Mute audio</strong></div>
          </div>
          <p className="settings-note">
            Gamepads are detected automatically: left stick steers, triggers apply throttle and
            brake, A is handbrake, Y resets the car.
          </p>
        </section>
      </div>

      <footer className="sub-footer">
        <span>Changes are saved automatically</span>
        <span>Headphones recommended</span>
      </footer>
    </div>
  );
}
