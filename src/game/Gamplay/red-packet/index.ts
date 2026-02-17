import * as THREE from 'three';
import { createRedPacketModel } from '../models';
import type { RedPacketState } from '../types';

export function spawnRedPacketAmountFx(amount: number, fxLayer: HTMLElement): void {
  const node = document.createElement('span');
  node.className = 'redpacket-fx-item';
  node.textContent = `+${amount}`;
  node.style.left = `${45 + Math.random() * 10}%`;
  node.style.top = `${56 + Math.random() * 10}%`;
  fxLayer.append(node);
  window.setTimeout(() => node.remove(), 1000);
}

export interface IUpdateRedPacketsContext {
  redPackets: RedPacketState[];
  scene: THREE.Scene;
  playerPosition: THREE.Vector3;
  fogVisibleRadius: number;
  redPacketDropTimer: number;
  redPacketDropInterval: number;
  redPacketDropBatch: number;
  redPacketLifetime: number;
  elapsed: number;
  currentLevel: { mapSize: number } | null;
  state: string;
  pickWorldRandom: <T>(arr: T[]) => T;
  redPacketValues: readonly number[];
  randomPosition: (mapSize: number, margin: number) => THREE.Vector3;
  collectRedPacket: (packet: RedPacketState) => void;
}

export function updateRedPackets(ctx: IUpdateRedPacketsContext, dt: number): { redPacketDropTimer: number } {
  if (!ctx.currentLevel || ctx.state !== 'running') {
    return { redPacketDropTimer: ctx.redPacketDropTimer };
  }

  let redPacketDropTimer = ctx.redPacketDropTimer - dt;
  while (redPacketDropTimer <= 0) {
    redPacketDropTimer += ctx.redPacketDropInterval;
    for (let i = 0; i < ctx.redPacketDropBatch; i += 1) {
      const amount = ctx.pickWorldRandom([...ctx.redPacketValues]);
      const mesh = createRedPacketModel(amount);
      mesh.position.copy(ctx.randomPosition(ctx.currentLevel.mapSize, 2.6)).setY(0.72);
      ctx.scene.add(mesh);
      ctx.redPackets.push({
        mesh,
        amount,
        collected: false,
        life: ctx.redPacketLifetime
      });
    }
  }

  const pPos = ctx.playerPosition;
  for (const packet of ctx.redPackets) {
    if (packet.collected) continue;

    packet.life -= dt;
    if (packet.life <= 0) {
      packet.collected = true;
      ctx.scene.remove(packet.mesh);
      continue;
    }

    const dist = packet.mesh.position.distanceTo(pPos);
    if (dist < 1.8) {
      ctx.collectRedPacket(packet);
      continue;
    }

    packet.mesh.visible = dist < ctx.fogVisibleRadius;
    packet.mesh.rotation.y += dt * 2.1;
    packet.mesh.position.y += Math.sin(ctx.elapsed * 4.4 + packet.amount) * dt * 0.18;
  }

  return { redPacketDropTimer };
}
