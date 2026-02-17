import * as THREE from 'three';
import { clamp } from '../math-utils';
import type { LanternField, PlayerState } from '../types';

export interface ILanternContext {
  scene: THREE.Scene;
  lantern: LanternField;
  player: PlayerState;
}

export function createLanternField(ctx: ILanternContext, radius: number, duration: number, skillColor = '#ffca7f'): void {
  if (ctx.lantern.mesh) {
    ctx.scene.remove(ctx.lantern.mesh);
  }

  const safeRadius = clamp(radius, 2.4, 12);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(safeRadius, safeRadius, 0.12, 42),
    new THREE.MeshStandardMaterial({
      color: skillColor,
      emissive: skillColor,
      emissiveIntensity: 1.3,
      transparent: true,
      opacity: 0.52
    })
  );
  mesh.position.copy(ctx.player.mesh.position).setY(0.08);
  ctx.scene.add(mesh);

  ctx.lantern.mesh = mesh;
  ctx.lantern.position.copy(mesh.position);
  ctx.lantern.radius = safeRadius;
  ctx.lantern.life = clamp(duration, 1, 20);
}

export function updateLantern(ctx: ILanternContext, dt: number): void {
  if (!ctx.lantern.mesh) {
    return;
  }

  ctx.lantern.life -= dt;
  ctx.lantern.mesh.rotation.y += dt * 0.8;
  const material = ctx.lantern.mesh.material as THREE.MeshStandardMaterial;
  material.opacity = clamp(ctx.lantern.life / 4, 0, 0.55);

  if (ctx.lantern.life <= 0) {
    ctx.scene.remove(ctx.lantern.mesh);
    ctx.lantern.mesh = null;
  } else {
    ctx.lantern.mesh.position.copy(ctx.player.mesh.position).setY(0.08);
    ctx.lantern.position.copy(ctx.lantern.mesh.position);
  }
}
