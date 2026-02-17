import * as THREE from 'three';
import { clamp } from '../math-utils';
import { CULTIVATION_STAGES } from '../constants';
import { createVfxBurst, createVfxRing } from '../vfx';
import type { SummonState, BombState, EnemyState, PlayerState, VfxState } from '../types';
import type { ClassCombatStyle } from '../types';

export interface ITacticalContext {
  scene: THREE.Scene;
  vfx: VfxState[];
  player: PlayerState;
  summons: SummonState[];
  bombs: BombState[];
  enemies: EnemyState[];
  elapsed: number;
  tempA: THREE.Vector3;
  getClassCombatStyle: () => ClassCombatStyle;
  getCultivationCombatStage: () => number;
  removeEnemy: (index: number) => void;
  showBanner: (msg: string, duration: number) => void;
}

export function spawnSummonCompanion(ctx: ITacticalContext): void {
  const combat = ctx.getClassCombatStyle();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 10, 10),
    new THREE.MeshStandardMaterial({ color: combat.skillColor, emissive: combat.projectileEmissive, emissiveIntensity: 1.2 })
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.05, 8, 24),
    new THREE.MeshStandardMaterial({ color: combat.hitColor, emissive: combat.skillColor, emissiveIntensity: 0.9 })
  );
  ring.rotation.x = Math.PI / 2;
  const mesh = new THREE.Group();
  mesh.add(body, ring);
  mesh.position.copy(ctx.player.mesh.position).setY(1.4);
  ctx.scene.add(mesh);
  ctx.summons.push({ mesh, life: 18, fireCooldown: 0.35 });

  ctx.showBanner('纸马护卫已出阵，自动追击敌人！', 1500);
  createVfxBurst(ctx.scene, ctx.vfx, mesh.position, combat.skillColor, 0.5, 10);
}

export function placeBomb(ctx: ITacticalContext): void {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#ff824d', emissive: '#ff3f0f', emissiveIntensity: 1.2 })
  );
  mesh.position.copy(ctx.player.mesh.position).setY(0.42);
  ctx.scene.add(mesh);

  const damage = 95 + CULTIVATION_STAGES[ctx.getCultivationCombatStage()].damageBonus;
  ctx.bombs.push({ mesh, timer: 2, damage, radius: 4.2 });
  ctx.showBanner('爆竹地雷已部署，2 秒后引爆！', 1300);
}

export function castPulseTactic(ctx: ITacticalContext): void {
  const combat = ctx.getClassCombatStyle();
  const radius = 5.2;
  ctx.player.hp = clamp(ctx.player.hp + 26, 0, ctx.player.maxHp);
  createVfxRing(ctx.scene, ctx.vfx, ctx.player.mesh.position, combat.skillColor, radius * 0.42);

  for (let i = ctx.enemies.length - 1; i >= 0; i -= 1) {
    const enemy = ctx.enemies[i];
    const distance = enemy.mesh.position.distanceTo(ctx.player.mesh.position);
    if (distance > radius) {
      continue;
    }

    const falloff = 1 - distance / radius;
    enemy.hp -= (28 + CULTIVATION_STAGES[ctx.getCultivationCombatStage()].damageBonus * 0.8) * (0.5 + falloff * 0.5);
    enemy.stunTimer = Math.max(enemy.stunTimer, 0.45);

    ctx.tempA.copy(enemy.mesh.position).sub(ctx.player.mesh.position).setY(0);
    if (ctx.tempA.lengthSq() > 0.0001) {
      ctx.tempA.normalize();
      enemy.mesh.position.addScaledVector(ctx.tempA, 1.05 + falloff * 0.8);
    }

    if (enemy.hp <= 0) {
      ctx.removeEnemy(i);
    }
  }

  ctx.showBanner('回春踏云：疗伤并震退周围敌人！', 1450);
}

export function updateSummonsAndBombs(ctx: ITacticalContext, dt: number): void {
  for (let i = ctx.summons.length - 1; i >= 0; i -= 1) {
    const summon = ctx.summons[i];
    summon.life -= dt;
    summon.fireCooldown -= dt;

    const angle = ctx.elapsed * 1.6 + i * (Math.PI * 2 / Math.max(1, ctx.summons.length));
    const target = ctx.tempA
      .copy(ctx.player.mesh.position)
      .add(new THREE.Vector3(Math.cos(angle) * 1.8, 1.15 + Math.sin(ctx.elapsed * 4 + i) * 0.12, Math.sin(angle) * 1.8));
    summon.mesh.position.lerp(target, clamp(dt * 6, 0, 1));
    summon.mesh.rotation.y += dt * 5;

    if (summon.fireCooldown <= 0) {
      let targetIndex = -1;
      let bestDist = 12;
      for (let j = 0; j < ctx.enemies.length; j += 1) {
        const dist = summon.mesh.position.distanceTo(ctx.enemies[j].mesh.position);
        if (dist < bestDist) {
          bestDist = dist;
          targetIndex = j;
        }
      }

      if (targetIndex >= 0) {
        const enemy = ctx.enemies[targetIndex];
        enemy.hp -= 14 + CULTIVATION_STAGES[ctx.getCultivationCombatStage()].damageBonus * 0.45;
        enemy.stunTimer = Math.max(enemy.stunTimer, 0.12);
        createVfxBurst(ctx.scene, ctx.vfx, enemy.mesh.position, ctx.getClassCombatStyle().hitColor, 0.28, 6);
        if (enemy.hp <= 0) {
          ctx.removeEnemy(targetIndex);
        }
      }

      summon.fireCooldown = 0.55;
    }

    if (summon.life <= 0) {
      ctx.scene.remove(summon.mesh);
      ctx.summons.splice(i, 1);
    }
  }

  for (let i = ctx.bombs.length - 1; i >= 0; i -= 1) {
    const bomb = ctx.bombs[i];
    bomb.timer -= dt;
    bomb.mesh.rotation.y += dt * 4;
    bomb.mesh.scale.setScalar(1 + Math.sin(ctx.elapsed * 20 + i) * 0.06);

    if (bomb.timer <= 0) {
      explodeBomb(ctx, i);
    }
  }
}

export function explodeBomb(ctx: ITacticalContext, index: number): void {
  const bomb = ctx.bombs[index];
  if (!bomb) {
    return;
  }

  createVfxBurst(ctx.scene, ctx.vfx, bomb.mesh.position, '#ff6b2f', 0.75, 24);
  createVfxRing(ctx.scene, ctx.vfx, bomb.mesh.position, '#ffc17f', bomb.radius * 0.55);

  for (let i = ctx.enemies.length - 1; i >= 0; i -= 1) {
    const enemy = ctx.enemies[i];
    const distance = enemy.mesh.position.distanceTo(bomb.mesh.position);
    if (distance > bomb.radius) {
      continue;
    }
    const falloff = 1 - distance / bomb.radius;
    enemy.hp -= bomb.damage * (0.55 + falloff * 0.45);
    enemy.stunTimer = Math.max(enemy.stunTimer, 0.7);
    if (enemy.hp <= 0) {
      ctx.removeEnemy(i);
    }
  }

  ctx.scene.remove(bomb.mesh);
  ctx.bombs.splice(index, 1);
}
