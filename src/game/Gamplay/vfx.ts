import * as THREE from 'three';
import { clamp } from './math-utils';
import type { VfxState } from './types';

/**
 * 创建爆炸/爆发粒子特效
 */
export function createVfxBurst(
  scene: THREE.Scene,
  vfxList: VfxState[],
  position: THREE.Vector3,
  color: string,
  scale: number,
  count = 8
): void {
  for (let i = 0; i < count; i += 1) {
    const pSize = 0.1 + Math.random() * 0.15;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(pSize, pSize, pSize),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 1.5,
        transparent: true,
        opacity: 0.95
      })
    );
    mesh.position.copy(position).addScaledVector(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5), 0.2);
    scene.add(mesh);

    const velocity = new THREE.Vector3(
      (Math.random() - 0.5) * 8,
      (Math.random() - 0.2) * 8,
      (Math.random() - 0.5) * 8
    ).multiplyScalar(scale);

    vfxList.push({
      mesh,
      life: 0.4 + Math.random() * 0.3,
      maxLife: 0.7,
      scaleSpeed: -0.8,
      fadeOut: true,
      velocity
    });
  }
}

/**
 * 创建环形扩散特效
 */
export function createVfxRing(
  scene: THREE.Scene,
  vfxList: VfxState[],
  position: THREE.Vector3,
  color: string,
  radius: number
): void {
  const mesh = new THREE.Mesh(
    new THREE.TorusGeometry(Math.max(0.5, radius), 0.09, 10, 30),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.1,
      transparent: true,
      opacity: 0.8
    })
  );
  mesh.rotation.x = Math.PI / 2;
  mesh.position.copy(position).setY(0.18);
  scene.add(mesh);
  vfxList.push({
    mesh,
    life: 0.5,
    maxLife: 0.5,
    scaleSpeed: 1.8,
    fadeOut: true
  });
}

/**
 * 更新 VFX 生命周期
 */
export function updateVfx(vfxList: VfxState[], dt: number, scene: THREE.Scene): void {
  for (let i = vfxList.length - 1; i >= 0; i -= 1) {
    const effect = vfxList[i];
    effect.life -= dt;

    if (effect.velocity) {
      effect.mesh.position.addScaledVector(effect.velocity, dt);
      effect.velocity.y -= 15 * dt;
    }

    effect.mesh.scale.addScalar(effect.scaleSpeed * dt);
    if (effect.mesh.scale.x < 0.01) effect.mesh.scale.setScalar(0.01);
    effect.mesh.rotation.y += dt * 5;
    effect.mesh.rotation.x += dt * 3;

    if (effect.fadeOut && (effect.mesh as THREE.Mesh).material) {
      const material = (effect.mesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
      material.opacity = clamp(effect.life / effect.maxLife, 0, 1);
    }

    if (effect.life <= 0) {
      scene.remove(effect.mesh);
      vfxList.splice(i, 1);
    }
  }
}
