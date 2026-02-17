/**
 * 配置关卡区域 - 东南西北中五区，迷雾与主题
 */
import * as THREE from 'three';
import { LEVEL_REGION_THEMES } from '../constants';
import type { LevelConfig } from '../../data';
import type { RegionState } from '../types';
import type { RegionSkillFlavor } from '../types';

export interface IRegionConfigContext {
  scene: THREE.Scene;
  levelRegions: RegionState[];
  worldObjects: THREE.Object3D[];
  currentLevelIndex: number;
}

export function configureLevelRegions(ctx: IRegionConfigContext, level: LevelConfig): void {
  const theme = LEVEL_REGION_THEMES[ctx.currentLevelIndex % LEVEL_REGION_THEMES.length];
  const stageScale = 1 + ctx.currentLevelIndex * 0.07;
  const definitions: Array<{
    zone: RegionState['zone'];
    name: string;
    difficulty: number;
    hpScale: number;
    damageScale: number;
    speedScale: number;
    skillCooldownScale: number;
    skillPowerScale: number;
    cultivationScale: number;
    scoreScale: number;
    lootQualityRange: [number, number];
    spawnWeight: number;
    skillFlavor: RegionSkillFlavor;
    tint: string;
  }> = [
    { zone: 'ne', name: theme[0], difficulty: 0.92 * stageScale, hpScale: 0.92, damageScale: 0.9, speedScale: 1.04, skillCooldownScale: 1.05, skillPowerScale: 0.9, cultivationScale: 0.86, scoreScale: 0.88, lootQualityRange: [1, 4], spawnWeight: 1.35, skillFlavor: 'normal', tint: '#f7b267' },
    { zone: 'nw', name: theme[1], difficulty: 1.05 * stageScale, hpScale: 1, damageScale: 1, speedScale: 1, skillCooldownScale: 0.95, skillPowerScale: 1.05, cultivationScale: 1, scoreScale: 1, lootQualityRange: [2, 6], spawnWeight: 1.1, skillFlavor: 'arc', tint: '#8ecae6' },
    { zone: 'sw', name: theme[2], difficulty: 1.2 * stageScale, hpScale: 1.14, damageScale: 1.12, speedScale: 0.96, skillCooldownScale: 0.9, skillPowerScale: 1.18, cultivationScale: 1.2, scoreScale: 1.2, lootQualityRange: [4, 8], spawnWeight: 0.95, skillFlavor: 'burst', tint: '#d98fe7' },
    { zone: 'se', name: theme[3], difficulty: 1.32 * stageScale, hpScale: 1.22, damageScale: 1.2, speedScale: 1.08, skillCooldownScale: 0.86, skillPowerScale: 1.24, cultivationScale: 1.36, scoreScale: 1.38, lootQualityRange: [5, 9], spawnWeight: 0.82, skillFlavor: 'rush', tint: '#ff8fab' },
    { zone: 'core', name: theme[4], difficulty: 1.58 * stageScale, hpScale: 1.4, damageScale: 1.36, speedScale: 1.12, skillCooldownScale: 0.78, skillPowerScale: 1.5, cultivationScale: 1.8, scoreScale: 1.75, lootQualityRange: [7, 10], spawnWeight: 0.56, skillFlavor: 'guard', tint: '#ffd166' }
  ];

  ctx.levelRegions.length = 0;
  ctx.levelRegions.push(
    ...definitions.map((item, index) => ({
      id: index,
      ...item,
      discovered: false,
      fogOpacity: 0.84
    }))
  );

  const quarterOffset = level.mapSize * 0.25;
  const quarterSize = level.mapSize * 0.5;
  const coreRadius = level.mapSize * 0.22;

  for (const region of ctx.levelRegions) {
    if (region.zone === 'core') {
      const accent = new THREE.Mesh(
        new THREE.CircleGeometry(coreRadius, 48),
        new THREE.MeshStandardMaterial({
          color: region.tint,
          emissive: region.tint,
          emissiveIntensity: 0.08,
          transparent: true,
          opacity: 0.06,
          depthWrite: false
        })
      );
      accent.rotation.x = -Math.PI / 2;
      accent.position.set(0, 0.025, 0);
      ctx.scene.add(accent);
      ctx.worldObjects.push(accent);

      const fog = new THREE.Mesh(
        new THREE.CircleGeometry(coreRadius * 1.08, 48),
        new THREE.MeshStandardMaterial({
          color: '#170605',
          emissive: '#040101',
          emissiveIntensity: 0.24,
          transparent: true,
          opacity: region.fogOpacity,
          depthWrite: false
        })
      );
      fog.rotation.x = -Math.PI / 2;
      fog.position.set(0, 0.032, 0);
      ctx.scene.add(fog);
      ctx.worldObjects.push(fog);
      region.fogMesh = fog;
      continue;
    }

    const zoneCenter = new THREE.Vector3(
      region.zone === 'ne' || region.zone === 'se' ? quarterOffset : -quarterOffset,
      0,
      region.zone === 'ne' || region.zone === 'nw' ? quarterOffset : -quarterOffset
    );

    const accent = new THREE.Mesh(
      new THREE.PlaneGeometry(quarterSize, quarterSize),
      new THREE.MeshStandardMaterial({
        color: region.tint,
        emissive: region.tint,
        emissiveIntensity: 0.05,
        transparent: true,
        opacity: 0.045,
        depthWrite: false
      })
    );
    accent.rotation.x = -Math.PI / 2;
    accent.position.copy(zoneCenter).setY(0.02);
    ctx.scene.add(accent);
    ctx.worldObjects.push(accent);

    const fog = new THREE.Mesh(
      new THREE.PlaneGeometry(quarterSize * 1.04, quarterSize * 1.04),
      new THREE.MeshStandardMaterial({
        color: '#170605',
        emissive: '#040101',
        emissiveIntensity: 0.24,
        transparent: true,
        opacity: region.fogOpacity,
        depthWrite: false
      })
    );
    fog.rotation.x = -Math.PI / 2;
    fog.position.copy(zoneCenter).setY(0.032);
    ctx.scene.add(fog);
    ctx.worldObjects.push(fog);
    region.fogMesh = fog;
  }
}
