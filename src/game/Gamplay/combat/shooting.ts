import * as THREE from 'three';
import { clamp } from '../math-utils';
import { CULTIVATION_STAGES } from '../constants';
import { createVfxBurst, createVfxRing } from '../vfx';
import type {
  BulletState,
  ClassCombatStyle,
  EnemyState,
  PlayerState,
  RemotePlayerState,
  VfxState
} from '../types';
import type { SkillConfig } from '../../runtime-config';

export interface IShootingContext {
  state: string;
  scene: THREE.Scene;
  vfx: VfxState[];
  player: PlayerState;
  enemies: EnemyState[];
  remotePlayers: Map<string, RemotePlayerState>;
  bullets: BulletState[];
  selectedClassId: string;
  pvpDebug: boolean;
  weaponDamage: number;
  damageBonus: number;
  shootInterval: number;
  volleyTimer: number;
  cultivationStage: number;
  cultivationStageFloor: number;
  currentLevel: { mapSize: number } | null;
  getClassCombatStyle: () => ClassCombatStyle;
  getCultivationCombatStage: () => number;
  getShotCount: () => number;
  getAimDirection: () => THREE.Vector3;
  getMovementInput: () => THREE.Vector3;
  getAimGroundPoint: (maxDistance: number) => THREE.Vector3;
  segmentHitsCircle: (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, r: number) => boolean;
  removeEnemy: (i: number) => void;
  canDamageRemotePlayer: (r: RemotePlayerState) => boolean;
  computePvpDamage: (dmg: number, attacker: string, defender: string) => number;
  sendPlayerDamageToRemote: (id: string, dmg: number) => void;
  healPlayer: (amount: number) => void;
  breakStealthByAttack: () => void;
  isStealthActive: () => boolean;
  resolveObstacleCollision: (pos: THREE.Vector3, radius: number) => void;
  createLanternField: (radius: number, duration: number, skillColor: string) => void;
  showBanner: (msg: string, duration?: number) => void;
  emitMeme: () => void;
  addAlert: (delta: number) => void;
  getSkillCooldown: (skillId: string) => number;
  setSkillCooldown: (skillId: string, value: number) => void;
  setCounterWindow: (value: number) => void;
  setCounterCooldown: (value: number) => void;
  setPlayerInvulnerability: (value: number) => void;
  setPlayerVelocity: (v: THREE.Vector3) => void;
  setCameraDashRecovery: (value: number) => void;
  addCameraLookOffset: (delta: THREE.Vector3) => void;
  setPlayerShootCooldown: (value: number) => void;
  setPlayerQi: (value: number) => void;
}

function emitPrimarySignatureFx(
  ctx: Pick<IShootingContext, 'scene' | 'vfx'>,
  combat: ClassCombatStyle,
  anchor: THREE.Vector3,
  direction: THREE.Vector3,
  radiusHint: number
): void {
  const forward = direction.lengthSq() > 0.0001
    ? direction.clone().setY(0).normalize()
    : new THREE.Vector3(0, 0, 1);
  const side = new THREE.Vector3(-forward.z, 0, forward.x);
  const radius = Math.max(0.6, radiusHint);

  switch (combat.primaryVfxFlavor) {
    case 'sunshot':
      createVfxRing(ctx.scene, ctx.vfx, anchor, '#ffd37a', radius * 0.68);
      createVfxBurst(ctx.scene, ctx.vfx, anchor.clone().addScaledVector(forward, 0.46), '#ffb75e', 0.34, 9);
      break;
    case 'windblade':
      createVfxBurst(ctx.scene, ctx.vfx, anchor.clone().addScaledVector(side, 0.5), '#bfe7ff', 0.44, 10);
      createVfxBurst(ctx.scene, ctx.vfx, anchor.clone().addScaledVector(side, -0.5), '#bfe7ff', 0.44, 10);
      createVfxRing(ctx.scene, ctx.vfx, anchor, '#96d6ff', radius * 0.6);
      break;
    case 'embercleave':
      createVfxBurst(ctx.scene, ctx.vfx, anchor, '#ff8a52', 0.5, 14);
      createVfxRing(ctx.scene, ctx.vfx, anchor, '#ff6e43', radius * 0.74);
      break;
    case 'ghostfire': {
      const left = anchor.clone().addScaledVector(side, 0.62);
      const right = anchor.clone().addScaledVector(side, -0.62);
      createVfxBurst(ctx.scene, ctx.vfx, anchor.clone().setY(anchor.y + 0.2), '#98dbff', 0.46, 12);
      createVfxBurst(ctx.scene, ctx.vfx, left.setY(left.y + 0.16), '#c4a7ff', 0.38, 8);
      createVfxBurst(ctx.scene, ctx.vfx, right.setY(right.y + 0.16), '#7fa0ff', 0.38, 8);
      createVfxRing(ctx.scene, ctx.vfx, anchor, '#8f7dff', radius * 0.82);
      break;
    }
    case 'ironshock':
      createVfxRing(ctx.scene, ctx.vfx, anchor, '#d6e2ff', radius * 0.8);
      createVfxBurst(ctx.scene, ctx.vfx, anchor.clone().addScaledVector(forward, 0.32), '#b2c7ff', 0.34, 8);
      break;
    case 'firecracker':
      createVfxBurst(ctx.scene, ctx.vfx, anchor, '#ff9366', 0.7, 18);
      createVfxRing(ctx.scene, ctx.vfx, anchor, '#ffc17d', radius * 0.7);
      break;
    case 'shadowfang':
      createVfxRing(ctx.scene, ctx.vfx, anchor, '#c08cff', radius * 0.75);
      createVfxBurst(ctx.scene, ctx.vfx, anchor.clone().addScaledVector(forward, 0.5), '#9f63ff', 0.5, 14);
      break;
    case 'lotusbloom':
      createVfxRing(ctx.scene, ctx.vfx, anchor, '#95efbe', radius * 0.72);
      createVfxBurst(ctx.scene, ctx.vfx, anchor.clone().setY(anchor.y + 0.15), '#caf9de', 0.38, 9);
      break;
  }
}

function emitSkillSignatureFx(
  ctx: Pick<IShootingContext, 'scene' | 'vfx'>,
  combat: ClassCombatStyle,
  center: THREE.Vector3,
  scale = 1
): void {
  switch (combat.skillVfxFlavor) {
    case 'sunflare':
      createVfxRing(ctx.scene, ctx.vfx, center, '#ffd891', 1.4 * scale);
      createVfxBurst(ctx.scene, ctx.vfx, center.clone().setY(center.y + 0.26), '#ffbf6b', 0.56 * scale, 14);
      break;
    case 'stormtrail':
      createVfxBurst(ctx.scene, ctx.vfx, center, '#a4ddff', 0.58 * scale, 16);
      createVfxRing(ctx.scene, ctx.vfx, center, '#7fcfff', 1.52 * scale);
      break;
    case 'moltenguard':
      createVfxRing(ctx.scene, ctx.vfx, center, '#ff8556', 1.66 * scale);
      createVfxBurst(ctx.scene, ctx.vfx, center.clone().setY(center.y + 0.18), '#ff9a67', 0.66 * scale, 18);
      break;
    case 'spiritlantern':
      createVfxRing(ctx.scene, ctx.vfx, center, '#8eb6ff', 1.7 * scale);
      createVfxBurst(ctx.scene, ctx.vfx, center.clone().setY(center.y + 0.24), '#b7a8ff', 0.62 * scale, 16);
      break;
    case 'aegiswall':
      createVfxRing(ctx.scene, ctx.vfx, center, '#d2ddff', 1.74 * scale);
      createVfxBurst(ctx.scene, ctx.vfx, center, '#c8d8ff', 0.5 * scale, 12);
      break;
    case 'blastsigil':
      createVfxBurst(ctx.scene, ctx.vfx, center, '#ffa170', 0.78 * scale, 22);
      createVfxRing(ctx.scene, ctx.vfx, center, '#ffd08f', 1.58 * scale);
      break;
    case 'nightstep':
      createVfxRing(ctx.scene, ctx.vfx, center, '#c391ff', 1.62 * scale);
      createVfxBurst(ctx.scene, ctx.vfx, center.clone().setY(center.y + 0.2), '#a86bff', 0.72 * scale, 19);
      break;
    case 'springblessing':
      createVfxRing(ctx.scene, ctx.vfx, center, '#95f2c0', 1.58 * scale);
      createVfxBurst(ctx.scene, ctx.vfx, center.clone().setY(center.y + 0.24), '#d5ffe8', 0.5 * scale, 14);
      break;
  }
}

export function castSkill(ctx: IShootingContext, skill: SkillConfig, inputDirection: THREE.Vector3): void {
  if (ctx.getSkillCooldown(skill.id) > 0 || ctx.player.qi < skill.qiCost) {
    return;
  }

  const combat = ctx.getClassCombatStyle();
  ctx.setPlayerQi(ctx.player.qi - skill.qiCost);
  ctx.setSkillCooldown(skill.id, Math.max(0.2, skill.cooldown));

  switch (skill.type) {
    case 'dash': {
      const dir = inputDirection.lengthSq() > 0 ? inputDirection.clone() : ctx.getAimDirection();
      const from = ctx.player.mesh.position.clone();
      ctx.player.mesh.position.addScaledVector(dir, skill.power * combat.dashMultiplier);
      ctx.setPlayerInvulnerability(Math.max(0.15, skill.duration));
      createVfxBurst(ctx.scene, ctx.vfx, from, combat.skillColor, 0.5);
      emitSkillSignatureFx(ctx, combat, from.clone().addScaledVector(dir, 0.36), 0.88);
      ctx.addAlert(8);
      break;
    }
    case 'lantern': {
      ctx.createLanternField(skill.power, skill.duration, combat.skillColor);
      emitSkillSignatureFx(ctx, combat, ctx.player.mesh.position.clone(), 1.05);
      break;
    }
    case 'shield': {
      const hadShield = ctx.player.shield > 0;
      ctx.player.shield = Math.min(160, ctx.player.shield + skill.power * combat.shieldMultiplier);
      ctx.setCounterWindow(1.05);
      createVfxBurst(ctx.scene, ctx.vfx, ctx.player.mesh.position, combat.skillColor, 0.65);
      emitSkillSignatureFx(ctx, combat, ctx.player.mesh.position.clone(), hadShield ? 0.8 : 1.06);
      if (!hadShield) {
        createVfxRing(ctx.scene, ctx.vfx, ctx.player.mesh.position, combat.skillColor, 2.2);
      }
      break;
    }
    case 'nova': {
      const radius = Math.max(2.2, skill.power * combat.novaMultiplier);
      createVfxRing(ctx.scene, ctx.vfx, ctx.player.mesh.position, combat.skillColor, radius * 0.5);
      emitSkillSignatureFx(ctx, combat, ctx.player.mesh.position.clone(), Math.min(1.4, radius * 0.25));
      for (let i = ctx.enemies.length - 1; i >= 0; i -= 1) {
        const enemy = ctx.enemies[i];
        if (enemy.mesh.position.distanceTo(ctx.player.mesh.position) <= radius) {
          enemy.hp -= skill.power * 5 * combat.novaMultiplier;
          enemy.stunTimer = Math.max(enemy.stunTimer, 0.7);
          if (enemy.hp <= 0) {
            ctx.removeEnemy(i);
          }
        }
      }
      break;
    }
  }

  ctx.emitMeme();
}

export function tryCounterSkill(
  ctx: IShootingContext,
  counterCooldown: number,
  playerQi: number,
  removeEnemyProjectile: (i: number) => void,
  enemyProjectiles: Array<{ mesh: THREE.Object3D }>
): boolean {
  if (ctx.state !== 'running' || counterCooldown > 0 || playerQi < 18) {
    return false;
  }

  ctx.setPlayerQi(playerQi - 18);
  ctx.setCounterCooldown(7.8);
  ctx.setCounterWindow(0.5);

  const center = ctx.player.mesh.position;
  let countered = 0;
  for (const enemy of ctx.enemies) {
    if (enemy.mesh.position.distanceTo(center) < 6.8) {
      enemy.stunTimer = Math.max(enemy.stunTimer, 1.15);
      enemy.chargeTime = 0;
      enemy.skillTimer = Math.max(enemy.skillTimer, 2);
      countered += 1;
    }
  }

  for (let i = enemyProjectiles.length - 1; i >= 0; i -= 1) {
    if (enemyProjectiles[i].mesh.position.distanceTo(center) < 8) {
      removeEnemyProjectile(i);
    }
  }

  const combat = ctx.getClassCombatStyle();
  createVfxRing(ctx.scene, ctx.vfx, center, combat.skillColor, 2.8);
  emitSkillSignatureFx(ctx, combat, center.clone(), 1.04);
  ctx.showBanner(countered > 0 ? `策马断阵成功，压制 ${countered} 名敌军！` : '策马断阵：进入短暂反制姿态');
  return true;
}

export function tryShoot(
  ctx: IShootingContext,
  respawnTimer: number,
  livesLeft: number
): boolean {
  if (
    ctx.state !== 'running' ||
    ctx.player.hp <= 0 ||
    respawnTimer > 0 ||
    livesLeft <= 0 ||
    !ctx.player.mesh.visible
  ) {
    return false;
  }

  if (ctx.isStealthActive()) {
    ctx.breakStealthByAttack();
  }

  const combat = ctx.getClassCombatStyle();
  const qiCost =
    combat.attackPattern === 'groundSpell'
      ? 8
      : combat.attackPattern === 'dashStrike'
        ? 9
        : combat.attackPattern === 'meleeWave'
          ? 6
          : 5;
  if (ctx.player.shootCooldown > 0 || ctx.player.qi < qiCost) {
    return false;
  }

  let direction = ctx.getAimDirection();

  if (combat.attackPattern === 'dashStrike') {
    const moveDir = ctx.getMovementInput();
    if (moveDir.lengthSq() > 0.001) {
      direction = moveDir.clone();
    }
  }

  const stageData = CULTIVATION_STAGES[ctx.getCultivationCombatStage()];
  const baseDamage = ctx.weaponDamage + ctx.damageBonus + stageData.damageBonus;
  let fired = false;
  switch (combat.attackPattern) {
    case 'meleeWave':
      fired = tryShootMeleeWave(ctx, direction, baseDamage, combat);
      break;
    case 'groundSpell':
      fired = tryShootGroundSpell(ctx, baseDamage, combat);
      break;
    case 'dashStrike':
      fired = tryShootDashStrike(ctx, direction, baseDamage, combat);
      break;
    case 'projectile':
    default:
      fired = tryShootProjectile(ctx, direction, baseDamage, combat);
      break;
  }

  if (!fired) {
    return false;
  }

  const nextCooldown =
    combat.attackPattern === 'groundSpell'
      ? Math.max(ctx.shootInterval * 1.45, 0.26)
      : combat.attackPattern === 'dashStrike'
        ? Math.max(ctx.shootInterval * 1.65, 0.34)
        : combat.attackPattern === 'meleeWave'
          ? Math.max(ctx.shootInterval * 1.25, 0.2)
          : ctx.shootInterval;
  ctx.setPlayerShootCooldown(nextCooldown);
  ctx.setPlayerQi(ctx.player.qi - qiCost);
  const alertBoost =
    combat.attackPattern === 'projectile' ? 2.8 : combat.attackPattern === 'groundSpell' ? 3.6 : 4.2;
  ctx.addAlert(alertBoost);
  return true;
}

function tryShootProjectile(
  ctx: IShootingContext,
  direction: THREE.Vector3,
  baseDamage: number,
  combat: ClassCombatStyle
): boolean {
  const shotCount = Math.round(clamp(ctx.getShotCount() + combat.extraShots, 1, 9));
  const sideBase = new THREE.Vector3(-direction.z, 0, direction.x);

  for (let i = 0; i < shotCount; i += 1) {
    const spread = (i - (shotCount - 1) / 2) * combat.spreadStep;
    const shotDirection = direction.clone();
    if (shotCount > 1 && Math.abs(spread) > 0.0001) {
      shotDirection.addScaledVector(sideBase, spread).normalize();
    }
    spawnPlayerBullet(ctx, shotDirection, baseDamage);
  }

  return true;
}

function tryShootMeleeWave(
  ctx: IShootingContext,
  direction: THREE.Vector3,
  baseDamage: number,
  combat: ClassCombatStyle
): boolean {
  const start = ctx.player.mesh.position.clone();
  const reach = clamp(combat.attackRange, 2.6, 6.2);
  const slashRadius = clamp(combat.attackRadius, 0.7, 1.8);
  const end = start.clone().addScaledVector(direction, reach);
  const hitDamage = baseDamage * combat.damageMultiplier;
  let enemyHits = 0;
  let remoteHits = 0;

  for (let i = ctx.enemies.length - 1; i >= 0; i -= 1) {
    const enemy = ctx.enemies[i];
    if (!ctx.segmentHitsCircle(start, end, enemy.mesh.position, slashRadius + enemy.radius * 0.7)) {
      continue;
    }
    enemy.hp -= hitDamage;
    enemy.stunTimer = Math.max(enemy.stunTimer, combat.projectileStun);
    enemyHits += 1;
    createVfxBurst(ctx.scene, ctx.vfx, enemy.mesh.position, combat.hitColor, 0.26, 7);
    if (enemy.hp <= 0) {
      ctx.removeEnemy(i);
    }
  }

  for (const remote of ctx.remotePlayers.values()) {
    if (!ctx.canDamageRemotePlayer(remote)) continue;
    if (!ctx.segmentHitsCircle(start, end, remote.mesh.position, slashRadius + 0.82)) continue;
    const damage = ctx.computePvpDamage(hitDamage, ctx.selectedClassId, remote.classId);
    if (ctx.pvpDebug)
      console.log('[PvP] HIT melee', remote.id, 'damage', damage, 'remotePlayers:', ctx.remotePlayers.size);
    ctx.sendPlayerDamageToRemote(remote.id, damage);
    remoteHits += 1;
  }

  if (combat.hitHeal > 0) {
    const heal = enemyHits * combat.hitHeal + remoteHits * combat.hitHeal * 0.75;
    if (heal > 0) ctx.healPlayer(heal);
  }

  const slashPos = start.clone().addScaledVector(direction, Math.max(1.4, reach * 0.7));
  createVfxRing(ctx.scene, ctx.vfx, slashPos, combat.hitColor, slashRadius + 0.6);
  createVfxBurst(ctx.scene, ctx.vfx, slashPos.clone().setY(1.02), combat.projectileColor, 0.48, 12);
  emitPrimarySignatureFx(ctx, combat, slashPos, direction, slashRadius + 0.7);
  return true;
}

function tryShootGroundSpell(
  ctx: IShootingContext,
  baseDamage: number,
  combat: ClassCombatStyle
): boolean {
  const castRange = clamp(combat.attackRange, 4.2, 13.5);
  const center = ctx.getAimGroundPoint(castRange);
  const radius = clamp(combat.attackRadius, 1.5, 3.8);
  const spellDamage = baseDamage * combat.damageMultiplier;
  let enemyHits = 0;
  let remoteHits = 0;

  createVfxRing(ctx.scene, ctx.vfx, center, combat.hitColor, radius * 0.62);
  createVfxBurst(ctx.scene, ctx.vfx, center.clone().setY(0.32), combat.projectileColor, 0.68, 18);
  const castDir = center.clone().sub(ctx.player.mesh.position).setY(0).normalize();
  emitPrimarySignatureFx(ctx, combat, center, castDir, radius * 0.9);

  for (let i = ctx.enemies.length - 1; i >= 0; i -= 1) {
    const enemy = ctx.enemies[i];
    const distance = enemy.mesh.position.distanceTo(center);
    const limit = radius + enemy.radius * 0.5;
    if (distance > limit) continue;
    const falloff = 1 - distance / Math.max(0.001, limit);
    const amount = spellDamage * (0.62 + falloff * 0.5);
    enemy.hp -= amount;
    enemy.stunTimer = Math.max(enemy.stunTimer, combat.projectileStun * 0.9);
    enemyHits += 1;
    if (enemy.hp <= 0) ctx.removeEnemy(i);
  }

  for (const remote of ctx.remotePlayers.values()) {
    if (!ctx.canDamageRemotePlayer(remote)) continue;
    const distance = remote.mesh.position.distanceTo(center);
    const limit = radius + 0.82;
    if (distance > limit) continue;
    const falloff = 1 - distance / Math.max(0.001, limit);
    const amount = spellDamage * (0.62 + falloff * 0.5);
    const damage = ctx.computePvpDamage(amount, ctx.selectedClassId, remote.classId);
    ctx.sendPlayerDamageToRemote(remote.id, damage);
    remoteHits += 1;
  }

  if (combat.hitHeal > 0) {
    const heal = enemyHits * combat.hitHeal + remoteHits * combat.hitHeal * 0.75;
    if (heal > 0) ctx.healPlayer(heal);
  }

  return true;
}

function tryShootDashStrike(
  ctx: IShootingContext,
  direction: THREE.Vector3,
  baseDamage: number,
  combat: ClassCombatStyle
): boolean {
  const start = ctx.player.mesh.position.clone();
  const arenaHalf = (ctx.currentLevel?.mapSize ?? 48) / 2 - 1.2;
  const dashDistance = clamp(combat.dashDistance, 4, 9);

  ctx.player.mesh.position.addScaledVector(direction, dashDistance);
  ctx.player.mesh.position.x = clamp(ctx.player.mesh.position.x, -arenaHalf, arenaHalf);
  ctx.player.mesh.position.z = clamp(ctx.player.mesh.position.z, -arenaHalf, arenaHalf);
  ctx.resolveObstacleCollision(ctx.player.mesh.position, 0.8);
  ctx.player.mesh.position.x = clamp(ctx.player.mesh.position.x, -arenaHalf, arenaHalf);
  ctx.player.mesh.position.z = clamp(ctx.player.mesh.position.z, -arenaHalf, arenaHalf);
  ctx.player.mesh.position.y = 0.86;

  const end = ctx.player.mesh.position.clone();
  const strikeWidth = clamp(combat.dashWidth, 0.85, 1.9);
  const strikeDamage = baseDamage * combat.damageMultiplier * 1.08;
  let enemyHits = 0;
  let remoteHits = 0;

  for (let i = ctx.enemies.length - 1; i >= 0; i -= 1) {
    const enemy = ctx.enemies[i];
    if (!ctx.segmentHitsCircle(start, end, enemy.mesh.position, strikeWidth + enemy.radius * 0.68)) {
      continue;
    }
    enemy.hp -= strikeDamage;
    enemy.stunTimer = Math.max(enemy.stunTimer, combat.projectileStun);
    enemyHits += 1;
    createVfxBurst(ctx.scene, ctx.vfx, enemy.mesh.position, combat.hitColor, 0.32, 9);
    if (enemy.hp <= 0) ctx.removeEnemy(i);
  }

  for (const remote of ctx.remotePlayers.values()) {
    if (!ctx.canDamageRemotePlayer(remote)) continue;
    if (!ctx.segmentHitsCircle(start, end, remote.mesh.position, strikeWidth + 0.84)) continue;
    const damage = ctx.computePvpDamage(strikeDamage, ctx.selectedClassId, remote.classId);
    ctx.sendPlayerDamageToRemote(remote.id, damage);
    remoteHits += 1;
  }

  if (combat.hitHeal > 0) {
    const heal = enemyHits * combat.hitHeal + remoteHits * combat.hitHeal * 0.75;
    if (heal > 0) ctx.healPlayer(heal);
  }

  ctx.setPlayerInvulnerability(0.16 + combat.projectileStun * 0.5);
  ctx.setPlayerVelocity(direction.clone().multiplyScalar((ctx.player.speedBase + ctx.player.speedBonus) * 0.3));
  ctx.setCameraDashRecovery(0.22);
  ctx.addCameraLookOffset(direction.clone().multiplyScalar(-Math.min(0.48, dashDistance * 0.08)));
  const middle = start.clone().lerp(end, 0.5);
  createVfxRing(ctx.scene, ctx.vfx, middle, combat.hitColor, strikeWidth + 0.7);
  createVfxBurst(ctx.scene, ctx.vfx, end.clone().setY(1.02), combat.projectileColor, 0.62, 15);
  emitPrimarySignatureFx(ctx, combat, middle, direction, strikeWidth + 0.88);
  return true;
}

export function spawnPlayerBullet(
  ctx: IShootingContext,
  direction: THREE.Vector3,
  damage: number
): void {
  const combat = ctx.getClassCombatStyle();
  const bulletMat = new THREE.MeshStandardMaterial({
    color: combat.projectileColor,
    emissive: combat.projectileEmissive,
    emissiveIntensity: 2.35,
    roughness: 0.2,
    metalness: 0.7
  });
  const radius = clamp(combat.projectileRadius, 0.12, 0.48);
  const length = clamp(radius * 2.4 * combat.projectileScale, 0.28, 0.92);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(radius * 2, radius * 2, length), bulletMat);
  mesh.castShadow = true;
  mesh.position.copy(ctx.player.mesh.position).setY(1.12).addScaledVector(direction, 1.2);
  mesh.lookAt(mesh.position.clone().add(direction));
  ctx.scene.add(mesh);

  ctx.bullets.push({
    mesh,
    velocity: direction.clone().multiplyScalar(35 * combat.projectileSpeedMultiplier),
    life: 1.6 * combat.projectileLifeMultiplier,
    damage: damage * combat.damageMultiplier,
    radius,
    splashRadius: combat.projectileSplashRadius,
    stun: combat.projectileStun,
    pierce: combat.projectilePierce,
    hitColor: combat.hitColor,
    healOnHit: combat.hitHeal
  });

  createVfxBurst(ctx.scene, ctx.vfx, mesh.position, combat.projectileColor, 0.5, 5);
  emitPrimarySignatureFx(ctx, combat, mesh.position.clone(), direction, radius * 2.4);
}
