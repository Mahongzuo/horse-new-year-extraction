import * as THREE from 'three';
import type { ExtractionZone } from '../types';

export interface ISetActiveExtractionContext {
  extractionZones: ExtractionZone[];
  extractionUnlocked: boolean;
}

export function setActiveExtraction(ctx: ISetActiveExtractionContext, index: number): void {
  for (let i = 0; i < ctx.extractionZones.length; i += 1) {
    const zone = ctx.extractionZones[i];
    zone.group.visible = ctx.extractionUnlocked;
    const mat = zone.ring.material as THREE.MeshStandardMaterial;
    if (i === index) {
      mat.color.set('#f8d58d');
      mat.emissive.set('#f29f4d');
    } else {
      mat.color.set('#856952');
      mat.emissive.set('#654734');
    }
  }
}
