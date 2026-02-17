/**
 * 创建关卡障碍物 - 不同关卡主题的障碍物样式
 */
import * as THREE from 'three';

export function createLevelObstacle(
  levelId: number,
  radius: number
): { group: THREE.Group; collider: THREE.Object3D; colliderRadius: number } {
  const group = new THREE.Group();

  if (levelId === 2) {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.55, radius * 0.72, 1.9, 8),
      new THREE.MeshStandardMaterial({ color: '#85b9d6', roughness: 0.22, metalness: 0.62, emissive: '#7bcfff', emissiveIntensity: 0.35 })
    );
    const shardA = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 0.42, 1.8, 6),
      new THREE.MeshStandardMaterial({ color: '#b9efff', roughness: 0.1, metalness: 0.7, emissive: '#8fe2ff', emissiveIntensity: 0.45 })
    );
    shardA.position.set(0.15, 1.15, 0.05);
    const shardB = shardA.clone();
    shardB.scale.set(0.75, 0.78, 0.75);
    shardB.rotation.y = Math.PI * 0.4;
    shardB.position.set(-0.2, 1.05, -0.1);
    group.add(base, shardA, shardB);
    return { group, collider: base, colliderRadius: radius + 0.3 };
  }

  if (levelId === 3) {
    const hedge = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 1.4, 2.2, radius * 1.05),
      new THREE.MeshStandardMaterial({ color: '#5f7a42', roughness: 0.66, metalness: 0.08 })
    );
    hedge.position.y = 1.1;
    const blossom = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.52, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#ffd6e8', roughness: 0.32, metalness: 0.16, emissive: '#ffc2de', emissiveIntensity: 0.32 })
    );
    blossom.position.y = 2.35;
    group.add(hedge, blossom);
    return { group, collider: hedge, colliderRadius: radius + 0.4 };
  }

  if (levelId === 4) {
    const dice = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 1.1, radius * 1.1, radius * 1.1),
      new THREE.MeshStandardMaterial({ color: '#fff2d8', roughness: 0.28, metalness: 0.2 })
    );
    dice.position.y = radius * 0.58;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.86, radius * 0.09, 8, 24),
      new THREE.MeshStandardMaterial({ color: '#d9a444', emissive: '#ffcc6e', emissiveIntensity: 0.4, roughness: 0.2, metalness: 0.75 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = radius * 0.2;
    group.add(dice, ring);
    return { group, collider: dice, colliderRadius: radius + 0.28 };
  }

  if (levelId === 5) {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.58, radius * 0.72, 2.55, 10),
      new THREE.MeshStandardMaterial({ color: '#885246', roughness: 0.52, metalness: 0.22 })
    );
    const brazier = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.44, 10, 10),
      new THREE.MeshStandardMaterial({ color: '#ffb07f', roughness: 0.2, metalness: 0.2, emissive: '#ff6f3d', emissiveIntensity: 1.1 })
    );
    brazier.position.y = 1.5;
    group.add(pillar, brazier);
    return { group, collider: pillar, colliderRadius: radius + 0.35 };
  }

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.6, radius * 0.8, 2.5, 8),
    new THREE.MeshStandardMaterial({ color: '#8b0000', roughness: 0.24, metalness: 0.72 })
  );
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#ff9c5f', emissive: '#ff4f1f', emissiveIntensity: 1.2, roughness: 0.22, metalness: 0.2 })
  );
  lantern.position.y = 1.8;
  group.add(pillar, lantern);
  return { group, collider: pillar, colliderRadius: radius + 0.35 };
}

export function createHorseStatue(accentColor: string): THREE.Group {
  const group = new THREE.Group();

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.2, 0.75, 10),
    new THREE.MeshStandardMaterial({ color: '#4d2317', roughness: 0.82, metalness: 0.15 })
  );
  base.position.y = 0.36;
  base.castShadow = true;

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.8, 0.58),
    new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.45, metalness: 0.35 })
  );
  body.position.y = 1.02;
  body.castShadow = true;

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.48, 0.48),
    new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.45, metalness: 0.35 })
  );
  head.position.set(0.66, 1.3, 0);
  head.castShadow = true;

  group.add(base, body, head);
  return group;
}
