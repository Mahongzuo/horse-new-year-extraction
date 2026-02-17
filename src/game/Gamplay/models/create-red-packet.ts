import * as THREE from 'three';

export function createRedPacketModel(amount: number): THREE.Group {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.38, 0.14),
    new THREE.MeshStandardMaterial({ color: '#d8141f', emissive: '#ff4f45', emissiveIntensity: 0.62, metalness: 0.35, roughness: 0.3 })
  );
  const seal = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 18),
    new THREE.MeshStandardMaterial({ color: '#ffd87a', emissive: '#ffcb54', emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.2 })
  );
  seal.position.set(0, 0, 0.075);

  const valueTag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.26, 0.11),
    new THREE.MeshStandardMaterial({ color: '#fff2d0', emissive: '#ffe29a', emissiveIntensity: 0.44, transparent: true, opacity: 0.92 })
  );
  valueTag.position.set(0, 0.11, 0.076);
  valueTag.scale.setScalar(amount >= 88888 ? 1.08 : amount >= 8888 ? 0.95 : 0.85);

  group.add(body, seal, valueTag);
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
    }
  });
  return group;
}
