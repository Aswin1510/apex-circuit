import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { CameraMode } from '../config/GameConfig';
import type { Vehicle } from '../vehicles/Vehicle';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import { clamp, damp } from '../utils/MathUtils';

const UP = new THREE.Vector3(0, 1, 0);

/**
 * Chase / close chase / hood / cockpit cameras with smoothing, speed-reactive
 * distance + FOV, and barrier-aware chase collision.
 */
export class CameraManager {
  readonly camera: THREE.PerspectiveCamera;
  mode: CameraMode = 'chase';
  private vehicle: Vehicle | null = null;
  private physics: PhysicsWorld | null = null;
  private smoothedPosition = new THREE.Vector3();
  private smoothedLook = new THREE.Vector3();
  private initialized = false;
  private trauma = 0;
  private temp = new THREE.Vector3();
  private temp2 = new THREE.Vector3();

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
  }

  setTarget(vehicle: Vehicle, physics: PhysicsWorld, immediate = true): void {
    this.vehicle = vehicle;
    this.physics = physics;
    if (immediate) this.initialized = false;
  }

  setMode(mode: CameraMode, immediate = false): void {
    this.mode = mode;
    if (mode === 'cockpit' || mode === 'hood') {
      // Close cameras must snap rather than swing through the car.
      this.initialized = false;
    }
    if (this.vehicle) {
      this.vehicle.visual.bodyGroup.visible = mode !== 'cockpit';
    }
    if (immediate) this.initialized = false;
  }

  cycle(): CameraMode {
    const modes: CameraMode[] = ['chase', 'close', 'hood', 'cockpit'];
    const index = modes.indexOf(this.mode);
    const next = modes[(index + 1) % modes.length];
    this.setMode(next);
    return next;
  }

  addShake(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  update(dt: number): void {
    if (!this.vehicle) return;
    const car = this.vehicle;
    const position = car.position;
    const forward = car.forward;
    const speed = Math.abs(car.forwardSpeed);
    const speedRatio = clamp(speed / 75, 0, 1);

    let desiredPosition = this.temp;
    let lookTarget = this.temp2;
    let fov = 62;
    let lambda = 7;

    if (this.mode === 'chase' || this.mode === 'close') {
      const close = this.mode === 'close';
      const distance = (close ? 4.4 : 6.6) + speedRatio * (close ? 1.1 : 2.0);
      const height = (close ? 1.55 : 2.15) + speedRatio * 0.45;
      desiredPosition = position
        .clone()
        .addScaledVector(forward, -distance)
        .addScaledVector(UP, height);
      // Slight lateral lead makes cornering feel alive.
      const right = car.right;
      desiredPosition.addScaledVector(right, car.steerAngle * speed * 0.02);
      lookTarget = position
        .clone()
        .addScaledVector(forward, 6.5 + speedRatio * 5)
        .addScaledVector(UP, 1.05);
      fov = (close ? 66 : 62) + speedRatio * (close ? 8 : 12);
      lambda = close ? 10 : 7;

      // Camera collision: keep the view out of walls and buildings.
      if (this.physics) {
        const origin = position.clone().addScaledVector(UP, 1.2);
        const direction = desiredPosition.clone().sub(origin);
        const distanceToCamera = direction.length();
        if (distanceToCamera > 0.01) {
          direction.normalize();
          const ray = new RAPIER.Ray(
            { x: origin.x, y: origin.y, z: origin.z },
            { x: direction.x, y: direction.y, z: direction.z },
          );
          const hit = this.physics.world.castRay(
            ray,
            distanceToCamera,
            true,
            undefined,
            undefined,
            undefined,
            car.body,
          );
          if (hit && hit.timeOfImpact < distanceToCamera) {
            desiredPosition = origin
              .clone()
              .addScaledVector(direction, Math.max(1.4, hit.timeOfImpact - 0.35));
          }
        }
      }
    } else if (this.mode === 'hood') {
      desiredPosition = position
        .clone()
        .addScaledVector(forward, car.car.physics.chassisHalf.z * 0.42)
        .addScaledVector(UP, car.car.physics.chassisHalf.y + 0.62);
      const right = car.right;
      desiredPosition.addScaledVector(right, 0);
      lookTarget = position
        .clone()
        .addScaledVector(forward, 28)
        .addScaledVector(UP, 0.8);
      fov = 72 + speedRatio * 10;
      lambda = 24;
    } else {
      // Cockpit
      desiredPosition = position
        .clone()
        .addScaledVector(forward, car.car.style === 'formula' ? -0.15 : 0.1)
        .addScaledVector(UP, car.car.physics.chassisHalf.y + 0.78);
      lookTarget = position
        .clone()
        .addScaledVector(forward, 30)
        .addScaledVector(UP, 0.75);
      fov = 76 + speedRatio * 12;
      lambda = 30;
      this.vehicle.visual.bodyGroup.visible = false;
    }

    if (this.mode !== 'cockpit' && this.vehicle) {
      this.vehicle.visual.bodyGroup.visible = true;
    }

    if (!this.initialized) {
      this.smoothedPosition.copy(desiredPosition);
      this.smoothedLook.copy(lookTarget);
      this.initialized = true;
    } else {
      const blend = 1 - Math.exp(-lambda * dt);
      this.smoothedPosition.lerp(desiredPosition, blend);
      this.smoothedLook.lerp(lookTarget, 1 - Math.exp(-lambda * 1.4 * dt));
    }

    this.camera.position.copy(this.smoothedPosition);

    // Impact shake.
    this.trauma = Math.max(0, this.trauma - dt * 1.5);
    if (this.trauma > 0.001) {
      const shake = this.trauma * this.trauma;
      this.camera.position.x += (Math.random() - 0.5) * shake * 0.55;
      this.camera.position.y += (Math.random() - 0.5) * shake * 0.4;
      this.camera.position.z += (Math.random() - 0.5) * shake * 0.55;
    }

    this.camera.lookAt(this.smoothedLook);
    this.camera.fov = damp(this.camera.fov, fov, 4, dt);
    this.camera.updateProjectionMatrix();
  }
}
