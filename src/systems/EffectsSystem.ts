import * as THREE from 'three';
import type { Vehicle } from '../vehicles/Vehicle';
import { clamp } from '../utils/MathUtils';

const MAX_SKID_QUADS = 520;
const SMOKE_POOL = 56;

/**
 * Tyre smoke sprites and a ring-buffered skid-mark ribbon. Both are pooled and
 * cheap enough for mid-range GPUs.
 */
export class EffectsSystem {
  private smokeEnabled: boolean;
  private smoke: Array<{
    sprite: THREE.Sprite;
    material: THREE.SpriteMaterial;
    velocity: THREE.Vector3;
    life: number;
    maxLife: number;
    active: boolean;
  }> = [];
  private smokeTimer = 0;
  private skidGeometry: THREE.BufferGeometry;
  private skidPositions: Float32Array;
  private skidCursor = 0;
  private lastSkid: Array<THREE.Vector3 | null> = [null, null];
  private skidMaterial: THREE.MeshBasicMaterial;
  private skidMesh: THREE.Mesh;
  private smokeTexture: THREE.CanvasTexture;

  constructor(scene: THREE.Scene, smokeEnabled: boolean) {
    this.smokeEnabled = smokeEnabled;
    this.smokeTexture = EffectsSystem.createSmokeTexture();

    for (let i = 0; i < SMOKE_POOL; i++) {
      const material = new THREE.SpriteMaterial({
        map: this.smokeTexture,
        color: 0xd8d6d0,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(material);
      sprite.visible = false;
      sprite.scale.setScalar(1);
      scene.add(sprite);
      this.smoke.push({
        sprite,
        material,
        velocity: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        active: false,
      });
    }

    this.skidPositions = new Float32Array(MAX_SKID_QUADS * 4 * 3);
    this.skidPositions.fill(-1000);
    const indices = new Uint32Array(MAX_SKID_QUADS * 6);
    for (let i = 0; i < MAX_SKID_QUADS; i++) {
      const v = i * 4;
      const base = i * 6;
      indices[base] = v;
      indices[base + 1] = v + 2;
      indices[base + 2] = v + 1;
      indices[base + 3] = v + 1;
      indices[base + 4] = v + 2;
      indices[base + 5] = v + 3;
    }
    this.skidGeometry = new THREE.BufferGeometry();
    this.skidGeometry.setAttribute('position', new THREE.BufferAttribute(this.skidPositions, 3));
    this.skidGeometry.setIndex(new THREE.BufferAttribute(indices, 1));
    this.skidGeometry.computeBoundingSphere();
    this.skidMaterial = new THREE.MeshBasicMaterial({
      color: 0x0b0b0d,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      side: THREE.DoubleSide,
    });
    this.skidMesh = new THREE.Mesh(this.skidGeometry, this.skidMaterial);
    this.skidMesh.frustumCulled = false;
    this.skidMesh.renderOrder = 2;
    scene.add(this.skidMesh);
  }

  private static createSmokeTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const gradient = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
      gradient.addColorStop(0, 'rgba(255,255,255,0.55)');
      gradient.addColorStop(0.45, 'rgba(230,230,230,0.28)');
      gradient.addColorStop(1, 'rgba(210,210,210,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 64, 64);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  setSmokeEnabled(enabled: boolean): void {
    this.smokeEnabled = enabled;
    if (!enabled) {
      for (const puff of this.smoke) {
        puff.active = false;
        puff.sprite.visible = false;
      }
    }
  }

  update(dt: number, vehicle: Vehicle, trackY: number, offTrack: boolean): void {
    const car = vehicle.car;
    const position = vehicle.position;
    const forward = vehicle.forward;
    const right = vehicle.right;
    const rearZ = -car.physics.wheelBaseZ;
    const surfaceY = trackY + 0.02;

    const slipping =
      (vehicle.slip > 0.3 || (vehicle.controls.handbrake && vehicle.speedKmh > 12)) &&
      vehicle.groundedWheels > 0;

    // ---- Skid marks ----
    for (let wheel = 0; wheel < 2; wheel++) {
      const side = wheel === 0 ? -1 : 1;
      const point = position
        .clone()
        .addScaledVector(forward, rearZ)
        .addScaledVector(right, side * car.physics.trackX);
      point.y = surfaceY;
      const last = this.lastSkid[wheel];

      if (slipping) {
        if (!last) {
          this.lastSkid[wheel] = point.clone();
        } else {
          const distance = last.distanceTo(point);
          if (distance > 0.22) {
            const width = 0.17;
            const a = last.clone().addScaledVector(right, -width);
            const b = last.clone().addScaledVector(right, width);
            const c = point.clone().addScaledVector(right, -width);
            const d = point.clone().addScaledVector(right, width);
            this.writeSkidQuad(a, b, c, d);
            last.copy(point);
          }
        }
      } else {
        this.lastSkid[wheel] = null;
      }
    }

    // ---- Smoke ----
    if (this.smokeEnabled && slipping) {
      this.smokeTimer -= dt;
      if (this.smokeTimer <= 0) {
        this.smokeTimer = 0.045;
        for (let wheel = 0; wheel < 2; wheel++) {
          const side = wheel === 0 ? -1 : 1;
          const origin = position
            .clone()
            .addScaledVector(forward, rearZ)
            .addScaledVector(right, side * car.physics.trackX);
          origin.y = surfaceY + 0.12;
          this.spawnSmoke(origin, right, offTrack);
        }
      }
    }

    for (const puff of this.smoke) {
      if (!puff.active) continue;
      puff.life -= dt;
      if (puff.life <= 0) {
        puff.active = false;
        puff.sprite.visible = false;
        continue;
      }
      const t = puff.life / puff.maxLife;
      puff.sprite.position.addScaledVector(puff.velocity, dt);
      puff.sprite.position.y += dt * 0.55;
      puff.velocity.multiplyScalar(1 - dt * 1.6);
      const scale = (1 - t) * 2.6 + 0.7;
      puff.sprite.scale.setScalar(scale);
      puff.material.opacity = clamp(t, 0, 1) * 0.32;
    }

    if (this.lastSkid.some((point) => point !== null)) {
      this.skidGeometry.attributes.position.needsUpdate = true;
    }
  }

  private spawnSmoke(origin: THREE.Vector3, right: THREE.Vector3, offTrack: boolean): void {
    const puff = this.smoke.find((item) => !item.active);
    if (!puff) return;
    puff.active = true;
    puff.life = 0.75 + Math.random() * 0.5;
    puff.maxLife = puff.life;
    puff.sprite.visible = true;
    puff.sprite.position
      .copy(origin)
      .addScaledVector(right, (Math.random() - 0.5) * 0.5);
    puff.sprite.position.y += Math.random() * 0.15;
    puff.sprite.scale.setScalar(0.7);
    puff.material.color.setHex(offTrack ? 0xb9a07a : 0xd9d6cf);
    puff.material.opacity = 0.3;
    puff.velocity.set(
      (Math.random() - 0.5) * 0.8 + (offTrack ? 0 : 0),
      Math.random() * 0.4,
      (Math.random() - 0.5) * 0.8,
    );
  }

  private writeSkidQuad(
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    d: THREE.Vector3,
  ): void {
    const base = this.skidCursor * 12;
    const positions = this.skidPositions;
    positions[base] = a.x;
    positions[base + 1] = a.y;
    positions[base + 2] = a.z;
    positions[base + 3] = b.x;
    positions[base + 4] = b.y;
    positions[base + 5] = b.z;
    positions[base + 6] = c.x;
    positions[base + 7] = c.y;
    positions[base + 8] = c.z;
    positions[base + 9] = d.x;
    positions[base + 10] = d.y;
    positions[base + 11] = d.z;
    this.skidCursor = (this.skidCursor + 1) % MAX_SKID_QUADS;
    this.skidGeometry.attributes.position.needsUpdate = true;
  }

  clear(): void {
    this.skidPositions.fill(-1000);
    this.skidGeometry.attributes.position.needsUpdate = true;
    this.skidCursor = 0;
    this.lastSkid = [null, null];
    for (const puff of this.smoke) {
      puff.active = false;
      puff.sprite.visible = false;
    }
  }

  dispose(): void {
    for (const puff of this.smoke) {
      puff.material.dispose();
      puff.sprite.removeFromParent();
    }
    this.smoke = [];
    this.smokeTexture.dispose();
    this.skidMesh.removeFromParent();
    this.skidGeometry.dispose();
    this.skidMaterial.dispose();
  }
}
