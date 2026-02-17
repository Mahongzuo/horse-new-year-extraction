/**
 * 游戏控制器 - 薄协调层
 * 按正确顺序调用各 System 和 deps，不包含业务逻辑
 */
import type { IGameState } from './GameState';
import { CombatSystem } from './CombatSystem';
import { EnemySystem } from './EnemySystem';
import { LevelSystem } from './LevelSystem';
import { PlayerSystem } from './PlayerSystem';
import { GameFlowSystem } from './GameFlowSystem';

export interface IGameControllerDeps {
  getProjectilesContext: () => unknown;
  getEnemiesContext: (projCtx: unknown) => unknown;
  getShootingContext: () => unknown;
  getTacticalContext: () => unknown;
  getPickupsContext: () => unknown;
  getRedPacketsContext: () => unknown;
  getExtractionContext: () => unknown;
  getExplorationFogContext: () => unknown;
  getFogVisibilityContext: () => unknown;
  getActorHealthBarsContext: () => unknown;
  getLootCratesContext: () => unknown;
  getSpawnerContext: () => unknown;
  getLanternContext: () => unknown;
  getShieldVfxContext: () => unknown;
  getCultivationContext: () => unknown;
  getHudContext: () => unknown;
  updateBullets: (ctx: unknown, dt: number) => void;
  updateEnemyProjectiles: (
    ctx: unknown,
    dt: number,
    explode: (p: unknown) => void,
    remove: (i: number) => void
  ) => void;
  explodeEnemyProjectile: (ctx: unknown, p: unknown) => void;
  removeEnemyProjectile: (ctx: unknown, i: number) => void;
  updateEnemies: (ctx: unknown, dt: number) => void;
  updateSummonsAndBombs: (ctx: unknown, dt: number) => void;
  updateSpawner: (ctx: unknown, dt: number, level: unknown) => { spawnTimer: number };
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
  updatePickups: (ctx: unknown, dt: number) => void;
  updateRedPackets: (ctx: unknown, dt: number) => { redPacketDropTimer: number };
  updateLootCrates: (ctx: unknown, dt: number) => void;
  updateLantern: (ctx: unknown, dt: number) => void;
  updateShieldVfx: (ctx: unknown, dt: number) => void;
  updateHud: (ctx: unknown) => void;
  updateSpecialRules: (dt: number) => void;
  finishMultiplayerMatch: (reason: string) => void;
  handleLocalPlayerLifeLoss: () => void;
  allMatchPlayersOutOfLives: () => boolean;
  failLevel: (reason: string) => void;
  emitMeme: () => void;
  saveCampaignCheckpoint: () => void;
  gainCultivation: (ctx: unknown, amount: number) => void;
  broadcastLocalRoomState: () => void;
}

export class GameController {
  private readonly combatSystem: CombatSystem;
  private readonly enemySystem: EnemySystem;
  private readonly levelSystem: LevelSystem;
  private readonly playerSystem: PlayerSystem;
  private readonly gameFlowSystem: GameFlowSystem;

  constructor(
    private readonly state: IGameState,
    private readonly deps: IGameControllerDeps
  ) {
    this.combatSystem = new CombatSystem(state, {
      getProjectilesContext: deps.getProjectilesContext,
      getTacticalContext: deps.getTacticalContext,
      updateBullets: deps.updateBullets,
      updateEnemyProjectiles: deps.updateEnemyProjectiles,
      explodeEnemyProjectile: deps.explodeEnemyProjectile,
      removeEnemyProjectile: deps.removeEnemyProjectile,
      updateSummonsAndBombs: deps.updateSummonsAndBombs
    });

    this.enemySystem = new EnemySystem(state, {
      getProjectilesContext: deps.getProjectilesContext,
      getEnemiesContext: deps.getEnemiesContext,
      updateEnemies: deps.updateEnemies
    });

    this.levelSystem = new LevelSystem(state, {
      getSpawnerContext: deps.getSpawnerContext,
      getLootCratesContext: deps.getLootCratesContext,
      updateSpawner: deps.updateSpawner,
      updateSpecialRules: deps.updateSpecialRules,
      updateLootCrates: deps.updateLootCrates
    });

    this.playerSystem = new PlayerSystem(state, {
      getExtractionContext: deps.getExtractionContext,
      getExplorationFogContext: deps.getExplorationFogContext,
      getFogVisibilityContext: deps.getFogVisibilityContext,
      getActorHealthBarsContext: deps.getActorHealthBarsContext,
      updateExtraction: deps.updateExtraction,
      updateExplorationFog: deps.updateExplorationFog,
      updateCircularFogVisibility: deps.updateCircularFogVisibility,
      updateActorHealthBars: deps.updateActorHealthBars,
      updateVfx: deps.updateVfx
    });

    this.gameFlowSystem = new GameFlowSystem(state, {
      getCultivationContext: deps.getCultivationContext,
      getHudContext: deps.getHudContext,
      finishMultiplayerMatch: deps.finishMultiplayerMatch,
      handleLocalPlayerLifeLoss: deps.handleLocalPlayerLifeLoss,
      allMatchPlayersOutOfLives: deps.allMatchPlayersOutOfLives,
      failLevel: deps.failLevel,
      emitMeme: deps.emitMeme,
      saveCampaignCheckpoint: deps.saveCampaignCheckpoint,
      gainCultivation: deps.gainCultivation,
      broadcastLocalRoomState: deps.broadcastLocalRoomState,
      updateHud: deps.updateHud
    });
  }

  /**
   * 主循环 - 按依赖顺序更新各 System
   */
  updatePlayer(dt: number): void {
    if (this.state.state !== 'running') return;

    // 始终执行游戏流逻辑（包含网络广播和 HUD），以确保在暂停时房主仍能广播同步状态
    this.gameFlowSystem.update(dt);

    if (this.state.isHostPaused) return; // 暂停时停止模拟后续逻辑

    const level = this.state.currentLevel;
    if (!level) return;

    // 1. pickups, redpackets
    this.deps.updatePickups(this.deps.getPickupsContext(), dt);
    const rpResult = this.deps.updateRedPackets(this.deps.getRedPacketsContext(), dt);
    (this.state as { redPacketDropTimer: number }).redPacketDropTimer = rpResult.redPacketDropTimer;

    // 2. combat (bullets, enemy projectiles, summons)
    this.combatSystem.update(dt);

    // 3. enemies
    this.enemySystem.update(dt);

    // 4. spawner, special rules
    const spawnResult = this.deps.updateSpawner(
      this.deps.getSpawnerContext(),
      dt,
      level
    );
    (this.state as { spawnTimer: number }).spawnTimer = spawnResult.spawnTimer;
    this.deps.updateSpecialRules(dt);

    // 5. extraction, fog, health bars, vfx
    this.playerSystem.update(dt);

    // 7. loot crates, lantern, shield
    this.deps.updateLootCrates(this.deps.getLootCratesContext(), dt);
    this.deps.updateLantern(this.deps.getLanternContext(), dt);
    this.deps.updateShieldVfx(this.deps.getShieldVfxContext(), dt);
  }
}
