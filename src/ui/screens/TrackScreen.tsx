import { game } from '../../core/Game';
import {
  DIFFICULTY_SETTINGS,
  RACE_LAPS,
  TOTAL_RACERS,
  type Difficulty,
} from '../../config/GameConfig';
import { getCarById } from '../../vehicles/CarConfig';
import {
  getTrackById,
  TRACKS,
  trackLengthMeters,
} from '../../tracks/TrackConfig';
import { gameStore, useGameStore } from '../../store/GameStore';
import { formatTime } from '../../utils/MathUtils';
import { TrackMap } from '../components/TrackMap';
import { uiBack, uiClick } from '../sound';

const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard'];

export function TrackScreen() {
  const trackId = useGameStore((state) => state.save.trackId);
  const carId = useGameStore((state) => state.save.carId);
  const difficulty = useGameStore((state) => state.save.difficulty);
  const car = getCarById(carId);
  const track = getTrackById(trackId);
  const best = useGameStore((state) => state.save.bestLaps[`${state.save.trackId}:${state.save.carId}`]);
  const lengthKm = trackLengthMeters(track) / 1000;

  const choose = (id: string): void => {
    if (id === trackId) return;
    uiClick();
    gameStore.selectTrack(id);
  };

  const start = (): void => {
    uiClick();
    void game.enter();
    gameStore.setScreen('race');
  };

  return (
    <div className="screen track-screen">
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
          <span className="eyebrow">World tour · 03 circuits</span>
          <h2>Choose Your Circuit</h2>
        </div>
        <div className="sub-header__meta">
          <span>Entry</span>
          <strong>{car.name}</strong>
        </div>
        <button type="button" className="btn btn--gold track-start-shortcut" onClick={start}>
          Start race
          <span aria-hidden="true">→</span>
        </button>
      </header>

      <div className="track-layout">
        <section className="panel track-list" aria-label="Circuit list">
          <div className="panel__heading">
            <span className="eyebrow">Calendar</span>
            <span className="panel__count">3 events</span>
          </div>
          {TRACKS.map((entry, index) => (
            <button
              key={entry.id}
              type="button"
              className={`track-row ${entry.id === trackId ? 'is-active' : ''}`}
              onClick={() => choose(entry.id)}
            >
              <span className="track-row__index">{String(index + 1).padStart(2, '0')}</span>
              <TrackMap trackId={entry.id} compact />
              <span className="track-row__body">
                <span className="track-row__name">{entry.name}</span>
                <span className="track-row__location">{entry.location}</span>
              </span>
              <span className={`track-row__difficulty is-${entry.difficulty.toLowerCase()}`}>
                {entry.difficulty}
              </span>
            </button>
          ))}

          <div className="track-note">
            <span className="eyebrow">Race format</span>
            <p>
              {RACE_LAPS} laps · {TOTAL_RACERS} cars · standing grid start. Every lap is validated
              by six checkpoints — cut the course and the lap will not count.
            </p>
          </div>
        </section>

        <section className="track-detail">
          <div className="track-detail__map">
            <TrackMap trackId={trackId} className="track-map--large" />
            <span className="track-detail__map-label">{track.location}</span>
          </div>

          <div className="track-detail__info">
            <span className="eyebrow">{track.subtitle}</span>
            <h1>{track.name}</h1>
            <p className="track-description">{track.description}</p>

            <div className="track-metrics">
              <div>
                <span>Length</span>
                <strong>{lengthKm.toFixed(2)} km</strong>
              </div>
              <div>
                <span>Corners</span>
                <strong>{track.corners}</strong>
              </div>
              <div>
                <span>Width</span>
                <strong>{track.width} m</strong>
              </div>
              <div>
                <span>Best lap</span>
                <strong>{formatTime(best ?? null)}</strong>
              </div>
            </div>

            <div className="difficulty-block">
              <div>
                <span className="eyebrow">AI difficulty</span>
                <p>{DIFFICULTY_SETTINGS[difficulty].label} — opponents run at {Math.round(DIFFICULTY_SETTINGS[difficulty].speedScale * 100)}% pace.</p>
              </div>
              <div className="segmented">
                {DIFFICULTIES.map((level) => (
                  <button
                    key={level}
                    type="button"
                    className={`segment ${difficulty === level ? 'is-active' : ''}`}
                    onClick={() => {
                      uiClick();
                      game.setDifficulty(level);
                    }}
                  >
                    {DIFFICULTY_SETTINGS[level].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="track-actions">
              <button type="button" className="btn btn--gold btn--large" onClick={start}>
                Start race
                <span aria-hidden="true">→</span>
              </button>
              <span className="track-actions__hint">
                {car.name} · {car.physics.drive} · {car.physics.maxSpeedKmh} km/h
              </span>
            </div>
          </div>
        </section>
      </div>

      <footer className="sub-footer">
        <span>Tip: brake before the apex, get on the power early.</span>
        <span>Esc to pause during a race</span>
      </footer>
    </div>
  );
}
