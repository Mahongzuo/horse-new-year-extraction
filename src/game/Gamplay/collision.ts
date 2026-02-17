import * as THREE from 'three';
import { clamp } from './math-utils';
import type { ObstacleState } from './types';

/**
 * 解决角色与静态障碍物的碰撞
 */
export function resolveObstacleCollision(
  position: THREE.Vector3,
  obstacles: ObstacleState[],
  actorRadius: number,
  tempA: THREE.Vector3,
  tempC: THREE.Vector3
): void {
  for (const obstacle of obstacles) {
    obstacle.mesh.getWorldPosition(tempC);
    tempA.copy(position).sub(tempC).setY(0);
    const distSq = tempA.lengthSq();
    const minDist = obstacle.radius + actorRadius;
    if (distSq <= 0.000001 || distSq >= minDist * minDist) {
      continue;
    }

    const distance = Math.sqrt(distSq);
    tempA.multiplyScalar(1 / distance);
    position.copy(tempC).addScaledVector(tempA, minDist);
  }
}

/**
 * 检查位置是否被障碍物阻挡
 */
export function isBlockedByObstacle(
  position: THREE.Vector3,
  obstacles: ObstacleState[],
  padding: number,
  tempA: THREE.Vector3,
  tempC: THREE.Vector3
): boolean {
  for (const obstacle of obstacles) {
    obstacle.mesh.getWorldPosition(tempC);
    tempA.copy(position).sub(tempC).setY(0);
    const minDist = obstacle.radius + padding;
    if (tempA.lengthSq() < minDist * minDist) {
      return true;
    }
  }
  return false;
}

/**
 * 解决两个动态物体之间的碰撞
 */
export function resolveDynamicCollision(
  position: THREE.Vector3,
  actorRadius: number,
  blockerPosition: THREE.Vector3,
  blockerRadius: number,
  pushScale: number,
  tempA: THREE.Vector3
): void {
  tempA.copy(position).sub(blockerPosition).setY(0);
  const distSq = tempA.lengthSq();
  const minDist = actorRadius + blockerRadius;
  if (distSq <= 0.000001 || distSq >= minDist * minDist) {
    return;
  }

  const distance = Math.sqrt(distSq);
  tempA.multiplyScalar(1 / distance);
  position.addScaledVector(tempA, (minDist - distance) * pushScale);
}

/**
 * 计算点到线段的距离平方
 */
export function segmentPointDistanceSq(
  start: THREE.Vector3,
  end: THREE.Vector3,
  point: THREE.Vector3,
  tempA: THREE.Vector3,
  tempB: THREE.Vector3,
  tempD: THREE.Vector3
): number {
  tempA.copy(end).sub(start).setY(0);
  tempB.copy(point).sub(start).setY(0);
  const denom = tempA.lengthSq();
  const t = denom > 0.000001 ? clamp(tempB.dot(tempA) / denom, 0, 1) : 0;
  tempD.copy(start).addScaledVector(tempA, t).sub(point).setY(0);
  return tempD.lengthSq();
}

/**
 * 判断线段是否与圆相交
 */
export function segmentHitsCircle(
  start: THREE.Vector3,
  end: THREE.Vector3,
  center: THREE.Vector3,
  radius: number,
  tempA: THREE.Vector3,
  tempB: THREE.Vector3,
  tempD: THREE.Vector3
): boolean {
  return segmentPointDistanceSq(start, end, center, tempA, tempB, tempD) <= radius * radius;
}
