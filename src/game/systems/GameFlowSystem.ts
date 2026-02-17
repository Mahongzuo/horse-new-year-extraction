/**
 * 游戏流程系统 - 处理 match/fail 逻辑、cultivation、broadcast、meme、autosave
 */
import type { IGameState } from './GameState';
import type { ISystem } from './ISystem';

export interface IGameFlowSystemDeps {
  getCultivationContext: () => unknown;
  getHudContext: () => unknown;
  finishMultiplayerMatch: (reason: string) => void;
  handleLocalPlayerLifeLoss: () => void;
  allMatchPlayersOutOfLives: () => boolean;
  failLevel: (reason: string) => void;
  emitMeme: () => void;
  saveCampaignCheckpoint: () => void;
  gainCultivation: (ctx: unknown, amount: number) => void;
  broadcastLocalRoomState: () => void;
  updateHud: (ctx: unknown) => void;
}

export class GameFlowSystem implements ISystem {
  constructor(
    private readonly state: IGameState,
    private readonly deps: IGameFlowSystemDeps
  ) { }

  update(dt: number): void {
    if (this.state.state !== 'running') return;

    // 始终执行广播和 HUD 更新，即使暂停也要同步状态（特别是同步解除暂停）
    this.deps.broadcastLocalRoomState();
    this.deps.updateHud(this.deps.getHudContext());

    // 暂停时停止后续逻辑（得分递增、自动存档、任务判定等）
    const isHost = !this.state.roomSync || this.state.roomHostId === this.state.localPlayerId;
    if (this.state.paused && isHost) return;

    if (this.state.matchUsesRoomRules) {
      // 多人模式下，只有房主有权判定比赛结束
      if (!isHost) return;

      if (this.state.timer <= 0) {
        this.deps.finishMultiplayerMatch('对局时间结束，开始结算。');
        return;
      }
      if (
        this.state.player.hp <= 0 &&
        this.state.livesLeft > 0 &&
        this.state.respawnTimer <= 0
      ) {
        this.deps.handleLocalPlayerLifeLoss();
      }
      if (this.deps.allMatchPlayersOutOfLives()) {
        this.deps.finishMultiplayerMatch('所有玩家命数耗尽，对局结束。');
        return;
      }
    } else {
      if (this.state.timer <= 0) {
        this.deps.failLevel('倒计时归零，撤离失败。');
        return;
      }
      if (this.state.player.hp <= 0) {
        this.deps.failLevel('生命值归零，行动中断。');
        return;
      }
    }

    if (this.state.elapsed - this.state.lastMemeAt > 8) {
      this.deps.emitMeme();
    }

    if (this.state.elapsed - this.state.lastAutoSaveAt > 12) {
      this.deps.saveCampaignCheckpoint();
      (this.state as { lastAutoSaveAt: number }).lastAutoSaveAt = this.state.elapsed;
    }

    const scoreSteps = Math.floor(this.state.score / 80);
    if (scoreSteps > this.state.cultivationScoreTracked) {
      const gain = (scoreSteps - this.state.cultivationScoreTracked) * 2;
      (this.state as { cultivationScoreTracked: number }).cultivationScoreTracked = scoreSteps;
      this.deps.gainCultivation(this.deps.getCultivationContext(), gain);
    }
  }
}
