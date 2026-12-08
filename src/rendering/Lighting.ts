import * as THREE from 'three';
import type { GraphicsPreset, GraphicsSettings } from '../config/GameConfig';
import type { TrackTheme } from '../tracks/TrackConfig';

/**
 * Sun + hemisphere lighting. The shadow camera follows the player so a
 * relatively small map stays razor sharp on high settings.
 */
export class Lighting {
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  private target = new THREE.Object3D();
  private preset: GraphicsPreset = 'medium';

  constructor(scene: THREE.Scene, theme: TrackTheme) {
    this.hemi = new THREE.HemisphereLight(theme.hemiSky, theme.hemiGround, 1.15);
    scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(theme.sunColor, theme.sunIntensity);
    this.sun.position.set(-140, 190, 90);
    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 620;
    scene.add(this.sun);
    scene.add(this.target);
    this.sun.target = this.target;

    this.setPreset('medium');
  }

  setPreset(preset: GraphicsPreset): void {
    this.preset = preset;
    if (preset === 'low') {
      this.sun.castShadow = false;
      return;
    }
    this.sun.castShadow = true;
    const size = preset === 'high' ? 110 : 80;
    const camera = this.sun.shadow.camera;
    camera.left = -size;
    camera.right = size;
    camera.top = size;
    camera.bottom = -size;
    camera.updateProjectionMatrix();
    this.sun.shadow.mapSize.set(
      preset === 'high' ? 2048 : 1024,
      preset === 'high' ? 2048 : 1024,
    );
    if (this.sun.shadow.map) {
      this.sun.shadow.map.dispose();
      this.sun.shadow.map = null;
    }
  }

  applySettings(settings: GraphicsSettings): void {
    this.setPreset(settings.preset);
    this.sun.castShadow = settings.shadows;
  }

  /** Follow the player: keeps shadow texels dense around the action. */
  update(focus: THREE.Vector3, sunOffset = new THREE.Vector3(-140, 190, 90)): void {
    this.target.position.copy(focus);
    this.sun.position.copy(focus).add(sunOffset);
    this.target.updateMatrixWorld();
  }

  get shadowEnabled(): boolean {
    return this.preset !== 'low' && this.sun.castShadow;
  }

  dispose(): void {
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
    this.target.removeFromParent();
    this.sun.removeFromParent();
    this.hemi.removeFromParent();
  }
}
