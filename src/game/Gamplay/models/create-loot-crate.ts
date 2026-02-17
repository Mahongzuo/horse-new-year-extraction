import * as THREE from 'three';
import type { LootQuality } from '../constants';

export function createLootCrate(quality: LootQuality, levelId: number): THREE.Group {
  const group = new THREE.Group();
  const levelPalette = [
    { body: '#a13024', trim: '#ffd37a' },
    { body: '#3a6c8f', trim: '#9de6ff' },
    { body: '#6d4d2f', trim: '#ffc9de' },
    { body: '#6b2d22', trim: '#ffdd9a' },
    { body: '#823932', trim: '#ffb274' }
  ][Math.max(0, Math.min(4, levelId - 1))] as { body: string; trim: string };

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.84, 0.84),
    new THREE.MeshStandardMaterial({ color: levelPalette.body, roughness: 0.15, metalness: 0.68, emissive: quality.emissive, emissiveIntensity: 0.16 })
  );
  box.castShadow = true;

  const ribbonV = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.86, 0.86),
    new THREE.MeshStandardMaterial({ color: quality.color, emissive: quality.emissive, emissiveIntensity: 0.45, metalness: 0.9 })
  );
  const ribbonH = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.1, 0.86),
    new THREE.MeshStandardMaterial({ color: quality.color, emissive: quality.emissive, emissiveIntensity: 0.45, metalness: 0.9 })
  );

  const emblem = new THREE.Mesh(
    new THREE.CircleGeometry(0.2, 8),
    new THREE.MeshStandardMaterial({ color: quality.color, emissive: quality.emissive, emissiveIntensity: 0.85 + quality.tier * 0.07 })
  );
  emblem.position.z = 0.43;

  group.add(box, ribbonV, ribbonH, emblem);

  if (levelId === 2) {
    const iceHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.7, 0.05, 8, 24),
      new THREE.MeshStandardMaterial({ color: '#9be2ff', emissive: '#7ed2ff', emissiveIntensity: 0.75, roughness: 0.2, metalness: 0.55 })
    );
    iceHalo.rotation.x = Math.PI / 2;
    iceHalo.position.y = 0.55;
    group.add(iceHalo);
  } else if (levelId === 3) {
    const runePlate = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 6),
      new THREE.MeshStandardMaterial({ color: '#ffd8eb', emissive: '#ffb8da', emissiveIntensity: 0.68, roughness: 0.25, metalness: 0.4 })
    );
    runePlate.position.set(0, 0, 0.43);
    group.add(runePlate);
  } else if (levelId === 4) {
    const diceTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.3, 0.3),
      new THREE.MeshStandardMaterial({ color: '#fff4de', roughness: 0.2, metalness: 0.18 })
    );
    diceTop.position.set(0, 0.6, 0);
    group.add(diceTop);
  } else if (levelId === 5) {
    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 8),
      new THREE.MeshStandardMaterial({ color: levelPalette.trim, emissive: '#ff8e56', emissiveIntensity: 1.2, roughness: 0.12, metalness: 0.12 })
    );
    flame.position.y = 0.62;
    group.add(flame);
  }

  box.material = new THREE.MeshStandardMaterial({
    color: levelPalette.body,
    roughness: 0.15,
    metalness: 0.68,
    emissive: quality.emissive,
    emissiveIntensity: 0.16
  });

  const trimMaterial = new THREE.MeshStandardMaterial({ color: levelPalette.trim, emissive: quality.emissive, emissiveIntensity: 0.42, metalness: 0.9 });
  (ribbonV as THREE.Mesh).material = trimMaterial;
  (ribbonH as THREE.Mesh).material = trimMaterial;

  group.scale.setScalar(0.9 + quality.tier * 0.022);
  return group;
}
