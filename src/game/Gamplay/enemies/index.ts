import * as THREE from 'three';
import { createVfxBurst, createVfxRing } from '../vfx';
import type { EnemyState, LanternField, RemotePlayerState, VfxState } from '../types';

export interface IEnemiesContext {
  enemies: EnemyState[];
  playerPosition: THREE.Vector3;
  enemyThreat: number;
  fogVisibleRadius: number;
  tempA: THREE.Vector3;
  lantern: LanternField;
  remotePlayers: Map<string, RemotePlayerState>;
  currentLevelIndex: number;
  isStealthActive: () => boolean;
  damagePlayer: (amount: number) => void;
  removeEnemy: (i: number) => void;
  spawnEnemyProjectile: (
    enemy: EnemyState,
    speed: number,
    damage: number,
    sideBias?: number,
    hitRadius?: number,
    splashRadius?: number
  ) => void;
  resolveObstacleCollision: (pos: THREE.Vector3, radius: number) => void;
  resolveDynamicCollision: (a: THREE.Vector3, ra: number, b: THREE.Vector3, rb: number, factor: number) => void;
  scene: THREE.Scene;
  vfx: VfxState[];
}

export function updateEnemies(ctx: IEnemiesContext, dt: number): void {
  const playerPos = ctx.playerPosition;
  const threatAttackMultiplier = 1 + (ctx.enemyThreat - 1) * 0.5;
  const stealthActive = ctx.isStealthActive();

  for (const enemy of ctx.enemies) {
    enemy.attackTimer = Math.max(0, enemy.attackTimer - dt);
    enemy.skillTimer = Math.max(0, enemy.skillTimer - dt);
    enemy.stunTimer = Math.max(0, enemy.stunTimer - dt);
    ctx.tempA.copy(playerPos).sub(enemy.mesh.position).setY(0);
    const distance = ctx.tempA.length();
    if (distance > 0.001) ctx.tempA.normalize();

    const slowed =
      ctx.lantern.life > 0 && enemy.mesh.position.distanceTo(ctx.lantern.position) < ctx.lantern.radius;
    const speed = enemy.speed * (slowed ? 0.42 : 1) * (0.92 + ctx.enemyThreat * 0.08);
    const skillFlavor = enemy.regionSkillFlavor;
    const skillPower = enemy.regionSkillPower;

    if (enemy.stunTimer > 0) {
      enemy.mesh.lookAt(playerPos.x, enemy.mesh.position.y, playerPos.z);
      continue;
    }
    if (stealthActive) {
      enemy.mesh.rotation.y += dt * 0.8;
      continue;
    }

    if (enemy.chargeTime > 0) {
      enemy.chargeTime = Math.max(0, enemy.chargeTime - dt);
      enemy.mesh.position.addScaledVector(ctx.tempA, speed * 2.45 * dt);
      if (distance < enemy.attackRange + 0.8 && enemy.attackTimer <= 0) {
        const chargeDamageScale = skillFlavor === 'rush' ? 1.3 : skillFlavor === 'guard' ? 1.06 : 1.2;
        ctx.damagePlayer(enemy.damage * chargeDamageScale * threatAttackMultiplier * skillPower);
        enemy.attackTimer = enemy.attackCooldown + 0.4;
        createVfxBurst(ctx.scene, ctx.vfx, playerPos.clone(), '#ff8f75', 0.48);
      }
      enemy.mesh.lookAt(playerPos.x, enemy.mesh.position.y, playerPos.z);
      continue;
    }

    const retreating = enemy.kind === 'chanter' && distance < 3.3;
    if (retreating) {
      enemy.mesh.position.addScaledVector(ctx.tempA, -speed * 0.85 * dt);
    } else if (distance > enemy.attackRange) {
      enemy.mesh.position.addScaledVector(ctx.tempA, speed * dt);
    }

    if (enemy.kind === 'lancer' && enemy.skillTimer <= 0 && distance > 2.4 && distance < 10.4) {
      enemy.chargeTime = skillFlavor === 'rush' ? 1.05 : 0.8;
      enemy.skillTimer = enemy.skillCooldown;
      createVfxRing(ctx.scene, ctx.vfx, enemy.mesh.position, '#ffb07a', 0.95);
    }

    if (enemy.kind === 'chanter' && enemy.skillTimer <= 0 && distance < 12) {
      const projectileDamage = enemy.damage * 0.85 * skillPower;
      ctx.spawnEnemyProjectile(enemy, 9.6 + Math.random() * 2.4, projectileDamage);
      if (skillFlavor === 'arc' || skillFlavor === 'burst') {
        ctx.spawnEnemyProjectile(enemy, 9.1, projectileDamage * 0.74, 0.22, 0.92, 1.2);
        ctx.spawnEnemyProjectile(enemy, 9.1, projectileDamage * 0.74, -0.22, 0.92, 1.2);
      }
      enemy.skillTimer = enemy.skillCooldown;
    }

    if (enemy.kind === 'warden' && enemy.skillTimer <= 0 && distance < 4.5) {
      enemy.skillTimer = enemy.skillCooldown;
      const guardDamage = enemy.damage * (skillFlavor === 'guard' ? 1.1 : 0.9) * threatAttackMultiplier * skillPower;
      ctx.damagePlayer(guardDamage);
      createVfxRing(ctx.scene, ctx.vfx, enemy.mesh.position, '#ffc07f', skillFlavor === 'guard' ? 1.45 : 1.2);
    }

    if (enemy.kind === 'bombardier' && enemy.skillTimer <= 0 && distance < 15) {
      const bombardDamage = enemy.damage * 0.92 * skillPower;
      ctx.spawnEnemyProjectile(enemy, 7.4, bombardDamage, 0, 0.92, 2.8);
      if (skillFlavor === 'burst') {
        ctx.spawnEnemyProjectile(enemy, 7.8, bombardDamage * 0.68, 0.28, 0.92, 2.2);
        ctx.spawnEnemyProjectile(enemy, 7.8, bombardDamage * 0.68, -0.28, 0.92, 2.2);
      }
      enemy.skillTimer = enemy.skillCooldown;
    }

    if (enemy.isBoss && enemy.skillTimer <= 0 && distance < 14) {
      if (Math.random() < (skillFlavor === 'rush' ? 0.68 : 0.56)) {
        enemy.chargeTime = 1.05;
      } else {
        const bossDamage = enemy.damage * 0.95 * skillPower;
        ctx.spawnEnemyProjectile(enemy, 10.2, bossDamage);
        ctx.spawnEnemyProjectile(enemy, 9.6, bossDamage, 0.2, 0.92, 1.8);
        ctx.spawnEnemyProjectile(enemy, 9.6, bossDamage, -0.2, 0.92, 1.8);
        if (skillFlavor === 'burst') {
          ctx.spawnEnemyProjectile(enemy, 8.7, bossDamage * 0.74, 0, 0.95, 2.2);
        }
      }
      enemy.skillTimer = enemy.skillCooldown;
      createVfxBurst(ctx.scene, ctx.vfx, enemy.mesh.position, '#ff9f7a', 0.75);
    }

    ctx.resolveObstacleCollision(enemy.mesh.position, enemy.radius * 0.8);
    ctx.resolveDynamicCollision(enemy.mesh.position, enemy.radius * 0.8, playerPos, 0.8, 1);
    for (const remote of ctx.remotePlayers.values()) {
      if (!remote.mesh.visible || !remote.alive || remote.levelIndex !== ctx.currentLevelIndex) continue;
      ctx.resolveDynamicCollision(enemy.mesh.position, enemy.radius * 0.8, remote.mesh.position, 0.78, 1);
    }
    ctx.resolveObstacleCollision(enemy.mesh.position, enemy.radius * 0.8);
    enemy.mesh.position.y = enemy.isBoss ? 1.42 : 0.94;

    const distToPlayer = enemy.mesh.position.distanceTo(playerPos);
    const isVisibleInFog = distToPlayer < ctx.fogVisibleRadius;
    enemy.mesh.visible = isVisibleInFog && !stealthActive;

    if (enemy.mesh.visible) {
      enemy.mesh.lookAt(playerPos.x, enemy.mesh.position.y, playerPos.z);
    }

    if (distToPlayer < enemy.attackRange && enemy.attackTimer <= 0 && enemy.mesh.visible) {
      const touchScale = skillFlavor === 'rush' ? 1.08 : skillFlavor === 'guard' ? 1.12 : 1;
      ctx.damagePlayer(enemy.damage * threatAttackMultiplier * touchScale);
      enemy.attackTimer = enemy.attackCooldown;
    }
  }
}
