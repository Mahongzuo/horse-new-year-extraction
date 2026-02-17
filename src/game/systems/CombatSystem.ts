/**
 * 战斗系统 - 管理 bullets, enemyProjectiles, summons, bombs
 */
import type { IGameState } from './GameState';
import type { ISystem } from './ISystem';

export interface ICombatSystemDeps {
  getProjectilesContext: () => unknown;
  getTacticalContext: () => unknown;
  updateBullets: (ctx: unknown, dt: number) => void;
  updateEnemyProjectiles: (
    ctx: unknown,
    dt: number,
    explode: (p: unknown) => void,
    remove: (i: number) => void
  ) => void;
  explodeEnemyProjectile: (ctx: unknown, p: unknown) => void;
  removeEnemyProjectile: (ctx: unknown, i: number) => void;
  updateSummonsAndBombs: (ctx: unknown, dt: number) => void;
}

export class CombatSystem implements ISystem {
  constructor(
    private readonly state: IGameState,
    private readonly deps: ICombatSystemDeps
  ) { }

  update(dt: number): void {
    if (this.state.state !== 'running') return;

    const projCtx = this.deps.getProjectilesContext();
    this.deps.updateBullets(projCtx, dt);
    this.deps.updateEnemyProjectiles(projCtx, dt, this.createExplode(projCtx), this.createRemoveProj(projCtx));
    this.deps.updateSummonsAndBombs(this.deps.getTacticalContext(), dt);
  }

  private createExplode(projCtx: unknown) {
    return (p: unknown) => this.deps.explodeEnemyProjectile(projCtx, p);
  }

  private createRemoveProj(projCtx: unknown) {
    return (i: number) => this.deps.removeEnemyProjectile(projCtx, i);
  }
}
