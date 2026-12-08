import { gameStore, useGameStore } from '../../store/GameStore';
import { DIFFICULTY_SETTINGS } from '../../config/GameConfig';
import { gapLabel } from '../../racing/RaceManager';
import { formatTime, ordinal } from '../../utils/MathUtils';
import { uiClick } from '../sound';

export function ResultsScreen() {
  const results = useGameStore((state) => state.results);
  const save = useGameStore((state) => state.save);

  const go = (screen: 'race' | 'tracks' | 'menu'): void => {
    uiClick();
    gameStore.setScreen(screen);
  };

  if (!results) {
    return (
      <div className="screen results-screen">
        <div className="results-empty panel">
          <span className="eyebrow">No classification available</span>
          <h2>The timing screen is empty.</h2>
          <button type="button" className="btn btn--gold" onClick={() => go('menu')}>
            Back to menu
          </button>
        </div>
      </div>
    );
  }

  const podium = results.position <= 3;
  const bestForKey = save.bestLaps[`${save.trackId}:${save.carId}`];

  return (
    <div className="screen results-screen">
      <div className="results-head">
        <div className="results-head__copy">
          <span className="eyebrow">Chequered flag · {results.trackName}</span>
          <h1>{podium ? (results.position === 1 ? 'Victory.' : 'On the podium.') : 'Race complete.'}</h1>
          <p>
            {results.carName} · {DIFFICULTY_SETTINGS[results.difficulty].label} AI · 3 laps
          </p>
        </div>
        <div className={`results-position ${podium ? 'is-podium' : ''}`}>
          <span className="results-position__place">{ordinal(results.position)}</span>
          <span className="eyebrow">of {results.rows.length}</span>
        </div>
      </div>

      <div className="results-layout">
        <section className="panel results-table-panel">
          <div className="panel__heading">
            <span className="eyebrow">Final classification</span>
            <span className="panel__count">{results.trackName}</span>
          </div>
          <table className="results-table">
            <thead>
              <tr>
                <th>Pos</th>
                <th>Driver</th>
                <th>Machine</th>
                <th className="num">Laps</th>
                <th className="num">Best lap</th>
                <th className="num">Gap</th>
              </tr>
            </thead>
            <tbody>
              {results.rows.map((row) => (
                <tr key={`${row.position}-${row.name}`} className={row.isPlayer ? 'is-player' : ''}>
                  <td className="pos">{String(row.position).padStart(2, '0')}</td>
                  <td>
                    <span className="driver-name">
                      {row.name}
                      {row.isPlayer && <em>You</em>}
                    </span>
                  </td>
                  <td className="muted">{row.carName}</td>
                  <td className="num">{row.laps}</td>
                  <td className="num">{formatTime(row.bestLap)}</td>
                  <td className="num gap">{gapLabel(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <aside className="results-side">
          <section className="panel results-summary">
            <span className="eyebrow">Your race</span>
            <div className="summary-row">
              <span>Total time</span>
              <strong>{formatTime(results.totalTime)}</strong>
            </div>
            <div className="summary-row">
              <span>Best lap</span>
              <strong>{formatTime(results.bestLap)}</strong>
            </div>
            <div className="summary-row">
              <span>Circuit</span>
              <strong>{results.trackName}</strong>
            </div>
            <div className="summary-row">
              <span>Machine</span>
              <strong>{results.carName}</strong>
            </div>
            {results.bestLap !== null && (
              <div className="results-best-badge">
                <span aria-hidden="true">★</span>
                <div>
                  <strong>Fastest lap of your race</strong>
                  <small>
                    Stored best: {formatTime(bestForKey ?? results.bestLap)}
                  </small>
                </div>
              </div>
            )}
          </section>

          <section className="panel results-actions">
            <button type="button" className="btn btn--gold btn--large" onClick={() => go('race')}>
              Race again
              <span aria-hidden="true">↻</span>
            </button>
            <button type="button" className="btn" onClick={() => go('tracks')}>
              Change circuit
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => go('menu')}>
              Main menu
            </button>
          </section>
        </aside>
      </div>

      <footer className="sub-footer">
        <span>Every lap validated by six checkpoints</span>
        <span>Results saved locally</span>
      </footer>
    </div>
  );
}
