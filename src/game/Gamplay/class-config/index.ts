/**
 * 职业配置模块 - 归一化、配置获取、主攻标签、职业克制、应用配置
 */
import { clamp } from '../math-utils';
import {
  DEFAULT_PLAYER_CLASS_ID,
  PLAYER_CLASS_CONFIGS,
  CLASS_COMBAT_STYLES,
  CLASS_VISUAL_STYLES
} from '../game-constants';
import type { PlayerClassId, BattleMode, TeamId, PlayerClassConfig, ClassVisualStyle, ClassCombatStyle } from '../types';

export function normalizeClassId(value: string | null | undefined): PlayerClassId {
  if (!value) {
    return DEFAULT_PLAYER_CLASS_ID;
  }
  if (Object.prototype.hasOwnProperty.call(PLAYER_CLASS_CONFIGS, value)) {
    return value as PlayerClassId;
  }
  return DEFAULT_PLAYER_CLASS_ID;
}

export function normalizeBattleMode(value: string | null | undefined): BattleMode {
  return value === 'duo' ? 'duo' : 'brawl';
}

export function normalizeTeamId(value: string | null | undefined): TeamId {
  if (value === 'red' || value === 'blue' || value === 'free') {
    return value;
  }
  return 'free';
}

export function getClassConfig(classId: PlayerClassId): PlayerClassConfig {
  return PLAYER_CLASS_CONFIGS[classId] ?? PLAYER_CLASS_CONFIGS[DEFAULT_PLAYER_CLASS_ID];
}

export function getClassVisualStyle(classId: PlayerClassId): ClassVisualStyle {
  return CLASS_VISUAL_STYLES[classId] ?? CLASS_VISUAL_STYLES[DEFAULT_PLAYER_CLASS_ID];
}

export function getClassCombatStyle(classId: PlayerClassId): ClassCombatStyle {
  return CLASS_COMBAT_STYLES[classId] ?? CLASS_COMBAT_STYLES[DEFAULT_PLAYER_CLASS_ID];
}

export function getPrimaryAttackLabel(classId: PlayerClassId): string {
  const pattern = getClassCombatStyle(classId).attackPattern;
  switch (pattern) {
    case 'meleeWave':
      return '近战剑气';
    case 'groundSpell':
      return '落地术法';
    case 'dashStrike':
      return '突进斩击';
    default:
      return '远程射击';
  }
}

export function getClassCounterMultiplier(attackerClassId: PlayerClassId, defenderClassId: PlayerClassId): number {
  const attacker = getClassConfig(attackerClassId);
  const defender = getClassConfig(defenderClassId);

  if (attacker.counterTargets.includes(defenderClassId)) {
    return 1.18;
  }
  if (defender.counterTargets.includes(attackerClassId)) {
    return 0.84;
  }
  return 1;
}

export function computePvpDamage(
  baseDamage: number,
  attackerClassId: PlayerClassId,
  defenderClassId: PlayerClassId
): number {
  const attacker = getClassConfig(attackerClassId);
  const defender = getClassConfig(defenderClassId);
  const counter = getClassCounterMultiplier(attackerClassId, defenderClassId);
  return Math.max(1, baseDamage * attacker.pvpDamageMultiplier * defender.pvpTakenMultiplier * counter);
}

export interface IApplyClassLoadoutContext {
  player: { maxHp: number; hp: number; speedBase: number; shield: number };
  weaponDamage: number;
  shootInterval: number;
  setWeaponDamage: (v: number) => void;
  setShootInterval: (v: number) => void;
}

export function applyClassLoadout(
  ctx: IApplyClassLoadoutContext,
  classId: PlayerClassId,
  resetHealth: boolean,
  resetWeaponStats = true
): void {
  const klass = getClassConfig(classId);
  ctx.player.maxHp = Math.round(100 * klass.hpMultiplier);
  ctx.player.hp = resetHealth ? ctx.player.maxHp : clamp(ctx.player.hp, 0, ctx.player.maxHp);
  ctx.player.speedBase = clamp(10 + klass.speedBonus, 7.2, 13.4);
  ctx.player.shield = resetHealth ? klass.startShield : Math.max(ctx.player.shield, klass.startShield * 0.6);
  if (resetWeaponStats) {
    ctx.setWeaponDamage(Math.max(12, Math.round(26 * klass.weaponDamageMultiplier)));
    ctx.setShootInterval(clamp(0.16 * klass.fireRateMultiplier, 0.07, 0.3));
  }
}
