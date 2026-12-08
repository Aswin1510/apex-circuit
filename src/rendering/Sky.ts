import * as THREE from 'three';
import type { TrackTheme } from '../tracks/TrackConfig';

/**
 * Cheap gradient sky dome plus a soft sun disc. One draw call for the dome,
 * one sprite for the sun.
 */
export class Sky {
  readonly group = new THREE.Group();
  private dome: THREE.Mesh;
  private sun: THREE.Sprite;
  private material: THREE.ShaderMaterial;

  constructor(theme: TrackTheme) {
    this.material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        topColor: { value: new THREE.Color(theme.skyTop) },
        bottomColor: { value: new THREE.Color(theme.skyBottom) },
        offset: { value: 120 },
        exponent: { value: 0.9 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;
          float t = pow(max(h, 0.0), exponent);
          gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
        }
      `,
    });

    this.dome = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 20), this.material);
    this.dome.renderOrder = -10;
    this.dome.frustumCulled = false;
    this.group.add(this.dome);

    this.sun = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: Sky.sunTexture(),
        color: theme.sunColor,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.sun.scale.setScalar(280);
    this.sun.position.set(-650, 460, -1200);
    this.sun.renderOrder = -9;
    this.group.add(this.sun);
  }

  private static sunTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const gradient = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
      gradient.addColorStop(0, 'rgba(255,255,245,1)');
      gradient.addColorStop(0.25, 'rgba(255,238,190,0.85)');
      gradient.addColorStop(0.6, 'rgba(255,210,140,0.22)');
      gradient.addColorStop(1, 'rgba(255,190,120,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 128, 128);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  /** Keep the dome centred on the camera so it always fills the horizon. */
  update(cameraPosition: THREE.Vector3): void {
    this.group.position.set(cameraPosition.x, 0, cameraPosition.z);
  }

  dispose(): void {
    this.dome.geometry.dispose();
    this.material.dispose();
    const material = this.sun.material as THREE.SpriteMaterial;
    material.map?.dispose();
    material.dispose();
  }
}
