import { game } from '../../core/Game';
import {
  DIFFICULTY_SETTINGS,
  GRAPHICS_PRESETS,
  type GraphicsPreset,
} from '../../config/GameConfig';
import { gameStore, useGameStore } from '../../store/GameStore';
import { getTrackById } from '../../tracks/TrackConfig';
import { formatTime } from '../../utils/MathUtils';
import { TrackMap } from '../components/TrackMap';
import { TouchControls } from '../components/TouchControls';
import { uiClick } from '../sound';

const RPM_SEGMENTS = 22;
const GRAPHICS_ORDER: GraphicsPreset[] = ['low', 'medium', 'high'];

export function RaceHud() {
  const hud = useGameStore((state) => state.hud);
  const paused = useGameStore((state) => state.paused);
  const save = useGameStore((state) => state.save);
  const track = getTrackById(save.trackId);
  const rpmFraction = Math.min(1, hud.rpm / Math.max(1, hud.maxRpm));
  const activeSegments = Math.round(rpmFraction * RPM_SEGMENTS);

  if (paused) {
    return (
      <div className="screen pause-screen">
        <div className="pause-panel">
          <span className="eyebrow">Session paused</span>
          <h2>Take a breath.</h2>
          <p>
            {track.name} · {hud.lap}/{hud.totalLaps} laps · {DIFFICULTY_SETTINGS[save.difficulty].label}{' '}
            AI
          </p>
          <div className="pause-actions">
            <button
              type="button"
              className="btn btn--gold btn--large"
              onClick={() => {
                uiClick();
                game.setPaused(false);
              }}
            >
              Resume race
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                uiClick();
                game.restartRace();
              }}
            >
              Restart race
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                uiClick();
                gameStore.setScreen('menu');
              }}
            >
              Quit to menu
            </button>
          </div>

          <div className="pause-graphics">
            <span className="eyebrow">Graphics preset</span>
            <div className="segmented">
              {GRAPHICS_ORDER.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`segment ${save.graphics === preset ? 'is-active' : ''}`}
                  onClick={() => {
                    uiClick();
                    game.setGraphics(preset);
                  }}
                >
                  {GRAPHICS_PRESETS[preset].preset}
                </button>
              ))}
            </div>
            <small>Scenery density updates on the next race. Resolution and shadows are instant.</small>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="hud">
      <div className="hud-progress" aria-hidden="true">
        <span style={{ width: `${Math.max(0, Math.min(1, hud.trackProgress)) * 100}%` }} />
      </div>

      <div className="hud-top">
        <div className="hud-position">
          <span className="eyebrow">Position</span>
          <strong>P{hud.position}</strong>
          <em>/ {hud.totalRacers}</em>
        </div>

        <div className="hud-lap">
          <span className="eyebrow">Lap</span>
          <strong>{hud.lap}</strong>
          <em>/ {hud.totalLaps}</em>
        </div>

        <div className="hud-timers">
          <div>
            <span>Race</span>
            <strong>{formatTime(hud.totalTime)}</strong>
          </div>
          <div>
            <span>Lap {hud.lap}</span>
            <strong>{formatTime(hud.lapTime)}</strong>
          </div>
          <div>
            <span>Best</span>
            <strong>{formatTime(hud.bestLap)}</strong>
          </div>
        </div>

        <div className="hud-track">
          <span className="eyebrow">{track.subtitle}</span>
          <strong>{track.name}</strong>
          <span>{track.location}</span>
        </div>

        <button
          type="button"
          className="hud-pause"
          aria-label="Pause race"
          onClick={() => {
            uiClick();
            game.togglePause();
          }}
        >
          <span aria-hidden="true">Ⅱ</span>
        </button>
      </div>

      {hud.countdown && (
        <div className={`countdown ${hud.countdown === 'GO!' ? 'countdown--go' : ''}`} key={hud.countdown}>
          <span>{hud.countdown}</span>
        </div>
      )}

      <div className="hud-center">
        {hud.wrongWay && <div className="hud-warning hud-warning--danger">Wrong way</div>}
        {!hud.wrongWay && hud.invalidLap && (
          <div className="hud-warning hud-warning--danger">Lap invalid · checkpoint missed</div>
        )}
        {!hud.wrongWay && !hud.invalidLap && hud.offTrack && (
          <div className="hud-warning hud-warning--warn">Off track</div>
        )}
        {!hud.wrongWay && !hud.invalidLap && !hud.offTrack && hud.airborne && hud.speed > 25 && (
          <div className="hud-warning hud-warning--info">Airborne</div>
        )}
        {hud.drift > 0.5 && hud.speed > 45 && (
          <div className="hud-drift">Drift <span>{Math.round(hud.drift * 100)}%</span></div>
        )}
      </div>

      <div className="hud-minimap">
        <div className="hud-minimap__head">
          <span className="eyebrow">Sector map</span>
          <span>{track.name}</span>
        </div>
        <TrackMap trackId={save.trackId} progress={hud.trackProgress} compact />
        <div className="hud-minimap__foot">
          <span>LAP {hud.lap} / {hud.totalLaps}</span>
          <strong>{formatTime(hud.lapTime)}</strong>
        </div>
      </div>

      <div className="hud-speed">
        <div className="hud-speed__readout">
          <strong>{hud.speed}</strong>
          <span>KM/H</span>
        </div>
        <div className="hud-speed__gear">
          <span className="eyebrow">Gear</span>
          <strong>{hud.gear}</strong>
        </div>
        <div className="hud-speed__rpm">
          {Array.from({ length: RPM_SEGMENTS }, (_, index) => (
            <span
              key={index}
              className={`rpm-segment ${index < activeSegments ? 'is-on' : ''} ${
                index >= RPM_SEGMENTS - 4 ? 'is-redline' : ''
              }`}
            />
          ))}
        </div>
        <div className="hud-speed__meta">
          <span>{hud.raceStarted ? 'GREEN FLAG' : 'FORMATION LAP'}</span>
          <span>{hud.speed === 0 && hud.raceStarted ? 'STOPPED' : ''}</span>
        </div>
      </div>

      <div className="hud-help">
        <span><kbd>C</kbd> camera</span>
        <span><kbd>R</kbd> reset</span>
        <span><kbd>Esc</kbd> pause</span>
      </div>

      <TouchControls />
    </div>
  );
}
