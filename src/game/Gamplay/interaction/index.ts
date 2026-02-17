/**
 * 交互/拾取模块 - 拾取检测、应用拾取、目标检查、撤离解锁
 */
import * as THREE from 'three';
import { clamp } from '../math-utils';
import { createVfxBurst, createVfxRing } from '../vfx';
import { createBackpackItemFromEffect, pushBackpackItem, type IBackpackContext } from '../backpack-logic';
import { gainCultivation } from '../cultivation';
import { setActiveExtraction } from '../level';
import { spawnRedPacketAmountFx } from '../red-packet';
import { TACTICAL_SKILLS } from '../constants';
import type { TacticalSkillId } from '../constants';
import type { PickupState, RedPacketState, LootState, RuneState, VfxState } from '../types';
import type { LevelConfig } from '../../data';

export interface IInteractionContext {
  player: { mesh: { position: THREE.Vector3 } };
  scene: THREE.Scene;
  vfx: VfxState[];
  redPackets: RedPacketState[];
  pickups: PickupState[];
  lootCrates: LootState[];
  runes: RuneState[];
  currentLevel: LevelConfig | null;
  extractionZones: unknown[];
  lootCollected: number;
  runesActivated: number;
  bossSpawned: boolean;
  bossDefeated: boolean;
  extractionUnlocked: boolean;
  activeExtraction: number;
  windowTimer: number;
  score: number;
  greed: number;
  alert: number;
  campaignLoot: number;
  lastLootQualityName: string;
  weaponTier: number;
  weaponDamage: number;
  shootInterval: number;
  setLootCollected: (fn: (v: number) => number) => void;
  setCampaignLoot: (fn: (v: number) => number) => void;
  setGreed: (fn: (v: number) => number) => void;
  setAlert: (fn: (v: number) => number) => void;
  setScore: (fn: (v: number) => number) => void;
  setLastLootQualityName: (v: string) => void;
  setWeaponTier: (fn: (v: number) => number) => void;
  setWeaponDamage: (fn: (v: number) => number) => void;
  setShootInterval: (fn: (v: number) => number) => void;
  setRunesActivated: (fn: (v: number) => number) => void;
  setExtractionUnlocked: (v: boolean) => void;
  setActiveExtractionIndex: (v: number) => void;
  setWindowsUsed: (v: number) => void;
  setWindowTimer: (v: number) => void;
  getBackpackContext: () => IBackpackContext;
  getCultivationContext: () => Parameters<typeof gainCultivation>[0];
  worldInt: (max: number) => number;
  assignTacticalSkill: (skill: TacticalSkillId) => number;
  syncTacticalHud: () => void;
  activateStealth: (duration: number) => void;
  spawnBoss: () => void;
  unlockExtraction: () => void;
  showBanner: (msg: string, duration?: number) => void;
  emitMeme: (key?: string) => void;
  broadcastLocalRoomState: (force?: boolean) => void;
  redPacketFxLayer: HTMLElement;
  setRedPacketAmount: (fn: (v: number) => number) => void;
}

export function collectRedPacket(ctx: IInteractionContext, packet: RedPacketState): void {
  if (packet.collected) {
    return;
  }

  packet.collected = true;
  const at = packet.mesh.position.clone();
  ctx.scene.remove(packet.mesh);
  ctx.setRedPacketAmount((v) => v + packet.amount);
  createVfxBurst(ctx.scene, ctx.vfx, at, '#ffd36b', 0.62, 16);
  createVfxRing(ctx.scene, ctx.vfx, at, '#ffc455', 1.18);
  spawnRedPacketAmountFx(packet.amount, ctx.redPacketFxLayer);
  ctx.showBanner(`捡到红包 ${packet.amount}！`, 1200);
  ctx.broadcastLocalRoomState(true);
}

export function applyPickup(
  ctx: IInteractionContext,
  pickup: PickupState
): void {
  ctx.setScore((v) => v + pickup.value);
  const pickupColor = pickup.kind === 'weapon' ? '#ffd89b' : pickup.kind === 'tactical' ? '#f2d5ff' : '#8df4c4';
  createVfxBurst(ctx.scene, ctx.vfx, pickup.mesh.position, pickupColor, 0.46);

  if (pickup.kind === 'invisibility') {
    ctx.activateStealth(5);
    ctx.showBanner('获得隐身道具：5 秒内只要不攻击，敌方玩家与怪物看不到你。', 2200);
    ctx.emitMeme('loot');
    return;
  }

  if (pickup.kind === 'weapon') {
    ctx.setWeaponTier((v) => Math.min(9, v + 1));
    ctx.setWeaponDamage((v) => v + 4 + ctx.worldInt(4));
    ctx.setShootInterval((v) => Math.max(0.07, v * 0.95));
    ctx.showBanner(`拾取武器：${pickup.label}`);
    ctx.emitMeme('loot');
    return;
  }

  if (pickup.kind === 'tactical' && pickup.tacticalSkill) {
    const slotIndex = ctx.assignTacticalSkill(pickup.tacticalSkill);
    ctx.showBanner(`战术装载：${TACTICAL_SKILLS[pickup.tacticalSkill].name} -> 键位 ${slotIndex + 4}`);
    ctx.syncTacticalHud();
    ctx.emitMeme('loot');
    return;
  }

  if (pickup.effect) {
    const item = createBackpackItemFromEffect(pickup.effect, pickup.label);
    pushBackpackItem(ctx.getBackpackContext(), item);
    ctx.showBanner(`道具入包：${item.name}（按 B 打开背包）`);
    ctx.emitMeme('loot');
    return;
  }

  ctx.showBanner(`战力道具：${pickup.label}`);
  ctx.emitMeme();
}

export function checkObjectiveAfterInteract(ctx: IInteractionContext, overrides?: { lootCollected?: number }): void {
  const level = ctx.currentLevel;
  const lootCollected = overrides?.lootCollected ?? ctx.lootCollected;
  if (!level || lootCollected < level.targetLoot) {
    return;
  }

  if (level.specialRule === 'boss') {
    if (!ctx.bossSpawned) {
      ctx.spawnBoss();
    } else if (ctx.bossDefeated) {
      ctx.unlockExtraction();
    }
    return;
  }

  if (level.specialRule === 'rune') {
    if (ctx.runesActivated >= 3) {
      ctx.unlockExtraction();
    }
    return;
  }

  ctx.unlockExtraction();
}

export function handleInteract(ctx: IInteractionContext): void {
  const playerPos = ctx.player.mesh.position;

  for (const packet of ctx.redPackets) {
    if (!packet.collected && packet.mesh.position.distanceTo(playerPos) < 2.1) {
      collectRedPacket(ctx, packet);
      return;
    }
  }

  for (const pickup of ctx.pickups) {
    if (!pickup.collected && pickup.mesh.position.distanceTo(playerPos) < 2.3) {
      pickup.collected = true;
      pickup.mesh.visible = false;
      applyPickup(ctx, pickup);
      return;
    }
  }

  for (const loot of ctx.lootCrates) {
    if (!loot.collected && loot.mesh.position.distanceTo(playerPos) < 2.2) {
      loot.collected = true;
      loot.mesh.visible = false;
      ctx.setLootCollected((v) => v + 1);
      ctx.setCampaignLoot((v) => v + 1);
      ctx.setGreed((v) => clamp(v + 4 + loot.qualityTier * 0.9, 0, 100));
      ctx.setAlert((v) => clamp(v + 1.8 + loot.qualityTier * 0.45, 0, 100));
      ctx.setScore((v) => v + loot.value);
      gainCultivation(ctx.getCultivationContext(), loot.cultivationBonus);
      ctx.setLastLootQualityName(`T${loot.qualityTier}·${loot.qualityName}`);
      ctx.showBanner(`拾取 ${loot.qualityName}（${loot.regionName}） +${loot.value}分 · 修行+${loot.cultivationBonus}`, 1700);
      ctx.emitMeme('loot');
      checkObjectiveAfterInteract(ctx, { lootCollected: ctx.lootCollected + 1 });
      return;
    }
  }

  if (ctx.currentLevel?.specialRule === 'rune') {
    for (const rune of ctx.runes) {
      if (!rune.activated && rune.mesh.position.distanceTo(playerPos) < 2.4) {
        rune.activated = true;
        const newRunesActivated = ctx.runesActivated + 1;
        ctx.setRunesActivated((v) => v + 1);
        const mat = rune.mesh.material as THREE.MeshStandardMaterial;
        mat.color.set('#84ffc5');
        mat.emissive.set('#48c48c');
        ctx.setScore((v) => v + 80);
        ctx.emitMeme();

        if (newRunesActivated >= 3 && ctx.lootCollected >= (ctx.currentLevel?.targetLoot ?? 0)) {
          ctx.unlockExtraction();
        }
        return;
      }
    }
  }
}

export function isExtractionReady(ctx: Pick<IInteractionContext, 'currentLevel' | 'lootCollected' | 'runesActivated' | 'bossDefeated'>): boolean {
  const level = ctx.currentLevel;
  if (!level) {
    return false;
  }

  if (ctx.lootCollected < level.targetLoot) {
    return false;
  }

  if (level.specialRule === 'rune' && ctx.runesActivated < 3) {
    return false;
  }

  if (level.specialRule === 'boss' && !ctx.bossDefeated) {
    return false;
  }

  return true;
}
