/**
 * UI 系统 - 管理 HUD, overlay, 背包
 */
import type { IGameState } from './GameState';
import type { ISystem } from './ISystem';

export interface IUISystemDeps {
  updateHud: (ctx: unknown) => void;
}

export class UISystem implements ISystem {
  constructor(
    private readonly state: IGameState,
    private readonly deps: IUISystemDeps
  ) {}

  update(dt: number): void {
    this.deps.updateHud(this.state);
  }
}
