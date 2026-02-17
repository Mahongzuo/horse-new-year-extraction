import * as THREE from 'three';
import { clamp } from './math-utils';

/**
 * 根据距离计算迷雾中的可见度 alpha (0-1)
 */
export function visibilityAlphaByDistance(
  distance: number,
  fogVisibleRadius: number,
  fogFadeRadius: number
): number {
  if (distance <= fogVisibleRadius) {
    return 1;
  }
  if (distance >= fogVisibleRadius + fogFadeRadius) {
    return 0;
  }
  const t = (distance - fogVisibleRadius) / fogFadeRadius;
  return clamp(1 - t, 0, 1);
}

/**
 * 将对象的可见度应用到材质（保留原始 opacity）
 */
export function applyFogVisibility(object: THREE.Object3D, alpha: number): void {
  const clampedAlpha = clamp(alpha, 0, 1);
  object.visible = clampedAlpha > 0.02;

  object.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) {
      return;
    }

    if (!mesh.userData.fogMaterialIsolated) {
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map((m) => m.clone()) : mesh.material.clone();
      mesh.userData.fogMaterialIsolated = true;
    }

    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      const mat = material as THREE.Material & {
        opacity?: number;
        transparent?: boolean;
        depthWrite?: boolean;
        userData: Record<string, unknown>;
      };
      if (!('opacity' in mat) || !('transparent' in mat)) {
        continue;
      }
      const cached = mat.userData.__baseOpacity;
      const baseOpacity = typeof cached === 'number' ? cached : mat.opacity ?? 1;
      if (typeof cached !== 'number') {
        mat.userData.__baseOpacity = baseOpacity;
      }
      mat.transparent = true;
      mat.opacity = baseOpacity * clampedAlpha;
      if ('depthWrite' in mat) {
        mat.depthWrite = clampedAlpha > 0.1;
      }
    }
  });
}

export interface IFogVisibilityContext {
  playerPosition: THREE.Vector3;
  enemies: Array<{ mesh: THREE.Group }>;
  remotePlayers: Map<string, { mesh: THREE.Group }>;
  enemyProjectiles: Array<{ mesh: THREE.Object3D }>;
  lootCrates: Array<{ mesh: THREE.Group; collected: boolean }>;
  pickups: Array<{ mesh: THREE.Group; collected: boolean }>;
  runes: Array<{ mesh: THREE.Mesh; activated: boolean }>;
  fogVisibleRadius: number;
  fogFadeRadius: number;
}

export function updateCircularFogVisibility(ctx: IFogVisibilityContext): void {
  const center = ctx.playerPosition;

  for (const enemy of ctx.enemies) {
    const alpha = visibilityAlphaByDistance(enemy.mesh.position.distanceTo(center), ctx.fogVisibleRadius, ctx.fogFadeRadius);
    applyFogVisibility(enemy.mesh, alpha);
  }

  for (const remote of ctx.remotePlayers.values()) {
    const alpha = visibilityAlphaByDistance(remote.mesh.position.distanceTo(center), ctx.fogVisibleRadius, ctx.fogFadeRadius);
    applyFogVisibility(remote.mesh, alpha);
  }

  for (const projectile of ctx.enemyProjectiles) {
    const alpha = visibilityAlphaByDistance(projectile.mesh.position.distanceTo(center), ctx.fogVisibleRadius, ctx.fogFadeRadius);
    applyFogVisibility(projectile.mesh, alpha);
  }

  for (const loot of ctx.lootCrates) {
    if (!loot.collected) {
      const alpha = visibilityAlphaByDistance(loot.mesh.position.distanceTo(center), ctx.fogVisibleRadius, ctx.fogFadeRadius);
      applyFogVisibility(loot.mesh, alpha);
    }
  }

  for (const pickup of ctx.pickups) {
    if (!pickup.collected) {
      const alpha = visibilityAlphaByDistance(pickup.mesh.position.distanceTo(center), ctx.fogVisibleRadius, ctx.fogFadeRadius);
      applyFogVisibility(pickup.mesh, alpha);
    }
  }

  for (const rune of ctx.runes) {
    if (!rune.activated) {
      const alpha = visibilityAlphaByDistance(rune.mesh.position.distanceTo(center), ctx.fogVisibleRadius, ctx.fogFadeRadius);
      applyFogVisibility(rune.mesh, alpha);
    }
  }
}

export interface IExplorationFogContext {
  levelRegions: Array<{ id: number; fogMesh?: THREE.Mesh | null; fogOpacity: number; discovered: boolean }>;
  playerPosition: THREE.Vector3;
  getRegionByPosition: (pos: THREE.Vector3) => { id: number } | null;
}

export function updateExplorationFog(ctx: IExplorationFogContext, dt: number): void {
  const current = ctx.getRegionByPosition(ctx.playerPosition);
  const lerpAlpha = clamp(dt * 3.1, 0, 1);

  for (const region of ctx.levelRegions) {
    if (!region.fogMesh) {
      continue;
    }

    let target = region.discovered ? 0.09 : 0.84;
    if (current && current.id === region.id) {
      target = Math.min(target, 0.34);
    }

    region.fogOpacity = THREE.MathUtils.lerp(region.fogOpacity, target, lerpAlpha);
    const mat = region.fogMesh.material as THREE.MeshStandardMaterial;
    mat.opacity = region.fogOpacity;
    region.fogMesh.visible = region.fogOpacity > 0.02;
  }
}
