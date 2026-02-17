/**
 * 敌人生成/移除模块 - pickEnemyType, getBossEnemyType, spawnEnemy, spawnBoss, removeEnemy
 */
import * as THREE from 'three';
import { clamp } from '../math-utils';
import { createHealthBar as createHealthBarUtil, destroyHealthBar as destroyHealthBarUtil } from '../health-bar';
import { createVfxBurst } from '../vfx';
import { createPickupModel as createPickupModelUtil } from '../models';
import { gainCultivation as gainCultivationUtil } from '../cultivation';
import { ENEMY_NAME_POOL } from '../constants';
import { TACTICAL_SKILLS } from '../constants';
import type { EnemyTypeConfig } from '../../runtime-config';
import type { EnemyState, RegionState, PickupState, VfxState } from '../types';
import type { EnemyKind, PowerEffect } from '../types';
import type { TacticalSkillId } from '../constants';

export interface IEnemySpawnContext {
  currentLevel: {
    id: number;
    mapSize: number;
    enemyHpScale: number;
    enemyDamageScale: number;
    targetLoot?: number;
  } | null;
  currentLevelIndex: number;
  runtimeConfig: { enemyTypes: EnemyTypeConfig[] };
  enemyThreat: number;
  enemyTypeRecentHistory: string[];
  levelRegions: RegionState[];
  enemies: EnemyState[];
  vfx: VfxState[];
  pickups: PickupState[];
  scene: THREE.Scene;
  healthBarLayer: HTMLDivElement;
  worldRandom: () => number;
  worldInt: (max: number) => number;
  pickWorldRandom: <T>(arr: T[]) => T;
  randomSpawnPosition: () => THREE.Vector3;
  getRegionByPosition: (pos: THREE.Vector3) => RegionState | null;
  createEnemyModel: (enemyType: EnemyTypeConfig, isBoss: boolean) => THREE.Group;
  getCultivationContext: () => Parameters<typeof gainCultivationUtil>[0];
  showBanner: (msg: string, duration?: number) => void;
  emitMeme: (key?: string) => void;
  unlockExtraction: () => void;
  addKill: () => void;
  addScore: (amount: number) => void;
  setBossSpawned: (v: boolean) => void;
  setBossDefeated: (v: boolean) => void;
  getLootCollected: () => number;
  getBossSpawned: () => boolean;
}

const BOSS_FALLBACK: EnemyTypeConfig = {
  id: 'boss-fallback',
  name: '赤霄马魇·年将',
  behavior: 'boss',
  hp: 900,
  speed: 4.2,
  damage: 22,
  attackRange: 2.1,
  attackCooldown: 0.72,
  skillCooldown: 4.8,
  scoreReward: 1000,
  cultivationReward: 110,
  spawnWeights: [0, 0, 0, 0, 0]
};

export function getBossEnemyType(runtimeConfig: { enemyTypes: EnemyTypeConfig[] }): EnemyTypeConfig {
  const boss = runtimeConfig.enemyTypes.find((et) => et.behavior === 'boss');
  if (boss) return boss;
  const fallback = runtimeConfig.enemyTypes[0];
  return fallback ?? BOSS_FALLBACK;
}

function enemySpawnWeightAtLevel(enemyType: EnemyTypeConfig, levelIndex: number): number {
  const index = Math.max(0, Math.min(enemyType.spawnWeights.length - 1, Math.floor(levelIndex)));
  return Math.max(0, enemyType.spawnWeights[index] ?? 0);
}

export function pickEnemyType(
  ctx: Pick<
    IEnemySpawnContext,
    'runtimeConfig' | 'enemyThreat' | 'enemyTypeRecentHistory' | 'worldRandom' | 'worldInt'
  >,
  levelIndex: number,
  region: RegionState | null
): EnemyTypeConfig {
  const candidates = ctx.runtimeConfig.enemyTypes.filter((et) => et.behavior !== 'boss');
  if (candidates.length === 0) {
    return getBossEnemyType(ctx.runtimeConfig);
  }

  const levelSafe = Math.max(0, levelIndex);
  const weighted = candidates.map((enemyType) => ({
    enemyType,
    weight: enemySpawnWeightAtLevel(enemyType, levelSafe)
  }));

  const regionFlavor = region?.skillFlavor ?? 'normal';
  for (const item of weighted) {
    if (regionFlavor === 'rush' && item.enemyType.behavior === 'lancer') {
      item.weight *= 1.55;
    } else if (regionFlavor === 'arc' && item.enemyType.behavior === 'chanter') {
      item.weight *= 1.5;
    } else if (regionFlavor === 'burst' && item.enemyType.behavior === 'bombardier') {
      item.weight *= 1.62;
    } else if (regionFlavor === 'guard' && item.enemyType.behavior === 'warden') {
      item.weight *= 1.58;
    }

    if ((region?.difficulty ?? 1) >= 1.24 && item.enemyType.behavior === 'raider') {
      item.weight *= 0.72;
    }

    const recentHits = ctx.enemyTypeRecentHistory.slice(-5).filter((id) => id === item.enemyType.id).length;
    if (recentHits >= 2) {
      item.weight *= 0.42;
    }
  }

  const onlyRaidersRecently =
    ctx.enemyTypeRecentHistory.length >= 4 &&
    ctx.enemyTypeRecentHistory.slice(-4).every((id) => id === 'raider');
  if (onlyRaidersRecently) {
    for (const item of weighted) {
      if (item.enemyType.behavior !== 'raider') {
        item.weight *= 2.2;
      }
    }
  }

  const threatScale = clamp((region?.difficulty ?? 1) * ctx.enemyThreat, 0.7, 3.4);
  for (const item of weighted) {
    if (threatScale > 1.55 && (item.enemyType.behavior === 'warden' || item.enemyType.behavior === 'bombardier')) {
      item.weight *= 1.28;
    }
  }

  let totalWeight = 0;
  for (const item of weighted) {
    totalWeight += item.weight;
  }

  if (totalWeight <= 0) {
    return candidates[ctx.worldInt(candidates.length)] as EnemyTypeConfig;
  }

  let roll = ctx.worldRandom() * totalWeight;
  for (const item of weighted) {
    roll -= item.weight;
    if (roll <= 0) {
      return item.enemyType;
    }
  }

  return weighted[weighted.length - 1].enemyType;
}

export function spawnEnemy(
  ctx: IEnemySpawnContext,
  isBoss: boolean,
  typeOverride?: EnemyTypeConfig,
  posOverride?: [number, number, number],
  nameOverride?: string
): void {
  const level = ctx.currentLevel;
  if (!level) return;

  const spawnPosition = posOverride
    ? new THREE.Vector3(posOverride[0], posOverride[1], posOverride[2])
    : ctx.randomSpawnPosition();

  const region = ctx.getRegionByPosition(spawnPosition);
  const enemyType =
    typeOverride ||
    (isBoss ? getBossEnemyType(ctx.runtimeConfig) : pickEnemyType(ctx, ctx.currentLevelIndex, region));
  const kind: EnemyKind = enemyType.behavior;
  const bossUnit = isBoss || enemyType.behavior === 'boss';
  const regionSkillPower = region?.skillPowerScale ?? 1;

  const mesh = ctx.createEnemyModel(enemyType, bossUnit);
  const healthBar = createHealthBarUtil(
    '#ff9c81',
    bossUnit ? 1.25 : 0.9,
    bossUnit ? 0.13 : 0.1,
    bossUnit ? 2.78 : 1.9,
    ctx.healthBarLayer
  );
  mesh.position.copy(spawnPosition).setY(bossUnit ? 1.42 : 0.94);
  ctx.scene.add(mesh);

  const hp = enemyType.hp * level.enemyHpScale * (region?.hpScale ?? 1) * (0.95 + ctx.enemyThreat * 0.05);
  const speed = enemyType.speed * (region?.speedScale ?? 1) + level.id * 0.22 + (ctx.enemyThreat - 1) * 0.25;
  const damage =
    enemyType.damage * level.enemyDamageScale * (region?.damageScale ?? 1) * (0.95 + ctx.enemyThreat * 0.05);
  const attackRange = enemyType.attackRange;
  const attackCooldown = enemyType.attackCooldown;
  const skillCooldown = Math.max(0.25, enemyType.skillCooldown * (region?.skillCooldownScale ?? 1));
  const name = nameOverride || enemyType.name || ctx.pickWorldRandom(ENEMY_NAME_POOL[kind]);

  ctx.enemies.push({
    mesh,
    healthBar,
    typeId: enemyType.id,
    kind,
    regionId: region?.id ?? -1,
    regionName: region?.name ?? '未知区域',
    regionSkillFlavor: region?.skillFlavor ?? 'normal',
    regionSkillPower,
    name,
    hp,
    maxHp: hp,
    speed,
    damage,
    radius: bossUnit ? 1.35 : 0.74,
    attackRange,
    attackCooldown,
    attackTimer: 0,
    skillCooldown,
    skillTimer: ctx.worldRandom() * 1.2,
    chargeTime: 0,
    stunTimer: 0,
    scoreReward: Math.max(1, Math.round(enemyType.scoreReward * (region?.scoreScale ?? 1))),
    cultivationReward: Math.max(1, Math.round(enemyType.cultivationReward * (region?.cultivationScale ?? 1))),
    isBoss: bossUnit
  });

  if (!bossUnit && !typeOverride) {
    ctx.enemyTypeRecentHistory.push(enemyType.id);
    if (ctx.enemyTypeRecentHistory.length > 10) {
      ctx.enemyTypeRecentHistory.splice(0, ctx.enemyTypeRecentHistory.length - 10);
    }
  }
}

export function spawnBoss(ctx: IEnemySpawnContext): void {
  if (ctx.getBossSpawned()) return;

  ctx.setBossSpawned(true);
  spawnEnemy(ctx, true);
  ctx.showBanner('赤霄年兽·马相 登场！');
  ctx.emitMeme('boss');
}

export function removeEnemy(ctx: IEnemySpawnContext, index: number, skipRewards = false): void {
  const enemy = ctx.enemies[index];
  if (!enemy) return;

  const deathPos = enemy.mesh.position.clone();
  ctx.scene.remove(enemy.mesh);
  destroyHealthBarUtil(enemy.healthBar);
  ctx.enemies.splice(index, 1);

  if (skipRewards) return;

  ctx.addKill();
  ctx.addScore(enemy.scoreReward);
  gainCultivationUtil(ctx.getCultivationContext(), enemy.cultivationReward);
  createVfxBurst(ctx.scene, ctx.vfx, deathPos, enemy.isBoss ? '#ffb191' : '#ffcf9a', enemy.isBoss ? 1.05 : 0.45);
  ctx.emitMeme('kill');

  if (ctx.worldRandom() < (enemy.isBoss ? 1 : 0.28)) {
    const level = ctx.currentLevel;
    if (level) {
      const roll = ctx.worldRandom();
      const kind: PickupState['kind'] =
        roll < 0.18 ? 'tactical' : roll < 0.56 ? 'weapon' : roll < 0.9 ? 'power' : 'invisibility';
      const tacticalSkill =
        kind === 'tactical' ? ctx.pickWorldRandom(['summon', 'bomb', 'volley', 'pulse'] as const) : undefined;
      const pickup = createPickupModelUtil(kind, level.id);
      pickup.position.copy(deathPos).setY(0.9);
      ctx.scene.add(pickup);
      const effectPool: PowerEffect[] = ['heal', 'shield', 'qi', 'damage', 'speed'];
      const effect = kind === 'power' ? ctx.pickWorldRandom(effectPool) : undefined;
      ctx.pickups.push({
        mesh: pickup,
        kind,
        effect,
        tacticalSkill,
        label:
          kind === 'weapon'
            ? '年兽落宝·马纹兵刃'
            : kind === 'power'
              ? '年兽落宝·灯彩灵符'
              : kind === 'invisibility'
                ? '年兽落宝·隐身锦囊'
                : `年兽落宝·${tacticalSkill ? TACTICAL_SKILLS[tacticalSkill as TacticalSkillId].name : '战术残卷'}`,
        value: kind === 'weapon' ? 110 : kind === 'tactical' ? 95 : kind === 'invisibility' ? 0 : 80,
        collected: false
      });
    }
  }

  if (enemy.isBoss) {
    ctx.setBossDefeated(true);
    ctx.showBanner('Boss 已击溃，撤离权限开放！');
    if (ctx.getLootCollected() >= (ctx.currentLevel?.targetLoot ?? 0)) {
      ctx.unlockExtraction();
    }
  }
}
