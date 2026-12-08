import { CARS, getCarById } from '../../vehicles/CarConfig';
import { gameStore, useGameStore } from '../../store/GameStore';
import { formatTime } from '../../utils/MathUtils';
import { game } from '../../core/Game';
import { StatBars } from '../components/StatBars';
import { uiBack, uiClick } from '../sound';

export function GarageScreen() {
  const carId = useGameStore((state) => state.save.carId);
  const trackId = useGameStore((state) => state.save.trackId);
  const car = getCarById(carId);
  const best = useGameStore((state) => state.save.bestLaps[`${state.save.trackId}:${state.save.carId}`]);

  const select = (id: string): void => {
    if (id === carId) return;
    uiClick();
    gameStore.selectCar(id);
  };

  return (
    <div className="screen garage-screen">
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
          <span className="eyebrow">Apex Motorsport</span>
          <h2>The Garage</h2>
        </div>
        <div className="sub-header__meta">
          <span>Selected</span>
          <strong>{car.name}</strong>
        </div>
      </header>

      <div className="garage-layout">
        <section className="panel garage-list" aria-label="Car roster">
          <div className="panel__heading">
            <span className="eyebrow">Roster · 04</span>
            <span className="panel__count">{String(CARS.length).padStart(2, '0')} machines</span>
          </div>
          <div className="car-list">
            {CARS.map((entry, index) => (
              <button
                key={entry.id}
                type="button"
                className={`car-row ${entry.id === carId ? 'is-active' : ''}`}
                onClick={() => select(entry.id)}
              >
                <span className="car-row__index">{String(index + 1).padStart(2, '0')}</span>
                <span className="car-row__body">
                  <span className="car-row__name">{entry.name}</span>
                  <span className="car-row__category">{entry.category}</span>
                </span>
                <span className="car-row__drive">{entry.physics.drive}</span>
                <span className="car-row__chevron" aria-hidden="true">→</span>
              </button>
            ))}
          </div>

          <div className="garage-specs">
            <div className="spec">
              <span>Mass</span>
              <strong>{car.physics.massKg} kg</strong>
            </div>
            <div className="spec">
              <span>Top speed</span>
              <strong>{car.physics.maxSpeedKmh} km/h</strong>
            </div>
            <div className="spec">
              <span>Drivetrain</span>
              <strong>{car.physics.drive}</strong>
            </div>
            <div className="spec">
              <span>Gears</span>
              <strong>{car.gearCount}-speed</strong>
            </div>
          </div>

          <div className="garage-best">
            <span>Best lap at {trackId === 'coastal' ? 'Coastal' : trackId === 'forest' ? 'Forest' : 'Apex GP'}</span>
            <strong>{formatTime(best ?? null)}</strong>
          </div>
        </section>

        <section className="garage-detail">
          <div className="garage-detail__head">
            <span className="eyebrow">{car.category}</span>
            <h1>{car.name}</h1>
            <p className="garage-tagline">{car.tagline}</p>
          </div>

          <p className="garage-description">{car.description}</p>

          <StatBars stats={car.stats} />

          <div className="garage-actions">
            <div className="garage-price">
              <span>Status</span>
              <strong>{carId === gameStore.getState().save.carId ? 'Race-ready' : 'In the garage'}</strong>
            </div>
            <div className="garage-buttons">
              <button
                type="button"
                className="btn btn--gold"
                onClick={() => {
                  uiClick();
                  gameStore.setScreen('tracks');
                }}
              >
                Choose circuit →
              </button>
            </div>
          </div>
        </section>
      </div>

      <footer className="sub-footer">
        <span>All cars are original procedural models · no third-party assets</span>
        <span>{game.currentMode === 'showroom' ? 'Turntable live' : ''}</span>
      </footer>
    </div>
  );
}
