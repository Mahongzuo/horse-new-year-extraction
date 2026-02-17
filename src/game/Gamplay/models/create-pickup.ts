import * as THREE from 'three';

export function createPickupModel(kind: 'weapon' | 'power' | 'tactical' | 'invisibility', levelId = 1): THREE.Group {
  const group = new THREE.Group();
  if (kind === 'weapon') {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8),
      new THREE.MeshStandardMaterial({ color: '#e8c376', roughness: 0.35, metalness: 0.45 })
    );
    shaft.rotation.z = Math.PI / 2;

    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.1, 0.2),
      new THREE.MeshStandardMaterial({ color: '#f8d994', emissive: '#b98543', emissiveIntensity: 0.8 })
    );
    blade.position.x = 0.45;
    group.add(shaft, blade);
  } else if (kind === 'tactical') {
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.35, 0),
      new THREE.MeshStandardMaterial({ color: '#c9b7ff', emissive: '#9f84ff', emissiveIntensity: 1.2 })
    );
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.06, 8, 24),
      new THREE.MeshStandardMaterial({ color: '#ffe7a8', emissive: '#f6c45b', emissiveIntensity: 0.95 })
    );
    orbit.rotation.x = Math.PI / 2;
    group.add(core, orbit);
  } else if (kind === 'power') {
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.36, 1),
      new THREE.MeshStandardMaterial({ color: '#00a86b', emissive: '#00cc88', emissiveIntensity: 1.5, roughness: 0.1, metalness: 0.9 })
    );
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.54, 0.04, 8, 26),
      new THREE.MeshStandardMaterial({ color: '#ffd700', emissive: '#fcc201', emissiveIntensity: 1.2 })
    );
    halo.rotation.x = Math.PI / 2;
    group.add(core, halo);
  } else {
    const cloak = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 10, 10),
      new THREE.MeshStandardMaterial({ color: '#b8f8ff', emissive: '#8defff', emissiveIntensity: 1.2, transparent: true, opacity: 0.72 })
    );
    const aura = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.05, 8, 28),
      new THREE.MeshStandardMaterial({ color: '#c6fbff', emissive: '#b3ffff', emissiveIntensity: 1.25, transparent: true, opacity: 0.82 })
    );
    aura.rotation.x = Math.PI / 2;
    group.add(cloak, aura);
  }

  if (levelId === 2) {
    const frost = new THREE.Mesh(
      new THREE.TorusGeometry(0.74, 0.03, 8, 28),
      new THREE.MeshStandardMaterial({ color: '#9ce7ff', emissive: '#79d6ff', emissiveIntensity: 0.65 })
    );
    frost.rotation.x = Math.PI / 2;
    group.add(frost);
  } else if (levelId === 3) {
    const rune = new THREE.Mesh(
      new THREE.CircleGeometry(0.28, 6),
      new THREE.MeshStandardMaterial({ color: '#ffd7ea', emissive: '#ffb6d8', emissiveIntensity: 0.55 })
    );
    rune.position.y = -0.3;
    group.add(rune);
  } else if (levelId === 4) {
    const chip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12),
      new THREE.MeshStandardMaterial({ color: '#ffd69c', emissive: '#ffbe69', emissiveIntensity: 0.5, metalness: 0.8, roughness: 0.2 })
    );
    chip.position.y = -0.3;
    group.add(chip);
  } else if (levelId === 5) {
    const ember = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#ffcb93', emissive: '#ff7d4a', emissiveIntensity: 1.1 })
    );
    ember.position.y = 0.45;
    group.add(ember);
  }

  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
    }
  });

  return group;
}
