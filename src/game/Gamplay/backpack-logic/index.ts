/**
 * 背包逻辑模块 - 开关、刷新、同步、创建道具、使用道具
 */
import * as THREE from 'three';
import { clamp } from '../math-utils';
import { createSessionId } from '../math-utils';
import { getBackpackRarityLabel, getBackpackEffectSummary } from '../backpack-utils';
import { createVfxBurst } from '../vfx';
import type { BackpackItemState, BackpackRarity, PowerEffect, VfxState } from '../types';

export interface IBackpackContext {
  backpack: BackpackItemState[];
  selectedBackpackItemId: string | null;
  setSelectedBackpackItemId: (id: string | null) => void;
  getBackpackOpen: () => boolean;
  setBackpackOpen: (open: boolean) => void;
  state: string;
  player: {
    hp: number;
    maxHp: number;
    shield: number;
    qi: number;
    speedBonus: number;
    mesh: { position: THREE.Vector3 };
  };
  scene: THREE.Scene;
  vfx: VfxState[];
  damageBonus: number;
  powerStacks: number;
  setDamageBonus: (fn: (v: number) => number) => void;
  setPowerStacks: (fn: (v: number) => number) => void;
  ui: {
    backpackOverlay: HTMLElement;
    backpackList: HTMLElement;
    backpackDetailTitle: HTMLElement;
    backpackDetailBody: HTMLElement;
    backpackUse: HTMLButtonElement;
    backpackStatus: HTMLElement;
  };
  sanctuary: {
    group: THREE.Group | null;
    life: number;
    spawnTimer: number;
  };
  isInsideSanctuary: () => boolean;
  showBanner: (msg: string, duration?: number) => void;
  emitMeme: (key?: string) => void;
  clearKeysAndPointer: () => void;
}

export function toggleBackpack(ctx: IBackpackContext, open: boolean): boolean {
  if (open && ctx.state !== 'running') {
    return false;
  }
  if (ctx.getBackpackOpen() === open) {
    return false;
  }

  ctx.setBackpackOpen(open);
  ctx.ui.backpackOverlay.style.display = open ? 'grid' : 'none';
  if (open) {
    ctx.clearKeysAndPointer();
    if (!ctx.selectedBackpackItemId || !ctx.backpack.some((item) => item.id === ctx.selectedBackpackItemId)) {
      ctx.setSelectedBackpackItemId(ctx.backpack[0]?.id ?? null);
    }
    refreshBackpackOverlay(ctx);
    ctx.showBanner('背包已打开，点击道具查看详情。', 1100);
  }
  return true;
}

export function createBackpackItemFromEffect(
  effect: PowerEffect,
  sourceLabel: string
): BackpackItemState {
  const rarityRoll = Math.random();
  const rarity: BackpackRarity = rarityRoll < 0.22 ? 'epic' : rarityRoll < 0.56 ? 'rare' : 'common';
  const rarityScalar = rarity === 'epic' ? 1.35 : rarity === 'rare' ? 1.16 : 1;

  const defs: Record<
    PowerEffect,
    { baseName: string; description: string; basePotency: number; jitter: number }
  > = {
    heal: { baseName: '回春丹', description: '快速恢复生命值。', basePotency: 24, jitter: 14 },
    shield: { baseName: '护体符', description: '临时提升护盾值。', basePotency: 36, jitter: 16 },
    qi: { baseName: '元气丸', description: '快速恢复年气。', basePotency: 28, jitter: 12 },
    damage: { baseName: '锋芒战帖', description: '强化输出能力。', basePotency: 4, jitter: 2 },
    speed: { baseName: '踏云符', description: '提升移动速度。', basePotency: 0.42, jitter: 0.22 }
  };

  const def = defs[effect];
  const potency = (def.basePotency + Math.random() * def.jitter) * rarityScalar;

  return {
    id: createSessionId('bag-item'),
    name: `${def.baseName}·${sourceLabel}`,
    description: def.description,
    effect,
    potency,
    rarity
  };
}

export function getSelectedBackpackItem(
  ctx: IBackpackContext
): BackpackItemState | null {
  if (!ctx.selectedBackpackItemId) {
    return null;
  }
  return ctx.backpack.find((item) => item.id === ctx.selectedBackpackItemId) ?? null;
}

export function syncBackpackStatus(ctx: IBackpackContext): void {
  const selected = getSelectedBackpackItem(ctx);
  const inSanctuary = ctx.isInsideSanctuary();
  if (ctx.sanctuary.group && ctx.sanctuary.life > 0) {
    ctx.ui.backpackStatus.textContent = inSanctuary
      ? `庇护区内（剩余 ${Math.ceil(ctx.sanctuary.life)}s）可安全使用`
      : `庇护区已出现（剩余 ${Math.ceil(ctx.sanctuary.life)}s），进入圈内可安全使用`;
  } else {
    ctx.ui.backpackStatus.textContent = `下一个庇护区预计 ${Math.max(0, Math.ceil(ctx.sanctuary.spawnTimer))}s 后出现`;
  }

  ctx.ui.backpackUse.disabled = !selected || !inSanctuary;
}

export function refreshBackpackOverlay(ctx: IBackpackContext): void {
  if (!ctx.selectedBackpackItemId || !ctx.backpack.some((item) => item.id === ctx.selectedBackpackItemId)) {
    ctx.setSelectedBackpackItemId(ctx.backpack[0]?.id ?? null);
  }

  ctx.ui.backpackList.innerHTML = ctx.backpack.length > 0
    ? ctx.backpack
        .map((item) => {
          const active = item.id === ctx.selectedBackpackItemId ? ' active' : '';
          const rarityClass = `backpack-rarity-${item.rarity}`;
          return `<button type="button" class="backpack-item-btn ${rarityClass}${active}" data-item-id="${item.id}"><strong>${item.name}</strong><span>${getBackpackEffectSummary(item)}</span></button>`;
        })
        .join('')
    : '<p class="backpack-empty">背包为空，拾取战力道具后会存入背包。</p>';

  const selected = getSelectedBackpackItem(ctx);
  if (!selected) {
    ctx.ui.backpackDetailTitle.textContent = '未选择道具';
    ctx.ui.backpackDetailBody.textContent = '从左侧列表选择一个道具查看详情。';
  } else {
    const detail = `${selected.description}\n\n效果：${getBackpackEffectSummary(selected)}\n品质：${getBackpackRarityLabel(selected.rarity)}`;
    ctx.ui.backpackDetailTitle.textContent = selected.name;
    ctx.ui.backpackDetailBody.textContent = detail;
  }

  syncBackpackStatus(ctx);
}

export function pushBackpackItem(ctx: IBackpackContext, item: BackpackItemState): void {
  if (ctx.backpack.length >= 12) {
    ctx.backpack.shift();
  }
  ctx.backpack.push(item);
  ctx.setSelectedBackpackItemId(item.id);
  refreshBackpackOverlay(ctx);
}

export function useSelectedBackpackItem(ctx: IBackpackContext): void {
  const item = getSelectedBackpackItem(ctx);
  if (!item) {
    return;
  }

  if (!ctx.isInsideSanctuary()) {
    ctx.showBanner('请进入庇护区后再安全使用背包道具。', 1500);
    syncBackpackStatus(ctx);
    return;
  }

  switch (item.effect) {
    case 'heal':
      ctx.player.hp = clamp(ctx.player.hp + item.potency, 0, ctx.player.maxHp);
      break;
    case 'shield':
      ctx.player.shield = Math.min(180, ctx.player.shield + item.potency);
      break;
    case 'qi':
      ctx.player.qi = clamp(ctx.player.qi + item.potency, 0, 100);
      break;
    case 'damage':
      ctx.setDamageBonus((v) => v + Math.max(1, Math.round(item.potency)));
      ctx.setPowerStacks((v) => v + 1);
      break;
    case 'speed':
      ctx.player.speedBonus = clamp(ctx.player.speedBonus + item.potency, 0, 4.4);
      ctx.setPowerStacks((v) => v + 1);
      break;
    default:
      break;
  }

  const index = ctx.backpack.findIndex((candidate) => candidate.id === item.id);
  if (index >= 0) {
    ctx.backpack.splice(index, 1);
  }
  ctx.setSelectedBackpackItemId(
    ctx.backpack[index]?.id ?? ctx.backpack[index - 1]?.id ?? ctx.backpack[0]?.id ?? null
  );
  createVfxBurst(ctx.scene, ctx.vfx, ctx.player.mesh.position, '#9af6c3', 0.55, 14);
  ctx.showBanner(`已使用：${item.name}`);
  ctx.emitMeme('loot');
  refreshBackpackOverlay(ctx);
}
