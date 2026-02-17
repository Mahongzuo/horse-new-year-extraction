import type * as THREE from 'three';
import type { ObstacleState } from '../types';

export interface ILevelBuildContext {
  scene: THREE.Scene;
  obstacles: ObstacleState[];
  worldObjects: THREE.Object3D[];
  worldRandom(): number;
  randomPosition(mapSize: number, margin: number): THREE.Vector3;
}

