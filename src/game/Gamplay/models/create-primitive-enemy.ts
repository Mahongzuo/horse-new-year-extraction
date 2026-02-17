import * as THREE from 'three';
import type { EnemyKind } from '../types';

export function createPrimitiveEnemy(kind: EnemyKind, isBoss: boolean): THREE.Group {
  const group = new THREE.Group();
  const size = isBoss ? 1.18 : 0.64;

  const bodyColor =
    kind === 'lancer' ? '#cc0000' : kind === 'chanter' ? '#00a86b' : kind === 'boss' ? '#8b0000' : '#dc143c';
  const mat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.2, metalness: 0.6 });

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(size * 1.2, size * 1.3, size * 1.1),
    mat
  );
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const head = new THREE.Group();
  head.position.set(0, size * 0.5, size * 0.4);

  const cranium = new THREE.Mesh(new THREE.BoxGeometry(size * 0.8, size * 0.8, size * 0.8), mat);
  const snout = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.6, size * 0.5, size * 1.0),
    new THREE.MeshStandardMaterial({ color: '#4d0000', metalness: 0.5 })
  );
  snout.position.z = size * 0.6;

  if (kind === 'lancer') {
    snout.scale.z = 1.5;
    head.position.z += size * 0.2;
  }

  const earL = new THREE.Mesh(new THREE.ConeGeometry(size * 0.2, size * 0.5, 4), mat);
  earL.position.set(-size * 0.3, size * 0.5, 0);
  const earR = earL.clone();
  earR.position.x = size * 0.3;

  head.add(cranium, snout, earL, earR);
  group.add(head);

  const horn = new THREE.Mesh(
    new THREE.ConeGeometry(size * 0.15, size * 0.8, 8),
    new THREE.MeshStandardMaterial({ color: '#ffd700', emissive: '#fcc201', emissiveIntensity: 1.5 })
  );
  horn.position.set(0, size * 0.5, size * 0.2);
  horn.rotation.x = -Math.PI / 4;
  head.add(horn);

  if (isBoss) {
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(size * 1.4, size * 0.4, size * 1.4),
      new THREE.MeshStandardMaterial({ color: '#ffd700', metalness: 0.9 })
    );
    plate.position.y = -size * 0.2;
    group.add(plate);
  }

  return group;
}
