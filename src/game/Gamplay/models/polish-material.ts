import * as THREE from 'three';
import { clamp } from '../math-utils';

export function polishMaterialForLighting(material: THREE.Material): void {
  if (!(material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshPhysicalMaterial)) {
    return;
  }

  material.roughness = clamp(material.roughness * 0.86, 0.12, 0.82);
  material.metalness = clamp(material.metalness + 0.12, 0, 0.95);
  material.envMapIntensity = Math.max(material.envMapIntensity ?? 1, 1.1);
  if (material.emissiveIntensity < 0.12) {
    material.emissive.copy(material.color).multiplyScalar(0.05);
    material.emissiveIntensity = 0.12;
  }
  material.needsUpdate = true;
}
