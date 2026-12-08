import { useMemo } from 'react';
import { createTrackCurve, getTrackById } from '../../tracks/TrackConfig';

interface TrackMapProps {
  trackId: string;
  progress?: number;
  className?: string;
  compact?: boolean;
}

const SIZE = 100;
const PADDING = 8;

/**
 * Top-down circuit map generated straight from the same spline the physics
 * collider uses, so the map can never drift out of sync with the track.
 */
export function TrackMap({ trackId, progress, className, compact = false }: TrackMapProps) {
  const geometry = useMemo(() => {
    const track = getTrackById(trackId);
    const curve = createTrackCurve(track);
    const points = curve.getPoints(220);

    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const point of points) {
      minX = Math.min(minX, point.x);
      maxX = Math.max(maxX, point.x);
      minZ = Math.min(minZ, point.z);
      maxZ = Math.max(maxZ, point.z);
    }
    const range = Math.max(maxX - minX, maxZ - minZ, 1);
    const scale = (SIZE - PADDING * 2) / range;
    const centerX = (minX + maxX) / 2;
    const centerZ = (minZ + maxZ) / 2;
    const project = (x: number, z: number): [number, number] => [
      SIZE / 2 + (x - centerX) * scale,
      SIZE / 2 + (z - centerZ) * scale,
    ];

    const path = points
      .map((point, index) => {
        const [x, y] = project(point.x, point.z);
        return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
      })
      .join(' ');
    const start = project(points[0].x, points[0].z);
    const checkpoints = Array.from({ length: 6 }, (_, index) => {
      const point = curve.getPointAt((index + 1) / 6);
      return project(point.x, point.z);
    });

    return { path: `${path} Z`, start, checkpoints, curve, project };
  }, [trackId]);

  const marker = useMemo(() => {
    if (progress === undefined) return null;
    const normalized = ((progress % 1) + 1) % 1;
    const point = geometry.curve.getPointAt(normalized);
    return geometry.project(point.x, point.z);
  }, [geometry, progress]);

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className={`track-map ${compact ? 'track-map--compact' : ''} ${className ?? ''}`}
      role="img"
      aria-label="Circuit map"
    >
      <path d={geometry.path} className="track-map__shadow" />
      <path d={geometry.path} className="track-map__line" />
      {!compact &&
        geometry.checkpoints.map(([x, y], index) => (
          <circle key={index} cx={x} cy={y} r={0.6} className="track-map__checkpoint" />
        ))}
      <circle cx={geometry.start[0]} cy={geometry.start[1]} r={1.9} className="track-map__start" />
      {marker && (
        <g className="track-map__car">
          <circle cx={marker[0]} cy={marker[1]} r={3.1} className="track-map__car-pulse" />
          <circle cx={marker[0]} cy={marker[1]} r={1.7} className="track-map__car-dot" />
        </g>
      )}
    </svg>
  );
}
