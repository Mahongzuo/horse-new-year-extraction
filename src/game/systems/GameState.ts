/**
 * 集中式游戏状态 - 各 System 通过读写此对象通信
 * 避免 System 间直接依赖，便于独立扩展和测试
 */
import type * as THREE from 'three';
import type { LevelConfig } from '../data';
import type { RuntimeConfig } from '../runtime-config';
import type {
  GameState as GameStateType,
  SkillId,
  PlayerState,
  EnemyState,
  EnemyProjectileState,
  BulletState,
  LootState,
  RegionState,
  PickupState,
  RedPacketState,
  RuneState,
  ObstacleState,
  TacticalSlotState,
  SummonState,
  BombState,
  ExtractionZone,
  LanternField,
  VfxState,
  RemotePlayerState,
  RoomRosterMember,
  SanctuaryState,
  BackpackItemState
} from '../Gamplay/types';
import type { RoomSyncClient } from '../Gamplay/multiplayer';
import type { UIRefs } from '../Gamplay/types';

export interface IGameState {
  // 渲染相关（只读引用）
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;

  // 多人
  roomSync: RoomSyncClient | null;
  readonly remotePlayers: Map<string, RemotePlayerState>;
  readonly roomRoster: Map<string, RoomRosterMember>;
  readonly handledDamageEventIds: Set<string>;
  readonly handledEliminationEventIds: Set<string>;
  matchUsesRoomRules: boolean;
  readonly matchParticipantIds: Set<string>;
  localPlayerId: string;
  roomHostId: string;
  roomId: string;
  selectedClassId: string;
  battleMode: string;
  preferredTeam: string;
  localTeam: string;
  localReady: boolean;
  livesLeft: number;
  pvpKills: number;
  pvpDeaths: number;
  pvpAssists: number;
  respawnTimer: number;
  lastDamageFromPlayerId: string | null;
  readonly recentPvpDamageByAttacker: Map<string, number>;

  // 关卡
  state: GameStateType;
  paused: boolean;
  isHostPaused: boolean;
  currentLevelIndex: number;
  currentLevel: LevelConfig | null;
  readonly levelRegions: RegionState[];
  currentRegionId: number;
  readonly worldObjects: THREE.Object3D[];
  readonly obstacles: ObstacleState[];
  readonly runes: RuneState[];
  readonly extractionZones: ExtractionZone[];
  timer: number;
  levelElapsed: number;
  spawnTimer: number;
  levelStartTime: number;
  lastMatchElapsed: number;
  levelWorldSeed: number;
  levelRngState: number;
  pendingLevelWorldSeed: number | null;

  // 玩家
  readonly player: PlayerState;
  weaponTier: number;
  weaponDamage: number;
  shootInterval: number;
  damageBonus: number;
  powerStacks: number;
  volleyTimer: number;
  cultivationXp: number;
  cultivationStage: number;
  cultivationStageFloor: number;
  cultivationScoreTracked: number;
  counterCooldown: number;
  counterWindow: number;
  stealthTimer: number;
  stealthBroken: boolean;

  // 战斗
  readonly enemies: EnemyState[];
  readonly enemyProjectiles: EnemyProjectileState[];
  readonly bullets: BulletState[];
  readonly vfx: VfxState[];
  readonly summons: SummonState[];
  readonly bombs: BombState[];
  lantern: LanternField;
  sanctuary: SanctuaryState;
  enemyThreat: number;
  readonly enemyTypeRecentHistory: string[];
  skillCooldowns: Record<SkillId, number>;
  readonly tacticalSlots: TacticalSlotState[];
  tacticalAssignCursor: number;

  // 拾取与撤离
  readonly lootCrates: LootState[];
  readonly pickups: PickupState[];
  lootCollected: number;
  kills: number;
  greed: number;
  alert: number;
  score: number;
  campaignKills: number;
  campaignLoot: number;
  campaignMaxGreed: number;
  lastLootQualityName: string;
  extractionUnlocked: boolean;
  extractionProgress: number;
  activeExtraction: number;
  windowsUsed: number;
  windowTimer: number;
  frenzy: boolean;
  runesActivated: number;
  bossSpawned: boolean;
  bossDefeated: boolean;

  // 红包
  redPacketAmount: number;
  redPacketDropTimer: number;
  readonly redPackets: RedPacketState[];

  // 背包
  readonly backpack: BackpackItemState[];
  selectedBackpackItemId: string | null;
  backpackOpen: boolean;

  // 时间与输入
  elapsed: number;
  lastMemeAt: number;
  lastAutoSaveAt: number;
  pointerDown: boolean;
  readonly keys: Set<string>;
  readonly justPressed: Set<string>;

  // 配置
  runtimeConfig: RuntimeConfig;

  // UI（只读引用）
  readonly ui: UIRefs;
  readonly healthBarLayer: HTMLDivElement;
}
