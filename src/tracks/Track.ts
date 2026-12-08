import * as THREE from 'three';
import type { TrackConfig } from './TrackConfig';
import type { PhysicsWorld } from '../physics/PhysicsWorld';

export interface TrackSample {
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  curvature: number;
  distance: number;
}

export interface GridSlot {
  position: THREE.Vector3;
  yaw: number;
  progress: number;
}

export interface NearestResult {
  index: number;
  progress: number;
  distance: number;
  sample: TrackSample;
}

/**
 * Runtime representation of a circuit: sampled centreline, checkpoints,
 * grid slots and the visual root. Geometry/collider construction lives in
 * TrackBuilder.
 */
export class Track {
  readonly config: TrackConfig;
  readonly curve: THREE.CatmullRomCurve3;
  readonly samples: TrackSample[];
  readonly length: number;
  readonly minY: number;
  readonly maxY: number;
  readonly group: THREE.Group;
  readonly physics: PhysicsWorld;
  readonly checkpoints: number[];

  constructor(
    config: TrackConfig,
    curve: THREE.CatmullRomCurve3,
    samples: TrackSample[],
    group: THREE.Group,
    physics: PhysicsWorld,
    checkpoints: number[],
  ) {
    this.config = config;
    this.curve = curve;
    this.samples = samples;
    this.group = group;
    this.physics = physics;
    this.checkpoints = checkpoints;
    this.length = curve.getLength();

    let minY = Infinity;
    let maxY = -Infinity;
    for (const sample of samples) {
      minY = Math.min(minY, sample.position.y);
      maxY = Math.max(maxY, sample.position.y);
    }
    this.minY = minY;
    this.maxY = maxY;
  }

  get sampleCount(): number {
    return this.samples.length;
  }

  sampleAtProgress(progress: number): TrackSample {
    const normalized = ((progress % 1) + 1) % 1;
    const index = Math.floor(normalized * this.samples.length) % this.samples.length;
    return this.samples[index];
  }

  /** Interpolated position along the centreline. */
  positionAtProgress(progress: number, target = new THREE.Vector3()): THREE.Vector3 {
    const normalized = ((progress % 1) + 1) % 1;
    const raw = normalized * this.samples.length;
    const i = Math.floor(raw) % this.samples.length;
    const j = (i + 1) % this.samples.length;
    const t = raw - Math.floor(raw);
    return target.copy(this.samples[i].position).lerp(this.samples[j].position, t);
  }

  /**
   * Finds the closest centreline sample. A hint index keeps the search local
   * for O(1) cost during the race; pass -1 to scan the whole circuit.
   */
  nearest(position: THREE.Vector3, hint = -1): NearestResult {
    const count = this.samples.length;
    let bestIndex = 0;
    let bestDistance = Infinity;

    if (hint < 0) {
      for (let i = 0; i < count; i++) {
        const dx = this.samples[i].position.x - position.x;
        const dz = this.samples[i].position.z - position.z;
        const d = dx * dx + dz * dz;
        if (d < bestDistance) {
          bestDistance = d;
          bestIndex = i;
        }
      }
    } else {
      const window = Math.min(90, Math.floor(count / 3));
      for (let offset = -window; offset <= window; offset++) {
        const i = (hint + offset + count) % count;
        const dx = this.samples[i].position.x - position.x;
        const dz = this.samples[i].position.z - position.z;
        const d = dx * dx + dz * dz;
        if (d < bestDistance) {
          bestDistance = d;
          bestIndex = i;
        }
      }
    }

    // Refine along the segment to the next sample for smooth progress.
    const a = this.samples[bestIndex].position;
    const b = this.samples[(bestIndex + 1) % count].position;
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const denom = abx * abx + abz * abz;
    let t = 0;
    if (denom > 0.0001) {
      t = ((position.x - a.x) * abx + (position.z - a.z) * abz) / denom;
      t = Math.max(0, Math.min(1, t));
    }
    const progress = (bestIndex + t) / count;

    return {
      index: bestIndex,
      progress,
      distance: Math.sqrt(bestDistance),
      sample: this.samples[bestIndex],
    };
  }

  /** Maximum curvature in the next `meters` of travel. */
  curvatureAhead(progress: number, meters: number): number {
    const count = this.samples.length;
    const spacing = this.length / count;
    const steps = Math.max(2, Math.ceil(meters / spacing));
    const start = Math.floor((((progress % 1) + 1) % 1) * count);
    let maxCurvature = 0;
    for (let i = 0; i < steps; i++) {
      const index = (start + i) % count;
      if (this.samples[index].curvature > maxCurvature) {
        maxCurvature = this.samples[index].curvature;
      }
    }
    return maxCurvature;
  }

  getGridSlots(count: number, rideHeight: number): GridSlot[] {
    const slots: GridSlot[] = [];
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / 2);
      const side = i % 2 === 0 ? -1 : 1;
      const progress = 0.014 - row * 0.0075 + (i % 2) * 0.0008;
      const sample = this.sampleAtProgress(progress);
      const position = sample.position
        .clone()
        .addScaledVector(sample.right, side * 2.55);
      position.y += rideHeight + 0.08;
      const yaw = Math.atan2(sample.tangent.x, sample.tangent.z);
      slots.push({ position, yaw, progress });
    }
    return slots;
  }

  getStartLine(): { position: THREE.Vector3; yaw: number } {
    const sample = this.sampleAtProgress(0);
    return {
      position: sample.position.clone(),
      yaw: Math.atan2(sample.tangent.x, sample.tangent.z),
    };
  }

  dispose(): void {
    this.group.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.geometry.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const material of materials) {
          const anyMaterial = material as THREE.MeshStandardMaterial;
          anyMaterial.map?.dispose();
          anyMaterial.dispose();
        }
      }
    });
    this.group.removeFromParent();
  }
}
