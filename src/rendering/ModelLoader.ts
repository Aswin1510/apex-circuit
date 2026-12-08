import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * Optional glTF/GLB asset pipeline.
 *
 * The shipped roster is generated procedurally so the game has no binary
 * asset dependencies, but the vehicle renderer can consume a GLB body without
 * touching the physics or wheel code. Drop a model in `public/models/`, give
 * the car a `modelUrl` in `CarConfig.ts`, and it is fitted to the physics
 * chassis automatically.
 */
const loader = new GLTFLoader();

export interface FitOptions {
  /** Chassis dimensions the model should occupy (metres). */
  width: number;
  height: number;
  length: number;
  /** Vertical offset applied after fitting (metres). */
  yOffset?: number;
}

export async function loadGLB(url: string): Promise<THREE.Group> {
  const gltf = await loader.loadAsync(url);
  const model = gltf.scene;
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.castShadow = true;
    object.receiveShadow = true;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      material.envMapIntensity = 1.1;
    }
  });
  return model;
}

/**
 * Uniformly scales and centres a loaded model so it fits the physics chassis,
 * keeping the wheels supplied by the procedural factory. Exported separately
 * so tools/tests can reuse the same convention.
 */
export function fitModelToChassis(model: THREE.Object3D, options: FitOptions): void {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const target = Math.max(options.width, options.height, options.length);
  const source = Math.max(size.x, size.y, size.z, 0.0001);
  const scale = target / source;
  model.scale.setScalar(scale);

  // Recompute after scaling so the model can be centred precisely.
  const scaledBox = new THREE.Box3().setFromObject(model);
  const center = scaledBox.getCenter(new THREE.Vector3());
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= scaledBox.min.y;
  model.position.y += options.yOffset ?? 0;
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      material.dispose();
    }
  });
  root.removeFromParent();
}
