import * as THREE from 'three';
import { clamp } from '../math-utils';
import { setActiveExtraction } from '../level';

export interface IUpdateExtractionContext {
  extractionZones: Array<{ group: THREE.Group; ring: THREE.Mesh; beacon: THREE.Mesh; position: THREE.Vector3 }>;
  extractionUnlocked: boolean;
  activeExtraction: number;
  windowsUsed: number;
  windowTimer: number;
  frenzy: boolean;
  extractionProgress: number;
  playerPosition: THREE.Vector3;
  enemies: Array<{ mesh: { position: THREE.Vector3 } }>;
  elapsed: number;
  isExtractionReady: () => boolean;
  finishLevel: () => void;
  showBanner: (msg: string, duration: number) => void;
  emitMeme: () => void;
}

export function updateExtraction(
  ctx: IUpdateExtractionContext,
  dt: number,
  level: { extractionWindowCount: number; extractionWindowDuration: number; timeLimit?: number }
): { activeExtraction: number; windowsUsed: number; windowTimer: number; frenzy: boolean; extractionProgress: number } {
  let { activeExtraction, windowsUsed, windowTimer, frenzy, extractionProgress } = ctx;

  if (!ctx.frenzy) {
    windowTimer -= dt;
    if (windowTimer <= 0) {
      if (windowsUsed < level.extractionWindowCount) {
        activeExtraction = (activeExtraction + 1) % ctx.extractionZones.length;
        windowsUsed += 1;
        windowTimer = level.extractionWindowDuration;
        setActiveExtraction(
          { extractionZones: ctx.extractionZones, extractionUnlocked: ctx.extractionUnlocked },
          activeExtraction
        );
        ctx.showBanner('撤离窗口切换，立即转点！', 1400);
      } else {
        frenzy = true;
        ctx.showBanner('窗口耗尽，暴走阶段开启！', 1400);
        ctx.emitMeme();
      }
    }
  }

  const zone = ctx.extractionZones[activeExtraction];
  if (!zone) {
    return { activeExtraction, windowsUsed, windowTimer, frenzy, extractionProgress };
  }

  zone.ring.rotation.z += dt * 1.8;
  zone.beacon.position.y = 1.35 + Math.sin(ctx.elapsed * 2.8) * 0.3;

  const near = ctx.playerPosition.distanceTo(zone.position) < 3.2;
  const enemyNearby = ctx.enemies.some((e) => e.mesh.position.distanceTo(ctx.playerPosition) < 4.8);

  if (near && ctx.isExtractionReady()) {
    extractionProgress = clamp(extractionProgress + dt * (enemyNearby ? 0.62 : 1.02), 0, 3.8);
    if (extractionProgress >= 3.6) {
      ctx.finishLevel();
    }
  } else {
    extractionProgress = Math.max(0, extractionProgress - dt * 1.5);
  }

  return { activeExtraction, windowsUsed, windowTimer, frenzy, extractionProgress };
}
