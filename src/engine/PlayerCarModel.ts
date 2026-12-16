import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/** Relative URL so it works under the GitHub Pages subpath (`base: './'`). */
export const PLAYER_CAR_MODEL_URL = './models/player-car.glb';

/** Target body length in meters (real compact SUV ≈ 4.6 m). */
const TARGET_LENGTH_M = 4.6;

/**
 * Loads the community-scanned player car (meshopt + WebP compressed glTF) and
 * normalizes it to the procedural car's local frame: front faces -Z, centered
 * on X/Z, wheels resting on y = 0, length ≈ 4.6 m.
 *
 * The source asset's front points to +X, so it is rotated +90° around Y.
 *
 * Its paint/chrome materials are metallic + clearcoat, which render near-black
 * without reflections, so a small PMREM RoomEnvironment is applied to the car's
 * materials only (the rest of the scene keeps its stylized lighting).
 */
export async function loadPlayerCarModel(
  renderer: THREE.WebGLRenderer,
  url = PLAYER_CAR_MODEL_URL
): Promise<THREE.Group> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(url);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envMap = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  pmrem.dispose();

  const model = gltf.scene;
  model.rotation.y = Math.PI / 2; // +X front → -Z front
  model.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const length = Math.max(size.x, size.z);
  const scale = length > 0 ? TARGET_LENGTH_M / length : 1;
  model.scale.setScalar(scale);
  model.updateMatrixWorld(true);

  box.setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  model.position.set(-center.x, -box.min.y, -center.z);

  model.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const std = mat as THREE.MeshStandardMaterial;
        if (std.isMeshStandardMaterial) {
          std.envMap = envMap;
          std.envMapIntensity = 1.1;
          // Make head/tail lights read clearly at night
          if (std.emissive && std.emissive.getHex() !== 0) std.emissiveIntensity = 2.2;
          std.needsUpdate = true;
        }
      }
    }
  });

  const wrapper = new THREE.Group();
  wrapper.name = 'player-car-model';
  wrapper.add(model);
  return wrapper;
}
