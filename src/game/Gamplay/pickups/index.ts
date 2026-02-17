import type * as THREE from 'three';
import type { PickupState } from '../types';

export interface IUpdatePickupsContext {
  pickups: PickupState[];
  playerPosition: THREE.Vector3;
  fogVisibleRadius: number;
  elapsed: number;
  applyPickup: (pickup: PickupState) => void;
}

export function updatePickups(ctx: IUpdatePickupsContext, dt: number): void {
  const pPos = ctx.playerPosition;
  for (const pickup of ctx.pickups) {
    if (pickup.collected) continue;

    const dist = pickup.mesh.position.distanceTo(pPos);
    if (dist < 1.8) {
      pickup.collected = true;
      pickup.mesh.visible = false;
      ctx.applyPickup(pickup);
      continue;
    }

    if (ctx.fogVisibleRadius > 0) {
      pickup.mesh.visible = dist < ctx.fogVisibleRadius;
    }

    pickup.mesh.rotation.y += dt * 1.4;
    pickup.mesh.position.y += Math.sin(ctx.elapsed * 3.2 + pickup.value) * dt * 0.2;
  }
}
