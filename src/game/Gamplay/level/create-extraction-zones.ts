/**
 * 创建撤离点区域
 */
import * as THREE from 'three';
import type { LevelConfig } from '../../data';
import type { ExtractionZone } from '../types';

export interface IExtractionZoneContext {
  scene: THREE.Scene;
  extractionZones: ExtractionZone[];
}

export function createExtractionZones(ctx: IExtractionZoneContext, level: LevelConfig): void {
  const half = level.mapSize / 2 - 4.5;
  const points = [
    new THREE.Vector3(half, 0, half),
    new THREE.Vector3(-half, 0, half),
    new THREE.Vector3(half, 0, -half)
  ];

  for (const point of points) {
    const group = new THREE.Group();
    group.position.copy(point);
    group.visible = false;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.7, 0.14, 12, 40),
      new THREE.MeshStandardMaterial({ color: '#856952', emissive: '#654734', emissiveIntensity: 0.6 })
    );
    ring.rotation.x = Math.PI / 2;

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 2.4, 10),
      new THREE.MeshStandardMaterial({
        color: '#ffd89e',
        emissive: '#ff9e4d',
        emissiveIntensity: 1.6,
        transparent: true,
        opacity: 0.7
      })
    );
    beacon.position.y = 1.35;

    group.add(ring, beacon);
    ctx.scene.add(group);
    ctx.extractionZones.push({ group, ring, beacon, position: point.clone() });
  }
}
