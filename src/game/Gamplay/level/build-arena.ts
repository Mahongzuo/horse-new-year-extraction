/**
 * 关卡场景构建 - 地面、墙壁、障碍物、地标
 */
import * as THREE from 'three';
import type { LevelConfig } from '../../data';
import type { ILevelBuildContext } from './types';
import { createLevelObstacle, createHorseStatue } from './create-obstacle';

export function buildArena(ctx: ILevelBuildContext, level: LevelConfig): void {
  const half = level.mapSize / 2;

  const groundRoughness = level.id === 2 ? 0.24 : level.id === 4 ? 0.38 : 0.56;
  const groundMetalness = level.id === 2 ? 0.44 : level.id === 5 ? 0.34 : 0.24;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(level.mapSize, level.mapSize),
    new THREE.MeshStandardMaterial({
      color: level.palette.ground,
      roughness: groundRoughness,
      metalness: groundMetalness,
      emissive: level.palette.accent,
      emissiveIntensity: 0.07
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ctx.scene.add(ground);
  ctx.worldObjects.push(ground);

  const wallColor = level.id === 2 ? '#6a8699' : level.id === 4 ? '#7a4331' : level.id === 5 ? '#863931' : '#8b0000';
  const wallMaterial = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.35, metalness: 0.38 });
  const wallDefs: Array<[number, number, number, number, number, number]> = [
    [level.mapSize + 2, 3.5, 1.2, 0, 1.75, half + 0.6],
    [level.mapSize + 2, 3.5, 1.2, 0, 1.75, -half - 0.6],
    [1.2, 3.5, level.mapSize + 2, half + 0.6, 1.75, 0],
    [1.2, 3.5, level.mapSize + 2, -half - 0.6, 1.75, 0]
  ];

  for (const [sx, sy, sz, px, py, pz] of wallDefs) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), wallMaterial);
    wall.position.set(px, py, pz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    ctx.scene.add(wall);
    ctx.worldObjects.push(wall);
  }

  for (let i = 0; i < level.obstacleCount; i += 1) {
    const radius = 0.8 + ctx.worldRandom() * 0.9;
    const obstacle = createLevelObstacle(level.id, radius);
    obstacle.group.position.copy(ctx.randomPosition(level.mapSize, 4.2)).setY(0);
    ctx.scene.add(obstacle.group);
    ctx.worldObjects.push(obstacle.group);
    ctx.obstacles.push({ mesh: obstacle.collider, radius: obstacle.colliderRadius });
  }

  addLevelLandmarks(ctx, level, half);
}

export function addLevelLandmarks(ctx: ILevelBuildContext, level: LevelConfig, half: number): void {
  if (level.id === 2) {
    const ridgeMaterial = new THREE.MeshStandardMaterial({ color: '#91cfff', roughness: 0.22, metalness: 0.62, emissive: '#8ed8ff', emissiveIntensity: 0.25 });
    for (const [x, z, sx, sz] of [
      [0, 0, level.mapSize * 0.58, 2.4],
      [0, 0, 2.4, level.mapSize * 0.58]
    ] as Array<[number, number, number, number]>) {
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(sx, 1.4, sz), ridgeMaterial);
      ridge.position.set(x, 0.72, z);
      ridge.castShadow = true;
      ridge.receiveShadow = true;
      ctx.scene.add(ridge);
      ctx.worldObjects.push(ridge);
      ctx.obstacles.push({ mesh: ridge, radius: Math.max(sx, sz) * 0.24 });
    }
    return;
  }

  if (level.id === 3) {
    const mazeMaterial = new THREE.MeshStandardMaterial({ color: '#6e553d', roughness: 0.62, metalness: 0.14 });
    const mazeWalls: Array<[number, number, number, number, number, number]> = [
      [14, 2.4, 1.1, -12, 1.2, 6],
      [1.1, 2.4, 16, -4, 1.2, -9],
      [12, 2.4, 1.1, 9, 1.2, 12],
      [1.1, 2.4, 14, 14, 1.2, -4],
      [10, 2.4, 1.1, -10, 1.2, -16],
      [1.1, 2.4, 12, 3, 1.2, 16]
    ];
    for (const [sx, sy, sz, px, py, pz] of mazeWalls) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mazeMaterial);
      wall.position.set(px, py, pz);
      wall.castShadow = true;
      wall.receiveShadow = true;
      ctx.scene.add(wall);
      ctx.worldObjects.push(wall);
      ctx.obstacles.push({ mesh: wall, radius: Math.max(sx, sz) * 0.48 });
    }
    return;
  }

  if (level.id === 4) {
    const stage = new THREE.Mesh(
      new THREE.CylinderGeometry(6.5, 7.2, 1.2, 24),
      new THREE.MeshStandardMaterial({ color: '#6d2e2a', roughness: 0.42, metalness: 0.45, emissive: '#7a3f35', emissiveIntensity: 0.28 })
    );
    stage.position.y = 0.6;
    stage.receiveShadow = true;
    ctx.scene.add(stage);
    ctx.worldObjects.push(stage);
    ctx.obstacles.push({ mesh: stage, radius: 6.1 });

    for (let i = 0; i < 4; i += 1) {
      const angle = (Math.PI * 2 * i) / 4;
      const chip = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.05, 1.8, 10),
        new THREE.MeshStandardMaterial({ color: '#d2a45f', roughness: 0.3, metalness: 0.62, emissive: '#f5ca7e', emissiveIntensity: 0.3 })
      );
      chip.position.set(Math.cos(angle) * 11.5, 0.92, Math.sin(angle) * 11.5);
      chip.castShadow = true;
      ctx.scene.add(chip);
      ctx.worldObjects.push(chip);
      ctx.obstacles.push({ mesh: chip, radius: 1.25 });
    }
    return;
  }

  if (level.id === 5) {
    const gate = new THREE.Mesh(
      new THREE.BoxGeometry(12, 5.2, 2.2),
      new THREE.MeshStandardMaterial({ color: '#7f3d32', roughness: 0.5, metalness: 0.3 })
    );
    gate.position.set(0, 2.6, half - 6);
    gate.castShadow = true;
    gate.receiveShadow = true;
    ctx.scene.add(gate);
    ctx.worldObjects.push(gate);
    ctx.obstacles.push({ mesh: gate, radius: 6.1 });

    for (const x of [-8.5, 8.5]) {
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(1.8, 2.2, 6.5, 10),
        new THREE.MeshStandardMaterial({ color: '#8d4c3f', roughness: 0.52, metalness: 0.24 })
      );
      tower.position.set(x, 3.2, half - 5.8);
      tower.castShadow = true;
      tower.receiveShadow = true;
      ctx.scene.add(tower);
      ctx.worldObjects.push(tower);
      ctx.obstacles.push({ mesh: tower, radius: 2.2 });
    }
    return;
  }

  for (let i = 0; i < 4; i += 1) {
    const angle = (Math.PI * 2 * i) / 4;
    const statue = createHorseStatue(level.palette.accent);
    statue.position.set(Math.cos(angle) * (half - 3), 0, Math.sin(angle) * (half - 3));
    statue.rotation.y = -angle;
    ctx.scene.add(statue);
    ctx.worldObjects.push(statue);
  }

  const arch = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#7a3b2c', roughness: 0.45, metalness: 0.3 });
  const beamMat = new THREE.MeshStandardMaterial({ color: '#d39e4d', roughness: 0.3, metalness: 0.5, emissive: '#ffca73', emissiveIntensity: 0.25 });
  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.2, 0.8), postMat);
  leftPost.position.set(-2.4, 2.1, 0);
  const rightPost = leftPost.clone();
  rightPost.position.x = 2.4;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.7, 1), beamMat);
  beam.position.y = 4.25;
  arch.add(leftPost, rightPost, beam);
  arch.position.set(0, 0, half - 8);
  arch.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  ctx.scene.add(arch);
  ctx.worldObjects.push(arch);
}
