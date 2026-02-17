import * as THREE from 'three';
import { clamp } from '../math-utils';
import type { SanctuaryState, PlayerState } from '../types';
import type { LevelConfig } from '../../data';

export interface ISanctuaryContext {
  sanctuary: SanctuaryState;
  scene: THREE.Scene;
  currentLevel: LevelConfig | null;
  player: PlayerState;
  elapsed: number;
  sanctuaryDuration: number;
  sanctuarySpawnInterval: number;
  showBanner: (msg: string, duration: number) => void;
  randomPosition: (mapSize: number, margin: number) => THREE.Vector3;
  isBlockedByObstacle: (pos: THREE.Vector3, radius: number) => boolean;
  backpackOpen: boolean;
  syncBackpackStatus: () => void;
}

export function isInsideSanctuary(ctx: ISanctuaryContext, position?: THREE.Vector3): boolean {
  const pos = position ?? ctx.player.mesh.position;
  return ctx.sanctuary.group !== null
    && ctx.sanctuary.life > 0
    && pos.distanceToSquared(ctx.sanctuary.position) <= ctx.sanctuary.radius * ctx.sanctuary.radius;
}

export function clearSanctuary(ctx: ISanctuaryContext, resetSpawnTimer = false): void {
  if (ctx.sanctuary.group) {
    ctx.scene.remove(ctx.sanctuary.group);
  }
  ctx.sanctuary.group = null;
  ctx.sanctuary.ring = null;
  ctx.sanctuary.aura = null;
  ctx.sanctuary.life = 0;
  if (resetSpawnTimer) {
    ctx.sanctuary.spawnTimer = ctx.sanctuarySpawnInterval;
  }
}

export function spawnSanctuary(ctx: ISanctuaryContext): void {
  const level = ctx.currentLevel;
  if (!level) {
    return;
  }

  clearSanctuary(ctx, false);

  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(ctx.sanctuary.radius, 0.18, 14, 64),
    new THREE.MeshStandardMaterial({ color: '#9fe8ff', emissive: '#57cfff', emissiveIntensity: 1.2, transparent: true, opacity: 0.82 })
  );
  ring.rotation.x = Math.PI / 2;

  const aura = new THREE.Mesh(
    new THREE.CircleGeometry(ctx.sanctuary.radius * 0.96, 40),
    new THREE.MeshStandardMaterial({
      color: '#9af7ff',
      emissive: '#7ce9f6',
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.35,
      depthWrite: false
    })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.05;

  group.add(ring, aura);

  let spawnPos = ctx.randomPosition(level.mapSize, 7);
  for (let i = 0; i < 20; i += 1) {
    const candidate = ctx.randomPosition(level.mapSize, 7);
    if (!ctx.isBlockedByObstacle(candidate, ctx.sanctuary.radius * 0.55)) {
      spawnPos = candidate;
      break;
    }
  }
  group.position.copy(spawnPos);

  ctx.scene.add(group);
  ctx.sanctuary.group = group;
  ctx.sanctuary.ring = ring;
  ctx.sanctuary.aura = aura;
  ctx.sanctuary.position.copy(spawnPos);
  ctx.sanctuary.life = ctx.sanctuaryDuration;
  ctx.sanctuary.spawnTimer = ctx.sanctuarySpawnInterval;

  ctx.showBanner('庇护区出现：圈内免疫伤害并可安全使用背包！', 2200);
}

export function updateSanctuary(ctx: ISanctuaryContext, dt: number): void {
  if (!ctx.currentLevel) {
    return;
  }

  ctx.sanctuary.spawnTimer = Math.max(0, ctx.sanctuary.spawnTimer - dt);
  if (ctx.sanctuary.spawnTimer <= 0) {
    spawnSanctuary(ctx);
  }

  if (!ctx.sanctuary.group) {
    if (ctx.backpackOpen) {
      ctx.syncBackpackStatus();
    }
    return;
  }

  ctx.sanctuary.life -= dt;

  if (ctx.sanctuary.ring) {
    ctx.sanctuary.ring.rotation.z += dt * 1.35;
    ctx.sanctuary.ring.position.y = 0.12 + Math.sin(ctx.elapsed * 2.8) * 0.05;
  }
  if (ctx.sanctuary.aura) {
    const auraMat = ctx.sanctuary.aura.material as THREE.MeshStandardMaterial;
    auraMat.opacity = 0.3 + Math.sin(ctx.elapsed * 3.7) * 0.08;
  }

  if (isInsideSanctuary(ctx)) {
    ctx.player.invulnerability = Math.max(ctx.player.invulnerability, 0.28);
    ctx.player.hp = clamp(ctx.player.hp + dt * 8, 0, ctx.player.maxHp);
    ctx.player.qi = clamp(ctx.player.qi + dt * 16, 0, 100);
    ctx.player.shield = Math.min(160, ctx.player.shield + dt * 4.8);
  }

  if (ctx.sanctuary.life <= 0) {
    ctx.showBanner('庇护区已消散，注意走位。', 1200);
    clearSanctuary(ctx, false);
  }

  if (ctx.backpackOpen) {
    ctx.syncBackpackStatus();
  }
}
