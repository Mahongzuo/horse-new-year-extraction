/**
 * 多人系统 - 管理 roomSync, remotePlayers
 */
import type { IGameState } from './GameState';
import type { ISystem } from './ISystem';

export interface IMultiplayerSystemDeps {
  updateRemotePlayers: (dt: number) => void;
  broadcastLocalRoomState: (force?: boolean) => void;
}

export class MultiplayerSystem implements ISystem {
  constructor(
    private readonly state: IGameState,
    private readonly deps: IMultiplayerSystemDeps
  ) {}

  update(dt: number): void {
    if (this.state.state !== 'running') return;

    this.deps.updateRemotePlayers(dt);
  }
}
