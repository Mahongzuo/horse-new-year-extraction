import * as THREE from 'three';
import { clamp } from './math-utils';
import type { HealthBarState } from './types';

/**
 * 创建血条 UI 元素
 */
export function createHealthBar(
  color: string,
  width: number,
  height: number,
  offsetY: number,
  healthBarLayer: HTMLDivElement
): HealthBarState {
  const root = document.createElement('div');
  root.className = 'actor-healthbar';
  const innerWidth = Math.max(22, Math.round(width * 58));
  const pixelHeight = Math.max(5, Math.round(height * 40));
  root.style.width = `${innerWidth + 2}px`;
  root.style.height = `${pixelHeight}px`;

  const fill = document.createElement('div');
  fill.className = 'actor-healthbar-fill';
  fill.style.background = color;
  fill.style.width = `${innerWidth}px`;
  root.append(fill);
  healthBarLayer.append(root);
  return { root, fill, innerWidth, offsetY };
}

/**
 * 更新血条显示
 */
export function updateHealthBar(bar: HealthBarState, hp: number, maxHp: number): void {
  const ratio = maxHp > 0 ? clamp(hp / maxHp, 0, 1) : 0;
  bar.root.style.display = ratio > 0.001 ? 'block' : 'none';
  bar.fill.style.width = `${Math.max(2, Math.round(bar.innerWidth * ratio))}px`;
  if (ratio > 0.62) {
    bar.fill.style.background = '#8dff88';
  } else if (ratio > 0.32) {
    bar.fill.style.background = '#ffd46b';
  } else {
    bar.fill.style.background = '#ff7f74';
  }
}

/**
 * 销毁血条
 */
export function destroyHealthBar(bar: HealthBarState): void {
  bar.root.remove();
}

/**
 * 将血条定位到屏幕坐标（跟随 3D 世界位置）
 */
export function updateHealthBarScreenPosition(
  bar: HealthBarState,
  worldPosition: THREE.Vector3,
  visible: boolean,
  camera: THREE.Camera,
  canvas: HTMLCanvasElement,
  tempVec: THREE.Vector3
): void {
  if (!visible) {
    bar.root.style.display = 'none';
    return;
  }

  tempVec.copy(worldPosition);
  tempVec.y += bar.offsetY;
  tempVec.project(camera);
  if (tempVec.z < -1 || tempVec.z > 1) {
    bar.root.style.display = 'none';
    return;
  }

  const rect = canvas.getBoundingClientRect();
  const x = (tempVec.x * 0.5 + 0.5) * rect.width;
  const y = (-tempVec.y * 0.5 + 0.5) * rect.height;
  bar.root.style.display = 'block';
  bar.root.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
}

export interface IActorHealthBarsContext {
  player: { healthBar: HealthBarState; hp: number; maxHp: number; mesh: THREE.Object3D };
  enemies: Array<{ healthBar: HealthBarState; hp: number; maxHp: number; mesh: THREE.Object3D }>;
  remotePlayers: Map<string, { healthBar: HealthBarState; hp: number; maxHp: number; mesh: THREE.Object3D; alive: boolean }>;
  camera: THREE.Camera;
  canvas: HTMLCanvasElement;
  tempVec: THREE.Vector3;
  state: string;
  livesLeft: number;
}

export function updateActorHealthBars(ctx: IActorHealthBarsContext): void {
  updateHealthBar(ctx.player.healthBar, ctx.player.hp, ctx.player.maxHp);
  updateHealthBarScreenPosition(
    ctx.player.healthBar,
    ctx.player.mesh.position,
    ctx.player.hp > 0 && ctx.livesLeft > 0 && ctx.player.mesh.visible && ctx.state === 'running',
    ctx.camera,
    ctx.canvas,
    ctx.tempVec
  );

  for (const enemy of ctx.enemies) {
    updateHealthBar(enemy.healthBar, enemy.hp, enemy.maxHp);
    updateHealthBarScreenPosition(enemy.healthBar, enemy.mesh.position, enemy.mesh.visible && enemy.hp > 0, ctx.camera, ctx.canvas, ctx.tempVec);
  }

  for (const remote of ctx.remotePlayers.values()) {
    updateHealthBar(remote.healthBar, remote.hp, remote.maxHp);
    updateHealthBarScreenPosition(remote.healthBar, remote.mesh.position, remote.mesh.visible && remote.alive, ctx.camera, ctx.canvas, ctx.tempVec);
  }
}
