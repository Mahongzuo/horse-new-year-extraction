import * as THREE from 'three';
import { clamp } from '../math-utils';
import { createVfxBurst, createVfxRing } from '../vfx';
import type {
  BulletState,
  EnemyProjectileState,
  EnemyState,
  ObstacleState,
  RemotePlayerState,
  VfxState
} from '../types';

export interface IProjectilesContext {
  scene: THREE.Scene;
  vfx: VfxState[];
  bullets: BulletState[];
  enemyProjectiles: EnemyProjectileState[];
  obstacles: ObstacleState[];
  enemies: EnemyState[];
  remotePlayers: Map<string, RemotePlayerState>;
  player: { mesh: THREE.Group; hp: number; maxHp: number };
  tempC: THREE.Vector3;
  tempB: THREE.Vector3;
  segmentHitsCircle: (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, r: number) => boolean;
  removeEnemy: (i: number) => void;
  damagePlayer: (amount: number) => void;
  canDamageRemotePlayer: (r: RemotePlayerState) => boolean;
  computePvpDamage: (dmg: number, attackerClass: string, defenderClass: string) => number;
  sendPlayerDamageToRemote: (id: string, dmg: number) => void;
  selectedClassId: string;
}

export function updateBullets(ctx: IProjectilesContext, dt: number): void {
  for (let i = ctx.bullets.length - 1; i >= 0; i -= 1) {
    const bullet = ctx.bullets[i];
    const previous = bullet.mesh.position.clone();
    bullet.life -= dt;
    bullet.mesh.position.addScaledVector(bullet.velocity, dt);
    const current = bullet.mesh.position;

    let remove = bullet.life <= 0;
    if (Math.abs(current.x) > 120 || Math.abs(current.z) > 120) remove = true;

    for (let o = 0; o < ctx.obstacles.length && !remove; o += 1) {
      const obstacle = ctx.obstacles[o];
      obstacle.mesh.getWorldPosition(ctx.tempC);
      if (ctx.segmentHitsCircle(previous, current, ctx.tempC, obstacle.radius + 0.22)) {
        createVfxBurst(ctx.scene, ctx.vfx, current, '#ffb784', 0.28, 7);
        remove = true;
      }
    }

    for (let j = ctx.enemies.length - 1; j >= 0 && !remove; j -= 1) {
      const enemy = ctx.enemies[j];
      if (!ctx.segmentHitsCircle(previous, current, enemy.mesh.position, enemy.radius + bullet.radius)) continue;

      enemy.hp -= bullet.damage;
      enemy.stunTimer = Math.max(enemy.stunTimer, bullet.stun);
      createVfxBurst(ctx.scene, ctx.vfx, current, bullet.hitColor, 0.4, 12);

      if (bullet.splashRadius > 0.05) {
        createVfxRing(ctx.scene, ctx.vfx, current, bullet.hitColor, bullet.splashRadius * 0.55);
        for (let k = ctx.enemies.length - 1; k >= 0; k -= 1) {
          if (k === j) continue;
          const secondary = ctx.enemies[k];
          const distance = secondary.mesh.position.distanceTo(current);
          if (distance > bullet.splashRadius) continue;
          const falloff = 1 - distance / Math.max(0.001, bullet.splashRadius);
          secondary.hp -= bullet.damage * (0.35 + falloff * 0.45);
          secondary.stunTimer = Math.max(secondary.stunTimer, bullet.stun * 0.7);
          if (secondary.hp <= 0) ctx.removeEnemy(k);
        }
      }

      if (bullet.healOnHit > 0) {
        ctx.player.hp = clamp(ctx.player.hp + bullet.healOnHit, 0, ctx.player.maxHp);
      }
      if (bullet.pierce > 0) bullet.pierce -= 1;
      else remove = true;
      if (enemy.hp <= 0) ctx.removeEnemy(j);
    }

    if (!remove) {
      for (const remote of ctx.remotePlayers.values()) {
        if (!ctx.canDamageRemotePlayer(remote)) continue;
        if (!ctx.segmentHitsCircle(previous, current, remote.mesh.position, 0.82 + bullet.radius)) continue;
        const damage = ctx.computePvpDamage(bullet.damage, ctx.selectedClassId, remote.classId);
        ctx.sendPlayerDamageToRemote(remote.id, damage);
        createVfxBurst(ctx.scene, ctx.vfx, current, bullet.hitColor, 0.35, 10);
        if (bullet.healOnHit > 0) {
          ctx.player.hp = clamp(ctx.player.hp + bullet.healOnHit * 0.75, 0, ctx.player.maxHp);
        }
        if (bullet.pierce > 0) {
          bullet.pierce -= 1;
          continue;
        }
        remove = true;
        break;
      }
    }

    if (remove) {
      ctx.scene.remove(bullet.mesh);
      ctx.bullets.splice(i, 1);
    }
  }
}

export function updateEnemyProjectiles(
  ctx: IProjectilesContext,
  dt: number,
  explodeEnemyProjectile: (p: EnemyProjectileState) => void,
  removeEnemyProjectile: (i: number) => void
): void {
  for (let i = ctx.enemyProjectiles.length - 1; i >= 0; i -= 1) {
    const projectile = ctx.enemyProjectiles[i];
    const previous = projectile.mesh.position.clone();
    projectile.life -= dt;
    projectile.mesh.position.addScaledVector(projectile.velocity, dt);
    const current = projectile.mesh.position;

    let remove = projectile.life <= 0;
    if (Math.abs(current.x) > 120 || Math.abs(current.z) > 120) remove = true;

    for (let o = 0; o < ctx.obstacles.length && !remove; o += 1) {
      const obstacle = ctx.obstacles[o];
      obstacle.mesh.getWorldPosition(ctx.tempC);
      if (ctx.segmentHitsCircle(previous, current, ctx.tempC, obstacle.radius + 0.24)) {
        explodeEnemyProjectile(projectile);
        remove = true;
      }
    }

    if (!remove && ctx.segmentHitsCircle(previous, current, ctx.player.mesh.position, projectile.hitRadius)) {
      explodeEnemyProjectile(projectile);
      remove = true;
    }

    if (remove) removeEnemyProjectile(i);
  }
}

export function explodeEnemyProjectile(ctx: IProjectilesContext, projectile: EnemyProjectileState): void {
  const distance = projectile.mesh.position.distanceTo(ctx.player.mesh.position);
  if (distance <= projectile.splashRadius) {
    const falloff = 1 - distance / Math.max(0.001, projectile.splashRadius);
    ctx.damagePlayer(projectile.damage * (0.55 + falloff * 0.45));
  }
  createVfxBurst(ctx.scene, ctx.vfx, projectile.mesh.position, '#ff4500', 0.6, 15);
  createVfxRing(ctx.scene, ctx.vfx, projectile.mesh.position, '#ff884d', projectile.splashRadius * 0.75);
}

export function removeEnemyProjectile(ctx: IProjectilesContext, index: number): void {
  const projectile = ctx.enemyProjectiles[index];
  if (!projectile) return;
  ctx.scene.remove(projectile.mesh);
  ctx.enemyProjectiles.splice(index, 1);
}

export function spawnEnemyProjectile(
  ctx: IProjectilesContext,
  enemy: EnemyState,
  speed: number,
  damage: number,
  sideBias = 0,
  hitRadius = 0.95,
  splashRadius = 0.95
): void {
  const dir = ctx.tempB.copy(ctx.player.mesh.position).sub(enemy.mesh.position).setY(0);
  if (dir.lengthSq() < 0.0001) dir.set(0, 0, -1);
  else dir.normalize();

  if (Math.abs(sideBias) > 0.001) {
    const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(sideBias);
    dir.add(side).normalize();
  }

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#ffbd86', emissive: '#ff7b56', emissiveIntensity: 1.55 })
  );
  mesh.castShadow = true;
  mesh.position.copy(enemy.mesh.position).setY(enemy.isBoss ? 1.8 : 1.25).addScaledVector(dir, enemy.radius + 0.35);
  ctx.scene.add(mesh);

  ctx.enemyProjectiles.push({
    mesh,
    velocity: dir.multiplyScalar(speed),
    damage,
    life: 2.1,
    hitRadius,
    splashRadius
  });
}
