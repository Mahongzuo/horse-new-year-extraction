/**
 * 玩家系统 - 管理 pickups, redPackets, extraction, fog, health bars, vfx, lantern, shield
 */
import type { IGameState } from './GameState';
import type { ISystem } from './ISystem';

export interface IPlayerSystemDeps {
  getExtractionContext: () => unknown;
  getExplorationFogContext: () => unknown;
  getFogVisibilityContext: () => unknown;
  getActorHealthBarsContext: () => unknown;
  updateExtraction: (ctx: unknown, dt: number, level: unknown) => {
    activeExtraction: number;
    windowsUsed: number;
    windowTimer: number;
    frenzy: boolean;
    extractionProgress: number;
  };
  updateExplorationFog: (ctx: unknown, dt: number) => void;
  updateCircularFogVisibility: (ctx: unknown) => void;
  updateActorHealthBars: (ctx: unknown) => void;
  updateVfx: (vfx: unknown[], dt: number, scene: unknown) => void;
}

export class PlayerSystem implements ISystem {
  constructor(
    private readonly state: IGameState,
    private readonly deps: IPlayerSystemDeps
  ) { }

  update(dt: number): void {
    if (this.state.state !== 'running') return;

    const level = this.state.currentLevel;
    if (!level) return;

    if (!this.state.matchUsesRoomRules && this.state.extractionUnlocked && this.state.extractionZones.length > 0) {
      const extResult = this.deps.updateExtraction(
        this.deps.getExtractionContext(),
        dt,
        level
      );
      (this.state as { activeExtraction: number }).activeExtraction = extResult.activeExtraction;
      (this.state as { windowsUsed: number }).windowsUsed = extResult.windowsUsed;
      (this.state as { windowTimer: number }).windowTimer = extResult.windowTimer;
      (this.state as { frenzy: boolean }).frenzy = extResult.frenzy;
      (this.state as { extractionProgress: number }).extractionProgress = extResult.extractionProgress;
    }

    this.deps.updateExplorationFog(this.deps.getExplorationFogContext(), dt);
    this.deps.updateCircularFogVisibility(this.deps.getFogVisibilityContext());
    this.deps.updateActorHealthBars(this.deps.getActorHealthBarsContext());
    this.deps.updateVfx(this.state.vfx, dt, this.state.scene);
  }
}
