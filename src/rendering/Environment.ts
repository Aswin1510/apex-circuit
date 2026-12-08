import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/**
 * One PMREM environment map shared by the showroom and every race. It is
 * generated from three.js' procedural RoomEnvironment, so there are no
 * external HDR assets to download and car paint always has something to
 * reflect.
 */
export class EnvironmentMap {
  private target: THREE.WebGLRenderTarget | null = null;
  readonly texture: THREE.Texture | null;

  constructor(renderer: THREE.WebGLRenderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    try {
      this.target = pmrem.fromScene(room, 0.04);
      this.texture = this.target.texture;
    } catch {
      this.texture = null;
    } finally {
      room.dispose();
      pmrem.dispose();
    }
  }

  apply(scene: THREE.Scene, intensity: number): void {
    if (!this.texture) return;
    scene.environment = this.texture;
    scene.environmentIntensity = intensity;
  }

  dispose(): void {
    this.target?.dispose();
    this.target = null;
  }
}
