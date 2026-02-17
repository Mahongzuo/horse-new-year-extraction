import * as THREE from 'three';
import { createVfxBurst, createVfxRing } from '../vfx';
import type { PlayerState, VfxState } from '../types';
import type { ClassCombatStyle } from '../types';

export interface IShieldVfxContext {
  scene: THREE.Scene;
  vfx: VfxState[];
  player: PlayerState;
  elapsed: number;
  getClassCombatStyle: () => ClassCombatStyle;
}

export function updateShieldVfx(ctx: IShieldVfxContext, dt: number): void {
  const hasShield = ctx.player.shield > 0;
  const mesh = ctx.player.shieldMesh;

  if (!mesh) {
    return;
  }

  if (!hasShield) {
    if (mesh.visible) {
      mesh.visible = false;
      const combat = ctx.getClassCombatStyle();
      createVfxBurst(ctx.scene, ctx.vfx, ctx.player.mesh.position.clone().add(new THREE.Vector3(0, 1, 0)), combat.skillColor, 1.0, 16);
      createVfxRing(ctx.scene, ctx.vfx, ctx.player.mesh.position, combat.skillColor, 2.0);
    }
    return;
  }

  if (!mesh.visible) {
    mesh.visible = true;
    (mesh.material as THREE.MeshStandardMaterial).opacity = 0;
    const combat = ctx.getClassCombatStyle();
    createVfxRing(ctx.scene, ctx.vfx, ctx.player.mesh.position, combat.skillColor, 1.8);
    createVfxBurst(ctx.scene, ctx.vfx, ctx.player.mesh.position.clone().add(new THREE.Vector3(0, 1, 0)), combat.skillColor, 0.7, 10);
  }

  const mat = mesh.material as THREE.MeshStandardMaterial;
  const targetOpacity = 0.15 + Math.sin(ctx.elapsed * 3) * 0.05;
  mat.opacity += (targetOpacity - mat.opacity) * dt * 2;

  mesh.rotation.y += dt;
  mesh.rotation.z += dt * 0.5;
}
