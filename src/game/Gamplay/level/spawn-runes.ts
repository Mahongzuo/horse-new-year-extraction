import * as THREE from 'three';
import type { LevelConfig } from '../../data';
import type { RuneState } from '../types';

export interface ISpawnRunesContext {
  scene: THREE.Scene;
  runes: RuneState[];
}

export function spawnRunes(ctx: ISpawnRunesContext, level: LevelConfig): void {
  for (let i = 0; i < 3; i += 1) {
    const angle = (Math.PI * 2 * i) / 3;
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 2.3, 6),
      new THREE.MeshStandardMaterial({ color: '#d9af67', emissive: '#7a5a2c', emissiveIntensity: 0.7 })
    );
    mesh.position.set(Math.cos(angle) * (level.mapSize * 0.22), 1.2, Math.sin(angle) * (level.mapSize * 0.22));
    mesh.castShadow = true;
    ctx.scene.add(mesh);
    ctx.runes.push({ mesh, activated: false });
  }
}
