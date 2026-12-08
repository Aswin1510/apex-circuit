import type { CarConfig } from '../../vehicles/CarConfig';

const LABELS: Array<[keyof CarConfig['stats'], string]> = [
  ['topSpeed', 'Top speed'],
  ['acceleration', 'Acceleration'],
  ['handling', 'Handling'],
  ['braking', 'Braking'],
];

export function StatBars({ stats }: { stats: CarConfig['stats'] }) {
  return (
    <div className="stat-bars">
      {LABELS.map(([key, label]) => (
        <div key={key} className="stat-bar">
          <span className="stat-bar__label">{label}</span>
          <span className="stat-bar__track">
            <span className="stat-bar__fill" style={{ width: `${stats[key]}%` }} />
          </span>
          <span className="stat-bar__value">{stats[key]}</span>
        </div>
      ))}
    </div>
  );
}
