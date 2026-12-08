import RAPIER from '@dimforge/rapier3d-compat';
import { PHYSICS } from '../config/GameConfig';

/**
 * Thin wrapper around the Rapier world. A fresh world is created for every
 * race so teardown is deterministic and leak-free.
 */
export class PhysicsWorld {
  readonly world: RAPIER.World;

  constructor() {
    this.world = new RAPIER.World({ x: 0, y: PHYSICS.gravity, z: 0 });
    this.world.timestep = PHYSICS.fixedStep;
  }

  step(): void {
    this.world.step();
  }

  dispose(): void {
    this.world.free();
  }
}

export async function initPhysics(): Promise<void> {
  await RAPIER.init();
}
