/**
 * 敌人系统 - 管理 enemies, spawnEnemy, removeEnemy
 */
import type { IGameState } from './GameState';
import type { ISystem } from './ISystem';

export interface IEnemySystemDeps {
  getProjectilesContext?: () => unknown;
  getEnemiesContext: (projCtx: unknown) => unknown;
  updateEnemies: (ctx: unknown, dt: number) => void;
}

export class EnemySystem implements ISystem {
  constructor(
    private readonly state: IGameState,
    private readonly deps: IEnemySystemDeps
  ) { }

  update(dt: number): void {
    if (this.state.state !== 'running') return;

    const projCtx = (this.deps as { getProjectilesContext?: () => unknown }).getProjectilesContext?.();
    const enemyCtx = this.deps.getEnemiesContext(projCtx ?? {});
    this.deps.updateEnemies(enemyCtx, dt);
  }
}
