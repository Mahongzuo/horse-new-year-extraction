/**
 * 关卡系统 - 管理 spawner, special rules, loot crates
 */
import type { IGameState } from './GameState';
import type { ISystem } from './ISystem';

export interface ILevelSystemDeps {
  getSpawnerContext: () => unknown;
  getLootCratesContext: () => unknown;
  updateSpawner: (ctx: unknown, dt: number, level: unknown) => { spawnTimer: number };
  updateSpecialRules: (dt: number) => void;
  updateLootCrates: (ctx: unknown, dt: number) => void;
}

export class LevelSystem implements ISystem {
  constructor(
    private readonly state: IGameState,
    private readonly deps: ILevelSystemDeps
  ) { }

  update(dt: number): void {
    if (this.state.state !== 'running') return;

    const level = this.state.currentLevel;
    if (!level) return;

    const spawnResult = this.deps.updateSpawner(this.deps.getSpawnerContext(), dt, level);
    (this.state as { spawnTimer: number }).spawnTimer = spawnResult.spawnTimer;

    this.deps.updateSpecialRules(dt);
    this.deps.updateLootCrates(this.deps.getLootCratesContext(), dt);
  }
}
