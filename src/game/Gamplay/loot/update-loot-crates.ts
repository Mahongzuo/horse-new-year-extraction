import * as THREE from 'three';
import type { LootState, RuneState } from '../types';

export interface IUpdateLootCratesContext {
  lootCrates: LootState[];
  runes: RuneState[];
  playerPosition: THREE.Vector3;
  fogVisibleRadius: number;
  currentLevel: { specialRule?: string; targetLoot?: number } | null;
  getLootCollected: () => number;
  getRunesActivated: () => number;
  onLootCollect: (loot: LootState) => void;
  onRuneActivate: () => void;
  unlockExtraction: () => void;
}

export function updateLootCrates(ctx: IUpdateLootCratesContext, dt: number): void {
  const pPos = ctx.playerPosition;

  for (const loot of ctx.lootCrates) {
    if (loot.collected) continue;

    const dist = loot.mesh.position.distanceTo(pPos);
    loot.mesh.visible = dist < ctx.fogVisibleRadius;
    if (!loot.mesh.visible) continue;

    loot.mesh.rotation.y += dt * 1.5;

    if (dist < 1.8) {
      loot.collected = true;
      loot.mesh.visible = false;
      ctx.onLootCollect(loot);
    }
  }

  if (ctx.currentLevel?.specialRule === 'rune') {
    for (const rune of ctx.runes) {
      if (!rune.activated) {
        const dist = rune.mesh.position.distanceTo(pPos);
        rune.mesh.visible = dist < ctx.fogVisibleRadius;

        if (rune.mesh.visible && dist < 2.4) {
          rune.activated = true;
          ctx.onRuneActivate();
          const mat = rune.mesh.material as THREE.MeshStandardMaterial;
          mat.color.set('#84ffc5');
          mat.emissive.set('#48c48c');

          if (ctx.getRunesActivated() >= 3 && ctx.getLootCollected() >= (ctx.currentLevel?.targetLoot ?? 0)) {
            ctx.unlockExtraction();
          }
        }
      }
    }
  }
}
