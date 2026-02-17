/**
 * System 接口 - 各领域系统实现此接口
 * 通过 GameState 读写共享状态，通过事件或回调与其他 System 通信
 */
import type { IGameState } from './GameState';

export interface ISystem {
  /** 初始化（可选） */
  init?(): void;

  /** 每帧更新 */
  update(dt: number): void;
}

export interface ISystemContext {
  state: IGameState;
  dt: number;
}
