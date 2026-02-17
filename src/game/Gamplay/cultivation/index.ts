import * as THREE from 'three';
import { CULTIVATION_STAGES } from '../constants';
import { createVfxRing } from '../vfx';
import type { ClassCombatStyle, VfxState } from '../types';

export interface ICultivationContext {
  cultivationXp: number;
  cultivationStage: number;
  cultivationStageFloor: number;
  playerPosition: THREE.Vector3;
  scene: THREE.Scene;
  vfx: VfxState[];
  getClassCombatStyle: () => ClassCombatStyle;
  showBanner: (msg: string, duration: number) => void;
  emitMeme: () => void;
}

export function gainCultivation(ctx: ICultivationContext, amount: number): void {
  if (amount <= 0) {
    return;
  }

  ctx.cultivationXp += amount;
  let upgraded = false;
  while (ctx.cultivationStage < CULTIVATION_STAGES.length - 1) {
    const threshold = CULTIVATION_STAGES[ctx.cultivationStage].expToNext;
    if (!Number.isFinite(threshold) || ctx.cultivationXp < threshold) {
      break;
    }
    ctx.cultivationXp -= threshold;
    ctx.cultivationStage += 1;
    ctx.cultivationStageFloor = Math.max(ctx.cultivationStageFloor, ctx.cultivationStage);
    upgraded = true;

    const rank = CULTIVATION_STAGES[ctx.cultivationStage].rank;
    ctx.showBanner(`修行突破：${rank}境！`, 2100);
    createVfxRing(ctx.scene, ctx.vfx, ctx.playerPosition, ctx.getClassCombatStyle().skillColor, 2.4);
  }

  if (ctx.cultivationStage === CULTIVATION_STAGES.length - 1) {
    ctx.cultivationXp = Math.min(ctx.cultivationXp, 9999);
  }

  if (upgraded) {
    ctx.emitMeme();
  }
}
