import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EVENT_MEMES, MEME_LINES, LevelConfig } from './data';
import { EnemyBehavior, EnemyTypeConfig, RuntimeConfig, SkillConfig, normalizeRuntimeConfig } from './runtime-config';
import {
  CAMPAIGN_SAVE_STORAGE_KEY,
  CULTIVATION_STAGES,
  ENEMY_NAME_POOL,
  LEVEL_REGION_THEMES,
  LOOT_QUALITIES,
  TACTICAL_KEYS,
  TACTICAL_SKILLS,
  type LootQuality,
  type TacticalSkillId
} from './Gamplay/constants';
import { clamp, createRoomCode, createSessionId, getBestLocalHostForInvite, pickRandom } from './Gamplay/math-utils';
import {
  RoomSyncClient,
  type MultiplayerDamageEvent,
  type MultiplayerEliminationEvent,
  type MultiplayerLevelSyncEvent,
  type MultiplayerStateSnapshot
} from './Gamplay/multiplayer';
import {
  spawnEnemy as spawnEnemyUtil,
  spawnBoss as spawnBossUtil,
  removeEnemy as removeEnemyUtil,
  type IEnemySpawnContext
} from './Gamplay/enemy-spawn';
import {
  finishLevel as finishLevelUtil,
  failLevel as failLevelUtil,
  finishCampaign as finishCampaignUtil,
  finishMultiplayerMatch as finishMultiplayerMatchUtil,
  stepRespawn as stepRespawnUtil,
  handleLocalPlayerLifeLoss as handleLocalPlayerLifeLossUtil,
  type ILevelFlowContext
} from './Gamplay/level-flow';
import {
  connectToRoom as connectToRoomUtil,
  handleRoomLevelSync as handleRoomLevelSyncUtil,
  updateRemotePlayers as updateRemotePlayersUtil,
  sendPlayerDamageToRemote as sendPlayerDamageToRemoteUtil,
  sendEliminationEvent as sendEliminationEventUtil,
  createLocalRoomSnapshot as createLocalRoomSnapshotUtil,
  broadcastLocalRoomState as broadcastLocalRoomStateUtil,
  removeRemotePlayer as removeRemotePlayerUtil,
  clearRemotePlayers as clearRemotePlayersUtil,
  type IMultiplayerContext,
  type ConnectToRoomOptions
} from './Gamplay/multiplayer-logic';
import {
  createVfxBurst,
  createVfxRing,
  updateVfx as updateVfxModule
} from './Gamplay/vfx';
import {
  resolveObstacleCollision as resolveObstacleCollisionUtil,
  isBlockedByObstacle as isBlockedByObstacleUtil,
  resolveDynamicCollision as resolveDynamicCollisionUtil,
  segmentPointDistanceSq as segmentPointDistanceSqUtil,
  segmentHitsCircle as segmentHitsCircleUtil
} from './Gamplay/collision';
import {
  createHealthBar as createHealthBarUtil,
  updateHealthBar as updateHealthBarUtil,
  destroyHealthBar as destroyHealthBarUtil,
  updateHealthBarScreenPosition as updateHealthBarScreenPositionUtil,
  updateActorHealthBars as updateActorHealthBarsUtil
} from './Gamplay/health-bar';
import {
  updateCircularFogVisibility as updateCircularFogVisibilityUtil,
  updateExplorationFog as updateExplorationFogUtil
} from './Gamplay/fog';
import {
  buildArena as buildArenaImpl,
  configureLevelRegions as configureLevelRegionsImpl,
  createExtractionZones as createExtractionZonesImpl,
  spawnRunes as spawnRunesUtil,
  setActiveExtraction as setActiveExtractionUtil
} from './Gamplay/level';
import {
  isInsideSanctuary as isInsideSanctuaryUtil,
  clearSanctuary as clearSanctuaryUtil,
  spawnSanctuary as spawnSanctuaryUtil,
  updateSanctuary as updateSanctuaryUtil
} from './Gamplay/sanctuary';
import {
  createLanternField as createLanternFieldUtil,
  updateLantern as updateLanternUtil
} from './Gamplay/lantern';
import { updateShieldVfx as updateShieldVfxUtil } from './Gamplay/player-vfx';
import {
  spawnSummonCompanion as spawnSummonCompanionUtil,
  placeBomb as placeBombUtil,
  castPulseTactic as castPulseTacticUtil,
  updateSummonsAndBombs as updateSummonsAndBombsUtil
} from './Gamplay/combat';
import { gainCultivation as gainCultivationUtil } from './Gamplay/cultivation';
import {
  spawnRedPacketAmountFx as spawnRedPacketAmountFxUtil,
  updateRedPackets as updateRedPacketsUtil
} from './Gamplay/red-packet';
import { updateLootCrates as updateLootCratesUtil } from './Gamplay/loot';
import { updatePickups as updatePickupsUtil } from './Gamplay/pickups';
import { updateSpawner as updateSpawnerUtil } from './Gamplay/spawner';
import { updateExtraction as updateExtractionUtil } from './Gamplay/extraction';
import {
  updateBullets as updateBulletsUtil,
  updateEnemyProjectiles as updateEnemyProjectilesUtil,
  explodeEnemyProjectile as explodeEnemyProjectileUtil,
  removeEnemyProjectile as removeEnemyProjectileUtil,
  spawnEnemyProjectile as spawnEnemyProjectileUtil
} from './Gamplay/projectiles';
import { updateEnemies as updateEnemiesUtil } from './Gamplay/enemies';
import {
  castSkill as castSkillUtil,
  tryCounterSkill as tryCounterSkillUtil,
  tryShoot as tryShootUtil
} from './Gamplay/combat/shooting';
import { updateHud as updateHudUtil } from './Gamplay/game-hud';
import {
  showOverlay as showOverlayUtil,
  hideOverlay as hideOverlayUtil,
  showInitialOverlay as showInitialOverlayUtil,
  showModeSelectOverlay as showModeSelectOverlayUtil,
  showIntroOverlay as showIntroOverlayUtil,
  openPauseOverlay as openPauseOverlayUtil,
  syncPauseTools as syncPauseToolsUtil,
  type IOverlayContext
} from './Gamplay/overlay';
import { GameController } from './systems/GameController';
import type { IGameState } from './systems/GameState';
import { getTeamColor, getTeamLabel } from './Gamplay/team-utils';
import {
  toggleBackpack as toggleBackpackUtil,
  refreshBackpackOverlay as refreshBackpackOverlayUtil,
  syncBackpackStatus as syncBackpackStatusUtil,
  createBackpackItemFromEffect as createBackpackItemFromEffectUtil,
  pushBackpackItem as pushBackpackItemUtil,
  useSelectedBackpackItem as useSelectedBackpackItemUtil,
  type IBackpackContext
} from './Gamplay/backpack-logic';
import {
  saveCampaignCheckpoint as saveCampaignCheckpointUtil,
  loadCampaignCheckpoint as loadCampaignCheckpointUtil,
  clearCampaignCheckpoint as clearCampaignCheckpointUtil,
  continueCampaignFromSave as continueCampaignFromSaveUtil
} from './Gamplay/campaign-save';
import {
  createLevelWorldSeed as createLevelWorldSeedUtil,
  worldRandom as worldRandomUtil,
  worldRange as worldRangeUtil,
  worldInt as worldIntUtil,
  pickWorldRandom as pickWorldRandomUtil,
  resetLevelWorldSeed as resetLevelWorldSeedUtil
} from './Gamplay/level-rng';
import {
  createLootCrate as createLootCrateUtil,
  createPickupModel as createPickupModelUtil,
  createRedPacketModel as createRedPacketModelUtil
} from './Gamplay/models';
import {
  createPlayerModel as createPlayerModelUtil,
  createEnemyModel as createEnemyModelUtil,
  type IModelFactoryContext
} from './Gamplay/model-factory';
import {
  getClassConfig as getClassConfigUtil,
  getClassVisualStyle as getClassVisualStyleUtil,
  getClassCombatStyle as getClassCombatStyleUtil,
  getClassCounterMultiplier as getClassCounterMultiplierUtil,
  computePvpDamage as computePvpDamageUtil,
  applyClassLoadout as applyClassLoadoutUtil,
  normalizeClassId as normalizeClassIdUtil,
  normalizeBattleMode as normalizeBattleModeUtil,
  normalizeTeamId as normalizeTeamIdUtil
} from './Gamplay/class-config';
import {
  getTeamCounts as getTeamCountsUtil,
  canJoinTeam as canJoinTeamUtil,
  getTeamOptions as getTeamOptionsUtil,
  getLobbyViewModel as getLobbyViewModelUtil,
  getLiveLobbyMembers as getLiveLobbyMembersUtil,
  validateRoomStartReadiness as validateRoomStartReadinessUtil,
  buildLobbyStatusText as buildLobbyStatusTextUtil,
  ensurePreferredTeamAvailableForDuo as ensurePreferredTeamAvailableForDuoUtil
} from './Gamplay/lobby-config';
import {
  collectRedPacket as collectRedPacketUtil,
  applyPickup as applyPickupUtil,
  handleInteract as handleInteractUtil,
  checkObjectiveAfterInteract as checkObjectiveAfterInteractUtil,
  isExtractionReady as isExtractionReadyUtil,
  type IInteractionContext
} from './Gamplay/interaction';
import { bootstrapLevel as bootstrapLevelUtil, type ILevelBootstrapContext } from './Gamplay/level-bootstrap';
import {
  DEFAULT_PLAYER_CLASS_ID,
  PLAYER_CLASS_CONFIGS,
  BATTLE_MODE_OPTIONS,
  CLASS_COMBAT_STYLES,
  CLASS_VISUAL_STYLES,
  TEAM_CAPACITY,
  PLAYER_MAX_LIVES,
  RED_PACKET_VALUES,
  RED_PACKET_DROP_INTERVAL,
  RED_PACKET_DROP_BATCH,
  RED_PACKET_LIFETIME,
  INITIAL_TACTICAL_SLOTS
} from './Gamplay/game-constants';
import type {
  GameState,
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
  LobbyViewModel,
  LobbySlotViewModel,
  TeamOption,
  UIRefs,
  CampaignSaveState,
  PlayerClassId,
  BattleMode,
  TeamId,
  BackpackItemState,
  SanctuaryState,
  PlayerClassConfig,
  ClassVisualStyle,
  ClassCombatStyle,
  BackpackRarity,
  PowerEffect,
  RegionSkillFlavor,
  EnemyKind
} from './Gamplay/types';

type EventMemeKey = keyof typeof EVENT_MEMES;

export class HorseFestivalExtractionGame {
  private readonly canvas: HTMLCanvasElement;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly clock = new THREE.Clock();

  private readonly ambientLight: THREE.AmbientLight;
  private readonly directionalLight: THREE.DirectionalLight;

  private brightness = 1.2;
  private touchX = 0;
  private touchZ = 0;
  private readonly fogVisibleRadius = 22;
  private readonly fogFadeRadius = 16;

  private localPlayerId = createSessionId('player');
  private readonly localPlayerName = `骑手${Math.floor(100 + Math.random() * 900)}`;
  private roomId = '';
  private roomHostId = this.localPlayerId;
  private roomSync: RoomSyncClient | null = null;
  private readonly remotePlayers = new Map<string, RemotePlayerState>();
  private readonly roomRoster = new Map<string, RoomRosterMember>();
  private readonly handledDamageEventIds = new Set<string>();
  private readonly handledEliminationEventIds = new Set<string>();
  private lastRoomStateBroadcastAt = -99;
  private readonly roomStateBroadcastInterval = 0.06;
  private readonly maxPlayers = 4;
  private selectedClassId: PlayerClassId = DEFAULT_PLAYER_CLASS_ID;
  private battleMode: BattleMode = 'brawl';
  private preferredTeam: TeamId = 'red';
  private localTeam: TeamId = 'free';
  private localReady = false;
  private livesLeft = PLAYER_MAX_LIVES;
  private pvpKills = 0;
  private pvpDeaths = 0;
  private pvpAssists = 0;
  private respawnTimer = 0;
  private lastDamageFromPlayerId: string | null = null;
  private readonly recentPvpDamageByAttacker = new Map<string, number>();
  private matchUsesRoomRules = false;
  private readonly matchParticipantIds = new Set<string>();
  private pendingLevelWorldSeed: number | null = null;
  private worldRngState = { levelWorldSeed: 1, rngState: 1 };

  private readonly raycaster = new THREE.Raycaster();
  private readonly mouseNdc = new THREE.Vector2();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly cameraOffset = new THREE.Vector3(0, 27, 24);
  private readonly cameraFocus = new THREE.Vector3(0, 0.8, 0);
  private readonly cameraLookOffset = new THREE.Vector3();
  private cameraDashRecovery = 0;

  private readonly tempA = new THREE.Vector3();
  private readonly tempB = new THREE.Vector3();
  private readonly tempC = new THREE.Vector3();
  private readonly tempD = new THREE.Vector3();
  private roomSyncInterval: number | null = null;

  private readonly gltfLoader = new GLTFLoader();
  private modelLoadTicket = 0;
  private playerTemplate: THREE.Object3D | null = null;
  private enemyTemplate: THREE.Object3D | null = null;
  private bossTemplate: THREE.Object3D | null = null;
  private enemyTypeTemplates = new Map<string, THREE.Object3D | null>();

  private runtimeConfig: RuntimeConfig;

  private state: GameState = 'menu';
  private paused = false;
  private isHostPaused = false;

  private currentLevelIndex = -1;
  private currentLevel: LevelConfig | null = null;

  private readonly player: PlayerState;

  private worldObjects: THREE.Object3D[] = [];
  private obstacles: ObstacleState[] = [];
  private enemies: EnemyState[] = [];
  private enemyProjectiles: EnemyProjectileState[] = [];
  private bullets: BulletState[] = [];
  private vfx: VfxState[] = [];
  private lootCrates: LootState[] = [];
  private pickups: PickupState[] = [];
  private levelRegions: RegionState[] = [];
  private currentRegionId = -1;
  private lastLootQualityName = '未拾取';
  private runes: RuneState[] = [];
  private extractionZones: ExtractionZone[] = [];
  private tacticalSlots: TacticalSlotState[] = [...INITIAL_TACTICAL_SLOTS];
  private tacticalAssignCursor = 0;
  private summons: SummonState[] = [];
  private bombs: BombState[] = [];
  private lantern: LanternField = {
    mesh: null,
    position: new THREE.Vector3(),
    radius: 6,
    life: 0
  };

  private timer = 0;
  private levelElapsed = 0;
  private spawnTimer = 0;
  private levelStartTime = 0;
  private lastMatchElapsed = 0;
  private gambleTimer = 0;

  private lootCollected = 0;
  private kills = 0;
  private greed = 0;
  private alert = 0;
  private redPacketAmount = 0;
  private redPacketDropTimer = RED_PACKET_DROP_INTERVAL;
  private redPackets: RedPacketState[] = [];
  private stealthTimer = 0;
  private stealthBroken = false;

  private score = 0;
  private campaignKills = 0;
  private campaignLoot = 0;
  private campaignMaxGreed = 0;

  private extractionUnlocked = false;
  private extractionProgress = 0;
  private activeExtraction = -1;
  private windowsUsed = 0;
  private windowTimer = 0;
  private frenzy = false;

  private runesActivated = 0;
  private bossSpawned = false;
  private bossDefeated = false;

  private weaponTier = 1;
  private weaponDamage = 26;
  private shootInterval = 0.16;
  private damageBonus = 0;
  private powerStacks = 0;
  private volleyTimer = 0;
  private cultivationXp = 0;
  private cultivationStage = 0;
  private cultivationScoreTracked = 0;
  private enemyThreat = 1;
  private counterCooldown = 0;
  private counterWindow = 0;
  private cultivationStageFloor = 0;

  private readonly backpack: BackpackItemState[] = [];
  private selectedBackpackItemId: string | null = null;
  private backpackOpen = false;

  private readonly sanctuary: SanctuaryState = {
    group: null,
    ring: null,
    aura: null,
    position: new THREE.Vector3(),
    radius: 4.5,
    life: 0,
    spawnTimer: 60
  };
  private readonly sanctuarySpawnInterval = 60;
  private readonly sanctuaryDuration = 24;

  private readonly enemyTypeRecentHistory: string[] = [];

  private skillCooldowns: Record<SkillId, number> = {
    'skill-1': 0,
    'skill-2': 0,
    'skill-3': 0
  };

  private elapsed = 0;
  private lastAutoSaveAt = 0;
  private pointerDown = false;

  private readonly keys = new Set<string>();
  private readonly justPressed = new Set<string>();

  private readonly ui: UIRefs;
  private readonly healthBarLayer: HTMLDivElement;
  private overlayActionHandler: (() => void) | null = null;
  private overlaySecondaryHandler: (() => void) | null = null;
  private overlayTertiaryHandler: (() => void) | null = null;
  private lastMemeAt = -99;
  private memeHideTimer: number | null = null;
  private bannerHideTimer: number | null = null;

  private readonly gameController: GameController;

  public constructor(canvas: HTMLCanvasElement, runtimeConfig: RuntimeConfig) {
    this.canvas = canvas;
    this.runtimeConfig = normalizeRuntimeConfig(runtimeConfig);
    this.healthBarLayer = this.getUI<HTMLDivElement>('#screen-healthbars');

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#420d09');
    this.scene.fog = new THREE.FogExp2('#420d09', 0.015);

    this.camera = new THREE.PerspectiveCamera(57, 1, 0.1, 320);
    this.camera.position.copy(this.cameraOffset);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.brightness;

    this.ambientLight = new THREE.AmbientLight('#fff8dc', 1.18);
    this.directionalLight = new THREE.DirectionalLight('#ffd700', 1.92);
    this.directionalLight.position.set(16, 34, 12);
    this.directionalLight.castShadow = true;
    this.directionalLight.shadow.mapSize.set(2048, 2048);
    this.directionalLight.shadow.camera.near = 0.5;
    this.directionalLight.shadow.camera.far = 180;
    this.directionalLight.shadow.camera.left = -54;
    this.directionalLight.shadow.camera.right = 54;
    this.directionalLight.shadow.camera.top = 54;
    this.directionalLight.shadow.camera.bottom = -54;
    this.scene.add(this.ambientLight, this.directionalLight);
    this.applyBrightnessSettings();

    const playerMesh = createPlayerModelUtil(this.getModelFactoryContext(), this.selectedClassId, this.localTeam, false);
    const playerHealthBar = createHealthBarUtil('#86ff8f', 0.96, 0.11, 1.95, this.healthBarLayer);

    // Shield Mesh
    const shieldGeo = new THREE.SphereGeometry(0.8, 24, 24);
    const shieldMat = new THREE.MeshStandardMaterial({
      color: '#4fc3f7',
      emissive: '#0091ea',
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    shieldMesh.visible = false;
    playerMesh.add(shieldMesh);

    this.player = {
      mesh: playerMesh,
      healthBar: playerHealthBar,
      shieldMesh: shieldMesh,
      hp: 100,
      maxHp: 100,
      shield: 0,
      qi: 100,
      speedBase: 10,
      speedBonus: 0,
      velocity: new THREE.Vector3(),
      invulnerability: 0,
      shootCooldown: 0
    };
    this.scene.add(this.player.mesh);
    this.cameraFocus.set(this.player.mesh.position.x, 0.8, this.player.mesh.position.z);

    this.ui = {
      level: this.getUI('#hud-level'),
      health: this.getUI('#hud-health'),
      shield: this.getUI('#hud-shield'),
      qi: this.getUI('#hud-qi'),
      score: this.getUI('#hud-score'),
      objective: this.getUI('#hud-objective'),
      greed: this.getUI('#hud-greed'),
      alert: this.getUI('#hud-alert'),
      window: this.getUI('#hud-window'),
      loot: this.getUI('#hud-loot'),
      redPacket: this.getUI('#hud-redpacket'),
      kills: this.getUI('#hud-kills'),
      timer: this.getUI('#hud-timer'),
      region: this.getUI('#hud-region'),
      lootQuality: this.getUI('#hud-loot-quality'),
      weapon: this.getUI('#hud-weapon'),
      power: this.getUI('#hud-power'),
      extractBanner: this.getUI('#extract-banner'),
      memeToast: this.getUI('#meme-toast'),
      overlay: this.getUI<HTMLDivElement>('#screen-overlay'),
      overlayKicker: this.getUI('#overlay-kicker'),
      overlayTitle: this.getUI('#overlay-title'),
      overlayBody: this.getUI('#overlay-body'),
      overlayAction: this.getUI<HTMLButtonElement>('#overlay-action'),
      overlaySecondary: this.getUI<HTMLButtonElement>('#overlay-secondary'),
      overlayTertiary: this.getUI<HTMLButtonElement>('#overlay-tertiary'),
      overlayPauseTools: this.getUI<HTMLDivElement>('#overlay-pause-tools'),
      overlayLevelSelect: this.getUI<HTMLSelectElement>('#overlay-level-select'),
      overlayClassSelect: this.getUI<HTMLSelectElement>('#overlay-class-select'),
      overlayModeSelect: this.getUI<HTMLSelectElement>('#overlay-mode-select'),
      overlayTeamSelect: this.getUI<HTMLSelectElement>('#overlay-team-select'),
      overlayTeamTip: this.getUI('#overlay-team-tip'),
      overlaySave: this.getUI<HTMLButtonElement>('#overlay-save-btn'),
      overlayLoad: this.getUI<HTMLButtonElement>('#overlay-load-btn'),
      skillKey: [this.getUI('#skill-1-key'), this.getUI('#skill-2-key'), this.getUI('#skill-3-key')],
      skillName: [this.getUI('#skill-1-name'), this.getUI('#skill-2-name'), this.getUI('#skill-3-name')],
      skillCd: [this.getUI('#skill-1-cd'), this.getUI('#skill-2-cd'), this.getUI('#skill-3-cd')],
      tacticalName: [
        this.getUI('#tactical-4-name'),
        this.getUI('#tactical-5-name'),
        this.getUI('#tactical-6-name'),
        this.getUI('#tactical-7-name')
      ],
      tacticalCd: [
        this.getUI('#tactical-4-cd'),
        this.getUI('#tactical-5-cd'),
        this.getUI('#tactical-6-cd'),
        this.getUI('#tactical-7-cd')
      ],
      counterCd: this.getUI('#counter-cd'),
      cultivationRank: this.getUI('#hud-cultivation-rank'),
      cultivationXp: this.getUI('#hud-cultivation-xp'),
      cultivationBonus: this.getUI('#hud-cultivation-bonus'),
      enemyThreat: this.getUI('#hud-enemy-threat'),
      redPacketFxLayer: this.getUI<HTMLDivElement>('#redpacket-fx-layer'),
      backpackOverlay: this.getUI<HTMLDivElement>('#backpack-overlay'),
      backpackList: this.getUI<HTMLDivElement>('#backpack-list'),
      backpackDetailTitle: this.getUI('#backpack-detail-title'),
      backpackDetailBody: this.getUI('#backpack-detail-body'),
      backpackUse: this.getUI<HTMLButtonElement>('#backpack-use-btn'),
      backpackClose: this.getUI<HTMLButtonElement>('#backpack-close-btn'),
      backpackStatus: this.getUI('#backpack-status')
    };

    this.ui.overlayAction.addEventListener('click', () => {
      if (this.overlayActionHandler) {
        this.overlayActionHandler();
      }
    });

    this.ui.overlaySecondary.addEventListener('click', () => {
      if (this.overlaySecondaryHandler) {
        this.overlaySecondaryHandler();
      }
    });

    this.ui.overlayTertiary.addEventListener('click', () => {
      if (this.overlayTertiaryHandler) {
        this.overlayTertiaryHandler();
      }
    });

    this.ui.overlaySave.addEventListener('click', () => this.saveProgressManual());
    this.ui.overlayLoad.addEventListener('click', () => this.loadProgressManual());
    this.ui.backpackClose.addEventListener('click', () => this.toggleBackpack(false));
    this.ui.backpackUse.addEventListener('click', () => useSelectedBackpackItemUtil(this.getBackpackContext()));
    this.ui.backpackList.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      const button = target.closest<HTMLButtonElement>('.backpack-item-btn');
      if (!button) {
        return;
      }
      const itemId = button.dataset.itemId ?? '';
      if (itemId) {
        this.selectedBackpackItemId = itemId;
        refreshBackpackOverlayUtil(this.getBackpackContext());
      }
    });
    this.ui.backpackOverlay.addEventListener('click', (event) => {
      if (event.target === this.ui.backpackOverlay) {
        toggleBackpackUtil(this.getBackpackContext(), false);
      }
    });

    this.syncSkillHud();
    this.syncTacticalHud();
    this.syncLocalTeamByMode();
    this.applyClassLoadout(true, false);
    this.emitMatchConfigChange();
    refreshBackpackOverlayUtil(this.getBackpackContext());
    this.reloadModelTemplates();
    this.onResize();
    updateHudUtil(this.getHudContext());

    this.gameController = new GameController(this as unknown as IGameState, {
      getProjectilesContext: () => this.getProjectilesContext(),
      getEnemiesContext: (projCtx) => this.getEnemiesContext(projCtx as ReturnType<typeof this.getProjectilesContext>),
      getShootingContext: () => this.getShootingContext(),
      getTacticalContext: () => this.getTacticalContext(),
      getPickupsContext: () => this.getPickupsContext(),
      getRedPacketsContext: () => this.getRedPacketsContext(),
      getExtractionContext: () => this.getExtractionContext(),
      getExplorationFogContext: () => this.getExplorationFogContext(),
      getFogVisibilityContext: () => this.getFogVisibilityContext(),
      getActorHealthBarsContext: () => this.getActorHealthBarsContext(),
      getLootCratesContext: () => this.getLootCratesContext(),
      getSpawnerContext: () => this.getSpawnerContext(),
      getLanternContext: () => this.getLanternContext(),
      getShieldVfxContext: () => this.getShieldVfxContext(),
      getCultivationContext: () => this.getCultivationContext(),
      getHudContext: () => this.getHudContext(),
      updateBullets: (ctx, dt) => updateBulletsUtil(ctx as Parameters<typeof updateBulletsUtil>[0], dt),
      updateEnemyProjectiles: (ctx, dt, explode, remove) =>
        updateEnemyProjectilesUtil(
          ctx as Parameters<typeof updateEnemyProjectilesUtil>[0],
          dt,
          explode as Parameters<typeof updateEnemyProjectilesUtil>[2],
          remove
        ),
      explodeEnemyProjectile: (ctx, p) =>
        explodeEnemyProjectileUtil(ctx as Parameters<typeof explodeEnemyProjectileUtil>[0], p as Parameters<typeof explodeEnemyProjectileUtil>[1]),
      removeEnemyProjectile: (ctx, i) =>
        removeEnemyProjectileUtil(ctx as Parameters<typeof removeEnemyProjectileUtil>[0], i),
      updateEnemies: (ctx, dt) => updateEnemiesUtil(ctx as Parameters<typeof updateEnemiesUtil>[0], dt),
      updateSummonsAndBombs: (ctx, dt) =>
        updateSummonsAndBombsUtil(ctx as Parameters<typeof updateSummonsAndBombsUtil>[0], dt),
      updateSpawner: (ctx, dt, level) =>
        updateSpawnerUtil(ctx as Parameters<typeof updateSpawnerUtil>[0], dt, level as Parameters<typeof updateSpawnerUtil>[2]),
      updateExtraction: (ctx, dt, level) =>
        updateExtractionUtil(ctx as Parameters<typeof updateExtractionUtil>[0], dt, level as Parameters<typeof updateExtractionUtil>[2]),
      updateExplorationFog: (ctx, dt) =>
        updateExplorationFogUtil(ctx as Parameters<typeof updateExplorationFogUtil>[0], dt),
      updateCircularFogVisibility: (ctx) =>
        updateCircularFogVisibilityUtil(ctx as Parameters<typeof updateCircularFogVisibilityUtil>[0]),
      updateActorHealthBars: (ctx) =>
        updateActorHealthBarsUtil(ctx as Parameters<typeof updateActorHealthBarsUtil>[0]),
      updateVfx: (vfx, dt, scene) => updateVfxModule(vfx as VfxState[], dt, scene as THREE.Scene),
      updatePickups: (ctx, dt) => updatePickupsUtil(ctx as Parameters<typeof updatePickupsUtil>[0], dt),
      updateRedPackets: (ctx, dt) =>
        updateRedPacketsUtil(ctx as Parameters<typeof updateRedPacketsUtil>[0], dt) as { redPacketDropTimer: number },
      updateLootCrates: (ctx, dt) => updateLootCratesUtil(ctx as Parameters<typeof updateLootCratesUtil>[0], dt),
      updateLantern: (ctx, dt) => updateLanternUtil(ctx as Parameters<typeof updateLanternUtil>[0], dt),
      updateShieldVfx: (ctx, dt) => updateShieldVfxUtil(ctx as Parameters<typeof updateShieldVfxUtil>[0], dt),
      updateHud: (ctx) => updateHudUtil(ctx as Parameters<typeof updateHudUtil>[0]),
      updateSpecialRules: (dt) => this.updateSpecialRules(dt),
      finishMultiplayerMatch: (reason) => this.finishMultiplayerMatch(reason),
      handleLocalPlayerLifeLoss: () => this.handleLocalPlayerLifeLoss(),
      allMatchPlayersOutOfLives: () => this.allMatchPlayersOutOfLives(),
      failLevel: (reason) => this.failLevel(reason),
      emitMeme: () => this.emitMeme(),
      saveCampaignCheckpoint: () => saveCampaignCheckpointUtil(this.getCampaignSaveContext(), this.currentLevelIndex),
      gainCultivation: (ctx, amount) => gainCultivationUtil(ctx as Parameters<typeof gainCultivationUtil>[0], amount),
      broadcastLocalRoomState: () => this.broadcastLocalRoomState()
    });
  }

  public getLevelOptions(): Array<{ index: number; name: string }> {
    return this.runtimeConfig.levels.map((level, index) => ({ index, name: level.name }));
  }

  public getClassOptions(): Array<{ id: PlayerClassId; name: string; role: string; description: string; counters: string }> {
    return (Object.values(PLAYER_CLASS_CONFIGS) as PlayerClassConfig[]).map((config) => ({
      id: config.id,
      name: config.name,
      role: config.role,
      description: config.description,
      counters: `克制：${config.counterTargets.map((id) => PLAYER_CLASS_CONFIGS[id].name).join('、')}`
    }));
  }

  public getBattleModeOptions(): Array<{ id: BattleMode; name: string; description: string }> {
    return BATTLE_MODE_OPTIONS.map((item) => ({ ...item }));
  }

  public getTeamOptions(): TeamOption[] {
    return getTeamOptionsUtil(this.getLobbyConfigContext());
  }

  public getSelectedClassId(): PlayerClassId {
    return this.selectedClassId;
  }

  public getBattleMode(): BattleMode {
    return this.battleMode;
  }

  public getPreferredTeam(): TeamId {
    return this.preferredTeam;
  }

  public canEditBattleMode(): boolean {
    return !this.roomSync || this.isRoomHost();
  }

  public getLobbyViewModel(): LobbyViewModel {
    return getLobbyViewModelUtil(this.getLobbyConfigContext());
  }

  public async createRoomAndCopyInviteLink(): Promise<void> {
    let link = this.exportInviteLink();
    const isLocalhost = link.includes('localhost') || link.includes('127.0.0.1');
    if (isLocalhost) {
      const lanIp = await getBestLocalHostForInvite();
      if (lanIp) {
        link = this.exportInviteLink(lanIp);
      }
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(link);
      } else {
        // 兼容性降级处理：非安全上下文（IP 访问）下使用 textarea 方案
        const textArea = document.createElement('textarea');
        textArea.value = link;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        textArea.style.top = '0';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        const successful = document.execCommand('copy');
        document.body.removeChild(textArea);
        if (!successful) throw new Error('execCommand failed');
      }

      if (link.includes('localhost') || link.includes('127.0.0.1')) {
        this.showBanner('邀请链接已复制。若他人无法加入，请用本机 IP 访问游戏后再复制链接。', 2800);
      } else {
        this.showBanner('邀请链接已复制（含局域网 IP），快发给队友。', 1800);
      }
    } catch (err) {
      console.warn('Clipboard copy failed, using prompt fallback', err);
      window.prompt('复制以下链接并分享给好友：', link);
    }

    this.refreshIntroOverlayIfVisible();
  }

  public getClassCounterHint(classId?: string): string {
    const normalized = this.normalizeClassId(classId);
    const klass = this.getClassConfig(normalized);
    return `${klass.name}（${klass.role}） · 主攻：${this.getPrimaryAttackLabel(normalized)} · ${klass.description} · 克制 ${klass.counterTargets.map((id) => PLAYER_CLASS_CONFIGS[id].name).join(' / ')}`;
  }

  private getPrimaryAttackLabel(classId: PlayerClassId): string {
    const pattern = this.getClassCombatStyle(classId).attackPattern;
    switch (pattern) {
      case 'meleeWave':
        return '近战剑气';
      case 'groundSpell':
        return '落地术法';
      case 'dashStrike':
        return '突进斩击';
      default:
        return '远程射击';
    }
  }

  public setSelectedClass(classId: string): void {
    const next = this.normalizeClassId(classId);
    if (next === this.selectedClassId) {
      return;
    }

    const hpRatio = this.player.maxHp > 0 ? this.player.hp / this.player.maxHp : 1;
    this.selectedClassId = next;
    this.setLocalReady(false, false);
    this.applyClassLoadout(false);
    this.player.hp = clamp(this.player.maxHp * hpRatio, 0, this.player.maxHp);
    this.refreshLocalPlayerModel();
    this.syncSkillHud();
    this.emitMatchConfigChange();
    this.showBanner(`已切换职业：${this.getClassConfig(next).name}`, 1400);
    this.broadcastLocalRoomState(true);
    this.refreshIntroOverlayIfVisible();
  }

  public setBattleMode(mode: string): void {
    if (this.roomSync && !this.isRoomHost()) {
      this.showBanner('联机中仅房主可切换模式。', 1400);
      return;
    }

    const next = this.normalizeBattleMode(mode);
    if (next === this.battleMode) {
      return;
    }

    this.battleMode = next;
    this.setLocalReady(false, false);
    this.ensurePreferredTeamAvailableForDuo();
    this.syncLocalTeamByMode();
    this.emitMatchConfigChange();
    this.showBanner(`模式切换：${next === 'duo' ? '2v2 对抗' : '乱斗模式'}`, 1500);
    this.broadcastLocalRoomState(true);
  }

  public setPreferredTeam(teamId: string): void {
    const next = this.normalizeTeamId(teamId) === 'blue' ? 'blue' : 'red';
    if (next === this.preferredTeam) {
      return;
    }

    if (this.battleMode === 'duo' && !canJoinTeamUtil(this.getLobbyConfigContext(), next)) {
      this.showBanner(`${next === 'blue' ? '青岚队' : '赤焰队'}已满员，请选择另一队。`, 1400);
      this.emitMatchConfigChange();
      return;
    }

    this.preferredTeam = next;
    this.setLocalReady(false, false);
    this.syncLocalTeamByMode();
    this.emitMatchConfigChange();
    this.showBanner(`队伍已切换：${next === 'blue' ? '青岚队' : '赤焰队'}`, 1300);
    this.broadcastLocalRoomState(true);
  }

  private normalizeClassId(value: string | null | undefined): PlayerClassId {
    return normalizeClassIdUtil(value);
  }

  private normalizeBattleMode(value: string | null | undefined): BattleMode {
    return normalizeBattleModeUtil(value);
  }

  private normalizeTeamId(value: string | null | undefined): TeamId {
    return normalizeTeamIdUtil(value);
  }

  private getClassConfig(classId = this.selectedClassId): PlayerClassConfig {
    return getClassConfigUtil(classId);
  }

  private getClassVisualStyle(classId = this.selectedClassId): ClassVisualStyle {
    return getClassVisualStyleUtil(classId);
  }

  private getClassCombatStyle(classId = this.selectedClassId): ClassCombatStyle {
    return getClassCombatStyleUtil(classId);
  }

  private getLobbyConfigContext() {
    return {
      roomSync: this.roomSync,
      roomId: this.roomId,
      roomHostId: this.roomHostId,
      localPlayerId: this.localPlayerId,
      battleMode: this.battleMode,
      localTeam: this.localTeam,
      preferredTeam: this.preferredTeam,
      maxPlayers: this.maxPlayers,
      roomRoster: this.roomRoster,
      getLocalRosterMember: () => this.getLocalRosterMember(),
      isRoomHost: () => this.isRoomHost()
    };
  }

  private ensurePreferredTeamAvailableForDuo(): void {
    ensurePreferredTeamAvailableForDuoUtil({ ...this.getLobbyConfigContext(), setPreferredTeam: (v) => { this.preferredTeam = v; } });
  }

  private syncLocalTeamByMode(): void {
    this.localTeam = this.battleMode === 'duo' ? (this.preferredTeam === 'blue' ? 'blue' : 'red') : 'free';
  }

  private emitMatchConfigChange(): void {
    if (this.paused && this.state === 'running') {
      this.syncPauseTools();
    }
    window.dispatchEvent(
      new CustomEvent('horse-game-config-change', {
        detail: {
          classId: this.selectedClassId,
          battleMode: this.battleMode,
          preferredTeam: this.preferredTeam,
          localTeam: this.localTeam,
          ready: this.localReady,
          livesLeft: this.livesLeft
        }
      })
    );
    this.refreshIntroOverlayIfVisible();
  }

  private getCultivationRankByStage(stage: number): string {
    const safe = Math.round(clamp(stage, 0, CULTIVATION_STAGES.length - 1));
    return CULTIVATION_STAGES[safe].rank;
  }

  private getLocalRosterMember(): RoomRosterMember {
    return {
      id: this.localPlayerId,
      name: this.localPlayerName,
      classId: this.selectedClassId,
      mode: this.battleMode,
      teamId: this.localTeam,
      levelIndex: this.currentLevelIndex >= 0 ? this.currentLevelIndex : -1,
      ready: this.localReady,
      livesLeft: this.livesLeft,
      score: Math.round(this.score),
      pvpKills: this.pvpKills,
      pvpDeaths: this.pvpDeaths,
      pvpAssists: this.pvpAssists,
      cultivationStage: this.cultivationStage,
      redPacketAmount: this.redPacketAmount,
      updatedAt: Date.now()
    };
  }

  private getLiveLobbyMembers(maxAgeMs = 45000): RoomRosterMember[] {
    return getLiveLobbyMembersUtil(this.getLobbyConfigContext(), maxAgeMs);
  }

  private validateRoomStartReadiness(members = this.getLiveLobbyMembers()): { ok: boolean; reason: string } {
    return validateRoomStartReadinessUtil(this.getLobbyConfigContext(), members);
  }

  private setLocalReady(ready: boolean, showBanner = true): void {
    if (this.localReady === ready) {
      if (this.state === 'menu') {
        this.refreshIntroOverlayIfVisible();
      }
      return;
    }
    this.localReady = ready;
    if (showBanner) {
      this.showBanner(ready ? '已准备，等待房主开始。' : '已取消准备，可继续调整配置。', 1400);
    }
    this.emitMatchConfigChange();
    this.broadcastLocalRoomState(true);
  }

  private refreshIntroOverlayIfVisible(): void {
    if (this.state === 'menu' && this.ui.overlay.style.display !== 'none') {
      this.showIntroOverlay();
    }
    // 同时也根据状态更新大厅侧边栏的显示/隐藏（战斗开始后隐藏）
    const rightHud = document.querySelector('.hud-right') as HTMLElement;
    if (rightHud) {
      rightHud.style.display = this.state === 'running' ? 'none' : 'grid';
    }
  }

  private buildLobbyStatusText(): string {
    return buildLobbyStatusTextUtil(this.getLobbyConfigContext());
  }

  private applyClassLoadout(resetHealth: boolean, resetWeaponStats = true): void {
    applyClassLoadoutUtil(
      {
        player: this.player,
        weaponDamage: this.weaponDamage,
        shootInterval: this.shootInterval,
        setWeaponDamage: (v) => { this.weaponDamage = v; },
        setShootInterval: (v) => { this.shootInterval = v; }
      },
      this.selectedClassId,
      resetHealth,
      resetWeaponStats
    );
  }

  private refreshLocalPlayerModel(): void {
    const position = this.player.mesh.position.clone();
    const rotation = this.player.mesh.rotation.y;
    this.scene.remove(this.player.mesh);
    const newPlayerMesh = createPlayerModelUtil(this.getModelFactoryContext(), this.selectedClassId, this.localTeam, false);
    // Re-add shield mesh to the new player mesh
    newPlayerMesh.add(this.player.shieldMesh);
    this.player.mesh = newPlayerMesh;
    this.player.mesh.position.copy(position);
    this.player.mesh.rotation.y = rotation;
    this.scene.add(this.player.mesh);
  }

  private getClassCounterMultiplier(attackerClassId: PlayerClassId, defenderClassId: PlayerClassId): number {
    return getClassCounterMultiplierUtil(attackerClassId, defenderClassId);
  }

  private computePvpDamage(baseDamage: number, attackerClassId: PlayerClassId, defenderClassId: PlayerClassId): number {
    return computePvpDamageUtil(baseDamage, attackerClassId, defenderClassId);
  }

  private get pvpDebug(): boolean {
    if (typeof window === 'undefined') return false;
    const w = window as { PVP_DEBUG?: boolean };
    return w.PVP_DEBUG === true || (w.PVP_DEBUG !== false && this.matchUsesRoomRules && this.remotePlayers.size > 0);
  }

  private canDamageRemotePlayer(remote: RemotePlayerState): boolean {
    if (remote.levelIndex !== this.currentLevelIndex || !remote.alive) {
      if (this.pvpDebug) {
        console.log('[PvP] canDamageRemote NO:', remote.id, { remoteLevel: remote.levelIndex, myLevel: this.currentLevelIndex, alive: remote.alive });
      }
      return false;
    }

    if (remote.stealthActive && this.isHostileTeam(remote.teamId)) {
      if (this.pvpDebug) console.log('[PvP] canDamageRemote NO: stealth', remote.id);
      return false;
    }

    if (this.battleMode !== 'duo') {
      return true;
    }

    const ok = remote.teamId === 'free' || this.localTeam === 'free' || remote.teamId !== this.localTeam;
    if (this.pvpDebug && !ok) console.log('[PvP] canDamageRemote NO: same team', remote.id, { remoteTeam: remote.teamId, myTeam: this.localTeam });
    return ok;
  }

  private isHostileTeam(teamId: TeamId): boolean {
    if (this.battleMode !== 'duo') {
      return true;
    }
    return teamId === 'free' || this.localTeam === 'free' || teamId !== this.localTeam;
  }

  private resolveLevelWorldSeed(levelIndex: number): number {
    if (this.roomSync) {
      if (this.isRoomHost()) {
        if (typeof this.pendingLevelWorldSeed === 'number' && this.pendingLevelWorldSeed > 0) {
          return this.pendingLevelWorldSeed;
        }
        const generated = createLevelWorldSeedUtil(levelIndex);
        this.pendingLevelWorldSeed = generated;
        return generated;
      }

      if (typeof this.pendingLevelWorldSeed === 'number' && this.pendingLevelWorldSeed > 0) {
        return this.pendingLevelWorldSeed;
      }
    }

    return createLevelWorldSeedUtil(levelIndex);
  }

  private resetLevelWorldSeed(seed: number): void {
    resetLevelWorldSeedUtil(this.worldRngState, seed);
  }

  private worldRandom(): number {
    return worldRandomUtil(this.worldRngState);
  }

  private worldRange(min: number, max: number): number {
    return worldRangeUtil(this.worldRngState, min, max);
  }

  private worldInt(maxExclusive: number): number {
    return worldIntUtil(this.worldRngState, maxExclusive);
  }

  private pickWorldRandom<T>(items: readonly T[]): T {
    return pickWorldRandomUtil(this.worldRngState, items);
  }

  public saveProgressManual(): void {
    if (this.currentLevelIndex < 0) {
      this.showBanner('尚未开始战役，无法存档。', 1500);
      return;
    }
    saveCampaignCheckpointUtil(this.getCampaignSaveContext(), this.currentLevelIndex);
    this.lastAutoSaveAt = this.elapsed;
    this.showBanner(`手动存档成功：第 ${this.currentLevelIndex + 1} 关`, 1600);
  }

  public loadProgressManual(): void {
    if (this.roomSync && !this.isRoomHost()) {
      this.showBanner('联机中仅房主可读取并同步存档。', 1700);
      return;
    }
    const save = loadCampaignCheckpointUtil(this.getCampaignSaveContext());
    if (!save) {
      this.showBanner('未找到可读取的存档。', 1500);
      return;
    }
    continueCampaignFromSaveUtil(this.getCampaignSaveContext());
  }

  public startFromLevel(levelIndex: number): void {
    if (this.roomSync && !this.isRoomHost()) {
      this.showBanner('联机中仅房主可切换关卡。', 1500);
      return;
    }
    const safeIndex = Math.round(clamp(levelIndex, 0, this.runtimeConfig.levels.length - 1));
    if (this.roomSync && this.state === 'menu') {
      const readiness = this.validateRoomStartReadiness();
      if (!readiness.ok) {
        this.showBanner(readiness.reason, 1800);
        this.refreshIntroOverlayIfVisible();
        return;
      }
    }
    this.startCampaignFromLevel(safeIndex);
  }

  public exportInviteLink(hostOverride?: string): string {
    // 如果当前还没有加入任何房间，才创建房间并以房主身份连接
    if (!this.roomSync) {
      if (!this.roomId) {
        this.roomId = createRoomCode();
      }
      // 只有在没有 roomSync 的情况下才以房主身份连接
      this.connectToRoom(this.roomId, 'HOST', { preferHost: true });
    }
    // 注意：不修改 roomHostId，避免将客人变成房主

    const url = new URL(window.location.href);
    if (hostOverride) {
      url.hostname = hostOverride;
      url.port = window.location.port || '';
    }
    const levelIndex = this.currentLevelIndex >= 0 ? this.currentLevelIndex : 0;
    url.searchParams.set('join', '1');
    url.searchParams.set('room', this.roomId);
    // 始终使用 'HOST' 作为 host 参数，因为 PeerJS 中房主的 peerId 始终以 HOST 结尾
    url.searchParams.set('host', 'HOST');
    url.searchParams.set('level', String(levelIndex + 1));
    url.searchParams.set('ts', String(Date.now()));
    return url.toString();
  }

  public tryJoinFromUrl(): void {
    const params = new URLSearchParams(window.location.search);
    const roomId = params.get('room');
    const hostId = params.get('host');
    if (roomId) {
      this.connectToRoom(roomId, hostId ?? 'HOST', { preferHost: false });
    }

    if (params.get('join') !== '1') {
      return;
    }

    const levelRaw = Number(params.get('level') ?? 1);
    const levelIndex = clamp(Math.floor(levelRaw) - 1, 0, this.runtimeConfig.levels.length - 1);
    this.ui.overlayLevelSelect.value = String(levelIndex);
    this.setLocalReady(false, false);
    this.showBanner(`已通过邀请链接加入房间 ${this.roomId || '默认房间'}，请准备后等待房主开始。`, 3000);
    this.refreshIntroOverlayIfVisible();
  }

  public isRoomHost(): boolean {
    return this.roomHostId === this.localPlayerId;
  }

  public leaveRoomToSingleMode(showBanner = true): void {
    if (this.roomSyncInterval) {
      window.clearInterval(this.roomSyncInterval);
      this.roomSyncInterval = null;
    }
    if (this.roomSync) {
      this.roomSync.dispose(true);
      this.roomSync = null;
    }

    this.clearRemotePlayers();
    this.roomRoster.clear();
    this.matchParticipantIds.clear();
    this.handledDamageEventIds.clear();
    this.handledEliminationEventIds.clear();

    if (this.localPlayerId === 'HOST') {
      this.localPlayerId = createSessionId('player');
    }
    this.roomId = '';
    this.roomHostId = this.localPlayerId;
    this.localReady = false;
    this.matchUsesRoomRules = false;
    this.pendingLevelWorldSeed = null;
    this.battleMode = 'brawl';
    this.preferredTeam = 'red';
    this.localTeam = 'free';

    this.emitMatchConfigChange();
    if (showBanner) {
      this.showBanner('已退出联机大厅，返回单机模式。', 1400);
    }
    this.refreshIntroOverlayIfVisible();
  }

  private connectToRoom(roomId: string, hostId: string, options?: ConnectToRoomOptions): void {
    connectToRoomUtil(() => this.getMultiplayerContext(), roomId, hostId, options);
  }

  private createLocalRoomSnapshot(): MultiplayerStateSnapshot {
    return createLocalRoomSnapshotUtil(this.getMultiplayerContext());
  }

  private broadcastLocalRoomState(force = false): void {
    broadcastLocalRoomStateUtil(this.getMultiplayerContext(), force);
  }

  private updateRemotePlayers(dt: number): void {
    updateRemotePlayersUtil(this.getMultiplayerContext(), dt);
  }

  private removeRemotePlayer(playerId: string, removeRoster = true): void {
    removeRemotePlayerUtil(this.getMultiplayerContext(), playerId, removeRoster);
  }

  private clearRemotePlayers(): void {
    clearRemotePlayersUtil(this.getMultiplayerContext());
  }

  private sendEliminationEvent(victimId: string, killerId: string | undefined, assistantIds: string[]): void {
    sendEliminationEventUtil(this.getMultiplayerContext(), victimId, killerId, assistantIds);
  }

  private sendPlayerDamageToRemote(targetPlayerId: string, damage: number): void {
    sendPlayerDamageToRemoteUtil(this.getMultiplayerContext(), targetPlayerId, damage);
  }

  public setTouchMovement(x: number, z: number): void {
    this.touchX = x;
    this.touchZ = z;
  }

  public triggerPrimaryAttack(active: boolean): void {
    this.pointerDown = active;
    if (active) {
      tryShootUtil(this.getShootingContext(), this.respawnTimer, this.livesLeft);
    }
  }

  public triggerSkill(skillKey: string): void {
    if (this.state !== 'running' || this.paused) {
      return;
    }

    if (skillKey === 'KeyR') {
      const projCtx = this.getProjectilesContext();
      tryCounterSkillUtil(
        this.getShootingContext(),
        this.counterCooldown,
        this.player.qi,
        (i) => removeEnemyProjectileUtil(projCtx, i),
        this.enemyProjectiles
      );
      return;
    }

    if (skillKey === 'KeyB') {
      this.toggleBackpack(!this.backpackOpen);
      return;
    }

    const skill = this.runtimeConfig.skills.find((s) => s.key === skillKey);
    if (skill) {
      let input = this.tempA.set(this.touchX, 0, this.touchZ);
      if (input.lengthSq() < 0.0001) {
        input = this.getMovementInput();
      }
      castSkillUtil(this.getShootingContext(), skill, input);
    }

    for (let i = 0; i < this.tacticalSlots.length; i += 1) {
      if (this.tacticalSlots[i].key === skillKey) {
        this.tryUseTacticalSlot(i);
      }
    }
  }

  public getBrightness(): number {
    return this.brightness;
  }

  public setBrightness(value: number): void {
    this.brightness = clamp(value, 0.7, 1.9);
    this.applyBrightnessSettings();
  }

  private applyBrightnessSettings(): void {
    const levelFactor = this.currentLevel ? 1 + this.currentLevel.id * 0.03 : 1;
    this.renderer.toneMappingExposure = this.brightness * levelFactor;
    this.ambientLight.intensity = 1.15 * this.brightness;
    this.directionalLight.intensity = 1.62 * this.brightness;
  }

  public boot(): void {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('pvp_debug') === '1') {
      (window as { PVP_DEBUG?: boolean }).PVP_DEBUG = true;
      console.log('[PvP] Debug enabled. PvP damage flow will be logged. Disable: window.PVP_DEBUG = false');
    }
    this.bindEvents();
    this.showInitialOverlay();
    this.clock.start();
    this.animate();
  }

  public shouldShowSaveButton(): boolean {
    return this.currentLevelIndex >= 0;
  }

  private showInitialOverlay(): void {
    showInitialOverlayUtil(this.getOverlayContext());
  }

  public setPaused(paused: boolean): void {
    if (this.paused === paused) {
      return;
    }

    this.paused = paused;
    if (this.isRoomHost()) {
      this.isHostPaused = paused;
    }
    window.dispatchEvent(new CustomEvent('horse-game-pause-change', { detail: { paused: this.paused, state: this.state } }));
  }

  public isPaused(): boolean {
    return this.paused;
  }

  private setStateInternal(s: string): void {
    this.state = s as GameState;
  }

  public isRunning(): boolean {
    return this.state === 'running';
  }

  public togglePauseMenu(): void {
    if (this.state !== 'running') {
      return;
    }

    if (this.backpackOpen) {
      this.toggleBackpack(false);
    }

    if (this.paused) {
      this.resumeFromPause();
      return;
    }

    this.openPauseOverlay();
  }

  public resumeFromPause(): void {
    if (this.state !== 'running' || !this.paused) {
      return;
    }

    this.setPaused(false);
    this.hideOverlay();
    this.showBanner('继续行动', 900);
  }

  public exitToMenu(): void {
    this.setPaused(false);
    this.toggleBackpack(false);
    if (this.isRoomHost()) {
      this.roomSync?.sendReset();
    }
    this.clearLevel();
    this.clearRemotePlayers();
    this.currentLevel = null;
    this.currentLevelIndex = -1;
    this.state = 'menu';
    this.timer = 0;
    this.lootCollected = 0;
    this.kills = 0;
    this.extractionUnlocked = false;
    this.extractionProgress = 0;
    this.player.healthBar.root.style.display = 'none';
    this.hideOverlay();
    updateHudUtil(this.getHudContext());
    this.showInitialOverlay();
    window.dispatchEvent(new CustomEvent('horse-game-state-change', { detail: { state: this.state } }));
  }

  private openPauseOverlay(): void {
    openPauseOverlayUtil(this.getOverlayContext());
  }

  private syncPauseTools(): void {
    syncPauseToolsUtil(this.getOverlayContext());
  }

  private setPauseToolsVisible(visible: boolean): void {
    this.ui.overlayPauseTools.style.display = visible ? 'grid' : 'none';
  }

  private toggleBackpack(open: boolean): void {
    toggleBackpackUtil(this.getBackpackContext(), open);
  }

  private getExplorationFogContext() {
    return {
      levelRegions: this.levelRegions,
      playerPosition: this.player.mesh.position,
      getRegionByPosition: (pos: THREE.Vector3) => this.getRegionByPosition(pos)
    };
  }

  private getFogVisibilityContext() {
    return {
      playerPosition: this.player.mesh.position,
      enemies: this.enemies,
      remotePlayers: this.remotePlayers,
      enemyProjectiles: this.enemyProjectiles,
      lootCrates: this.lootCrates,
      pickups: this.pickups,
      runes: this.runes,
      fogVisibleRadius: this.fogVisibleRadius,
      fogFadeRadius: this.fogFadeRadius
    };
  }

  private getActorHealthBarsContext() {
    return {
      player: this.player,
      enemies: this.enemies,
      remotePlayers: this.remotePlayers,
      camera: this.camera,
      canvas: this.canvas,
      tempVec: this.tempD,
      state: this.state,
      livesLeft: this.livesLeft
    };
  }

  private getCultivationContext() {
    const self = this;
    return {
      get cultivationXp() { return self.cultivationXp; },
      set cultivationXp(v: number) { self.cultivationXp = v; },
      get cultivationStage() { return self.cultivationStage; },
      set cultivationStage(v: number) { self.cultivationStage = v; },
      get cultivationStageFloor() { return self.cultivationStageFloor; },
      set cultivationStageFloor(v: number) { self.cultivationStageFloor = v; },
      playerPosition: this.player.mesh.position,
      scene: this.scene,
      vfx: this.vfx,
      getClassCombatStyle: () => this.getClassCombatStyle(),
      showBanner: (msg: string, duration: number) => this.showBanner(msg, duration),
      emitMeme: () => this.emitMeme()
    };
  }

  private getSpawnerContext() {
    return {
      spawnTimer: this.spawnTimer,
      enemiesCount: this.enemies.length,
      greed: this.greed,
      alert: this.alert,
      frenzy: this.frenzy,
      enemyThreat: this.enemyThreat,
      worldRandom: () => this.worldRandom(),
      spawnEnemy: (isBoss: boolean) => spawnEnemyUtil(this.getEnemySpawnContext(), isBoss)
    };
  }

  private getExtractionContext() {
    const self = this;
    return {
      extractionZones: this.extractionZones,
      extractionUnlocked: this.extractionUnlocked,
      activeExtraction: this.activeExtraction,
      windowsUsed: this.windowsUsed,
      windowTimer: this.windowTimer,
      frenzy: this.frenzy,
      extractionProgress: this.extractionProgress,
      playerPosition: this.player.mesh.position,
      enemies: this.enemies,
      elapsed: this.elapsed,
      isExtractionReady: () => self.isExtractionReady(),
      finishLevel: () => self.finishLevel(),
      showBanner: (msg: string, duration: number) => self.showBanner(msg, duration),
      emitMeme: () => self.emitMeme()
    };
  }

  private getProjectilesContext() {
    return {
      scene: this.scene,
      vfx: this.vfx,
      bullets: this.bullets,
      enemyProjectiles: this.enemyProjectiles,
      obstacles: this.obstacles,
      enemies: this.enemies,
      remotePlayers: this.remotePlayers,
      player: this.player,
      tempC: this.tempC,
      tempB: this.tempB,
      segmentHitsCircle: (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, r: number) =>
        this.segmentHitsCircle(a, b, c, r),
      removeEnemy: (i: number) => removeEnemyUtil(this.getEnemySpawnContext(), i),
      damagePlayer: (amount: number) => this.damagePlayer(amount),
      canDamageRemotePlayer: (r: RemotePlayerState) => this.canDamageRemotePlayer(r),
      computePvpDamage: (dmg: number, a: string, b: string) =>
        this.computePvpDamage(dmg, a as PlayerClassId, b as PlayerClassId),
      sendPlayerDamageToRemote: (id: string, dmg: number) => this.sendPlayerDamageToRemote(id, dmg),
      selectedClassId: this.selectedClassId
    };
  }

  private getEnemiesContext(projCtx: Parameters<typeof updateBulletsUtil>[0]) {
    return {
      enemies: this.enemies,
      playerPosition: this.player.mesh.position,
      enemyThreat: this.enemyThreat,
      fogVisibleRadius: this.fogVisibleRadius,
      tempA: this.tempA,
      lantern: this.lantern,
      remotePlayers: this.remotePlayers,
      currentLevelIndex: this.currentLevelIndex,
      isStealthActive: () => this.isStealthActive(),
      damagePlayer: (amount: number) => this.damagePlayer(amount),
      removeEnemy: (i: number) => removeEnemyUtil(this.getEnemySpawnContext(), i),
      spawnEnemyProjectile: (
        enemy: EnemyState,
        speed: number,
        damage: number,
        sideBias?: number,
        hitRadius?: number,
        splashRadius?: number
      ) => spawnEnemyProjectileUtil(projCtx, enemy, speed, damage, sideBias, hitRadius, splashRadius),
      resolveObstacleCollision: (pos: THREE.Vector3, radius: number) =>
        this.resolveObstacleCollision(pos, radius),
      resolveDynamicCollision: (
        a: THREE.Vector3,
        ra: number,
        b: THREE.Vector3,
        rb: number,
        factor: number
      ) => this.resolveDynamicCollision(a, ra, b, rb, factor),
      scene: this.scene,
      vfx: this.vfx
    };
  }

  private getShootingContext() {
    return {
      state: this.state,
      scene: this.scene,
      vfx: this.vfx,
      player: this.player,
      enemies: this.enemies,
      remotePlayers: this.remotePlayers,
      bullets: this.bullets,
      selectedClassId: this.selectedClassId,
      pvpDebug: Boolean(typeof window !== 'undefined' && (window as { PVP_DEBUG?: boolean }).PVP_DEBUG),
      weaponDamage: this.weaponDamage,
      damageBonus: this.damageBonus,
      shootInterval: this.shootInterval,
      volleyTimer: this.volleyTimer,
      cultivationStage: this.cultivationStage,
      cultivationStageFloor: this.cultivationStageFloor,
      currentLevel: this.currentLevel,
      getClassCombatStyle: () => this.getClassCombatStyle(),
      getCultivationCombatStage: () => this.getCultivationCombatStage(),
      getShotCount: () => this.getShotCount(),
      getAimDirection: () => this.getAimDirection(),
      getMovementInput: () => this.getMovementInput(),
      getAimGroundPoint: (maxDistance: number) => this.getAimGroundPoint(maxDistance),
      segmentHitsCircle: (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, r: number) =>
        this.segmentHitsCircle(a, b, c, r),
      removeEnemy: (i: number) => removeEnemyUtil(this.getEnemySpawnContext(), i),
      canDamageRemotePlayer: (r: RemotePlayerState) => this.canDamageRemotePlayer(r),
      computePvpDamage: (dmg: number, a: string, b: string) =>
        this.computePvpDamage(dmg, a as PlayerClassId, b as PlayerClassId),
      sendPlayerDamageToRemote: (id: string, dmg: number) => this.sendPlayerDamageToRemote(id, dmg),
      healPlayer: (amount: number) => this.healPlayer(amount),
      breakStealthByAttack: () => this.breakStealthByAttack(),
      isStealthActive: () => this.isStealthActive(),
      resolveObstacleCollision: (pos: THREE.Vector3, radius: number) =>
        this.resolveObstacleCollision(pos, radius),
      createLanternField: (radius: number, duration: number, skillColor: string) =>
        createLanternFieldUtil(this.getLanternContext(), radius, duration, skillColor),
      showBanner: (msg: string, duration?: number) => this.showBanner(msg, duration ?? 1200),
      emitMeme: () => this.emitMeme(),
      addAlert: (delta: number) => {
        this.alert = clamp(this.alert + delta, 0, 100);
      },
      getSkillCooldown: (skillId: string) => this.skillCooldowns[skillId as SkillId] ?? 0,
      setSkillCooldown: (skillId: string, value: number) => {
        this.skillCooldowns[skillId as SkillId] = value;
      },
      setCounterWindow: (value: number) => {
        this.counterWindow = Math.max(this.counterWindow, value);
      },
      setCounterCooldown: (value: number) => {
        this.counterCooldown = value;
      },
      setPlayerInvulnerability: (value: number) => {
        this.player.invulnerability = Math.max(this.player.invulnerability, value);
      },
      setPlayerVelocity: (v: THREE.Vector3) => {
        this.player.velocity.copy(v);
      },
      setCameraDashRecovery: (value: number) => {
        this.cameraDashRecovery = Math.max(this.cameraDashRecovery, value);
      },
      addCameraLookOffset: (delta: THREE.Vector3) => {
        this.cameraLookOffset.add(delta);
      },
      setPlayerShootCooldown: (value: number) => {
        this.player.shootCooldown = value;
      },
      setPlayerQi: (value: number) => {
        this.player.qi = value;
      }
    };
  }

  private getPickupsContext() {
    return {
      pickups: this.pickups,
      playerPosition: this.player.mesh.position,
      fogVisibleRadius: this.fogVisibleRadius,
      elapsed: this.elapsed,
      applyPickup: (p: PickupState) => this.applyPickup(p)
    };
  }

  private getOverlayContext(): IOverlayContext {
    return {
      ui: this.ui,
      state: this.state,
      paused: this.paused,
      currentLevel: this.currentLevel,
      currentLevelIndex: this.currentLevelIndex,
      runtimeConfig: this.runtimeConfig,
      selectedClassId: this.selectedClassId,
      battleMode: this.battleMode,
      preferredTeam: this.preferredTeam,
      roomSync: this.roomSync,
      localReady: this.localReady,
      resumeFromPause: () => this.resumeFromPause(),
      setOverlayHandlers: (action, secondary, tertiary) => {
        this.overlayActionHandler = action;
        this.overlaySecondaryHandler = secondary;
        this.overlayTertiaryHandler = tertiary;
      },
      loadCampaignCheckpoint: () => loadCampaignCheckpointUtil(this.getCampaignSaveContext()),
      getClassConfig: () => this.getClassConfig(),
      getPrimaryAttackLabel: (id) => this.getPrimaryAttackLabel(id as PlayerClassId),
      getClassOptions: () => this.getClassOptions(),
      getBattleModeOptions: () => this.getBattleModeOptions(),
      getTeamOptions: () => this.getTeamOptions(),
      buildLobbyStatusText: () => this.buildLobbyStatusText(),
      validateRoomStartReadiness: () => this.validateRoomStartReadiness(),
      isRoomHost: () => this.isRoomHost(),
      setPaused: (p) => this.setPaused(p),
      setPauseToolsVisible: (v) => this.setPauseToolsVisible(v),
      showBanner: (msg, dur) => this.showBanner(msg, dur),
      hideOverlay: () => hideOverlayUtil(this.getOverlayContext()),
      startFromLevel: (i) => this.startFromLevel(i),
      startCampaignFromLevel: (i) => this.startCampaignFromLevel(i),
      startCampaign: () => this.startCampaign(),
      setLocalReady: (r, b) => this.setLocalReady(r, b),
      createRoomAndCopyInviteLink: () => this.createRoomAndCopyInviteLink(),
      continueCampaignFromSave: () => continueCampaignFromSaveUtil(this.getCampaignSaveContext()),
      exportInviteLink: () => this.exportInviteLink(),
      leaveRoomToSingleMode: () => this.leaveRoomToSingleMode(true),
      toggleBackpack: (o) => this.toggleBackpack(o)
    };
  }

  private getLevelFlowContext(): ILevelFlowContext {
    const overlay = this.getOverlayContext();
    return {
      ...overlay,
      state: this.state,
      currentLevel: this.currentLevel,
      currentLevelIndex: this.currentLevelIndex,
      runtimeConfig: this.runtimeConfig,
      timer: this.timer,
      kills: this.kills,
      score: this.score,
      campaignKills: this.campaignKills,
      campaignLoot: this.campaignLoot,
      campaignMaxGreed: this.campaignMaxGreed,
      weaponTier: this.weaponTier,
      powerStacks: this.powerStacks,
      greed: this.greed,
      alert: this.alert,
      frenzy: this.frenzy,
      redPacketAmount: this.redPacketAmount,
      matchUsesRoomRules: this.matchUsesRoomRules,
      battleMode: this.battleMode,
      livesLeft: this.livesLeft,
      respawnTimer: this.respawnTimer,
      lastDamageFromPlayerId: this.lastDamageFromPlayerId,
      recentPvpDamageByAttacker: this.recentPvpDamageByAttacker,
      player: this.player,
      localPlayerId: this.localPlayerId,
      setPaused: (p) => this.setPaused(p),
      toggleBackpack: (o) => this.toggleBackpack(o),
      setState: (s) => this.setStateInternal(s),
      setMatchUsesRoomRules: (v) => { this.matchUsesRoomRules = v; },
      setLocalReady: (r, b) => this.setLocalReady(r, b),
      addScore: (a) => { this.score += a; },
      addCampaignKills: (a) => { this.campaignKills += a; },
      setCampaignMaxGreed: (v) => { this.campaignMaxGreed = v; },
      setRespawnTimer: (v) => { this.respawnTimer = v; },
      setLivesLeft: (v) => { this.livesLeft = v; },
      setPvpDeaths: (fn) => { this.pvpDeaths = fn(this.pvpDeaths); },
      setLastDamageFromPlayerId: (id) => { this.lastDamageFromPlayerId = id; },
      clearRecentPvpDamageByAttacker: () => this.recentPvpDamageByAttacker.clear(),
      setPlayerHp: (v) => { this.player.hp = v; },
      setPlayerShield: (v) => { this.player.shield = v; },
      setPlayerQi: (v) => { this.player.qi = v; },
      setPlayerVisible: (v) => { this.player.mesh.visible = v; },
      setPlayerPosition: (x, y, z) => this.player.mesh.position.set(x, y, z),
      setPlayerInvulnerability: (v) => { this.player.invulnerability = v; },
      getClassConfig: () => this.getClassConfig(),
      getCurrentMatchParticipants: () => this.getCurrentMatchParticipants(),
      getCultivationRankByStage: (s) => this.getCultivationRankByStage(s),
      sendEliminationEvent: (v, k, a) => this.sendEliminationEvent(v, k, a),
      broadcastLocalRoomState: (f) => this.broadcastLocalRoomState(f),
      startLevel: (i) => this.startLevel(i),
      startCampaign: () => this.startCampaign(),
      finishCampaign: () => finishCampaignUtil(this.getLevelFlowContext()),
      exitToMenu: () => this.exitToMenu(),
      clearCampaignCheckpoint: () => clearCampaignCheckpointUtil(),
      randomPosition: (mapSize, margin) => {
        const v = this.randomPosition(mapSize, margin);
        return { x: v.x, y: v.y, z: v.z };
      }
    };
  }

  private getEnemySpawnContext(): IEnemySpawnContext {
    return {
      currentLevel: this.currentLevel,
      currentLevelIndex: this.currentLevelIndex,
      runtimeConfig: this.runtimeConfig,
      enemyThreat: this.enemyThreat,
      enemyTypeRecentHistory: this.enemyTypeRecentHistory,
      levelRegions: this.levelRegions,
      enemies: this.enemies,
      vfx: this.vfx,
      pickups: this.pickups,
      scene: this.scene,
      healthBarLayer: this.healthBarLayer,
      worldRandom: () => this.worldRandom(),
      worldInt: (max) => this.worldInt(max),
      pickWorldRandom: (arr) => this.pickWorldRandom(arr),
      randomSpawnPosition: () => this.randomSpawnPosition(),
      getRegionByPosition: (pos) => this.getRegionByPosition(pos),
      createEnemyModel: (et, boss) => createEnemyModelUtil(this.getModelFactoryContext(), et, boss),
      getCultivationContext: () => this.getCultivationContext(),
      showBanner: (msg, dur) => this.showBanner(msg, dur),
      emitMeme: (key) => this.emitMeme(key as EventMemeKey),
      unlockExtraction: () => this.unlockExtraction(),
      addKill: () => { this.kills += 1; },
      addScore: (a) => { this.score += a; },
      setBossSpawned: (v) => { this.bossSpawned = v; },
      setBossDefeated: (v) => { this.bossDefeated = v; },
      getLootCollected: () => this.lootCollected,
      getBossSpawned: () => this.bossSpawned
    };
  }

  private getModelFactoryContext(): IModelFactoryContext {
    return {
      playerTemplate: this.playerTemplate,
      enemyTemplate: this.enemyTemplate,
      bossTemplate: this.bossTemplate,
      enemyTypeTemplates: this.enemyTypeTemplates,
      getClassVisualStyle: (id) => this.getClassVisualStyle(id)
    };
  }

  private getBackpackContext(): IBackpackContext {
    return {
      backpack: this.backpack,
      selectedBackpackItemId: this.selectedBackpackItemId,
      setSelectedBackpackItemId: (id) => { this.selectedBackpackItemId = id; },
      getBackpackOpen: () => this.backpackOpen,
      setBackpackOpen: (open) => {
        this.backpackOpen = open;
        if (!open) {
          this.pointerDown = false;
          this.keys.clear();
          this.justPressed.clear();
        }
      },
      state: this.state,
      player: this.player,
      scene: this.scene,
      vfx: this.vfx,
      damageBonus: this.damageBonus,
      powerStacks: this.powerStacks,
      setDamageBonus: (fn) => { this.damageBonus = fn(this.damageBonus); },
      setPowerStacks: (fn) => { this.powerStacks = fn(this.powerStacks); },
      ui: {
        backpackOverlay: this.ui.backpackOverlay,
        backpackList: this.ui.backpackList,
        backpackDetailTitle: this.ui.backpackDetailTitle,
        backpackDetailBody: this.ui.backpackDetailBody,
        backpackUse: this.ui.backpackUse,
        backpackStatus: this.ui.backpackStatus
      },
      sanctuary: this.sanctuary,
      isInsideSanctuary: () => isInsideSanctuaryUtil(this.getSanctuaryContext()),
      showBanner: (msg, dur) => this.showBanner(msg, dur),
      emitMeme: (key) => this.emitMeme(key as EventMemeKey),
      clearKeysAndPointer: () => {
        this.pointerDown = false;
        this.keys.clear();
        this.justPressed.clear();
      }
    };
  }

  private getCampaignSaveContext() {
    return {
      levelsLength: this.runtimeConfig.levels.length,
      normalizeClassId: (v: string | null | undefined) => this.normalizeClassId(v),
      normalizeBattleMode: (v: string | null | undefined) => this.normalizeBattleMode(v),
      normalizeTeamId: (v: string | null | undefined) => this.normalizeTeamId(v),
      getClassConfig: (id?: PlayerClassId) => this.getClassConfig(id),
      score: this.score,
      campaignKills: this.campaignKills,
      campaignLoot: this.campaignLoot,
      campaignMaxGreed: this.campaignMaxGreed,
      weaponTier: this.weaponTier,
      weaponDamage: this.weaponDamage,
      shootInterval: this.shootInterval,
      damageBonus: this.damageBonus,
      powerStacks: this.powerStacks,
      playerSpeedBonus: this.player.speedBonus,
      tacticalSlots: this.tacticalSlots,
      selectedClassId: this.selectedClassId,
      battleMode: this.battleMode,
      preferredTeam: this.preferredTeam,
      cultivationXp: this.cultivationXp,
      cultivationStage: this.cultivationStage,
      setScore: (v: number) => { this.score = v; },
      setCampaignKills: (v: number) => { this.campaignKills = v; },
      setCampaignLoot: (v: number) => { this.campaignLoot = v; },
      setCampaignMaxGreed: (v: number) => { this.campaignMaxGreed = v; },
      setWeaponTier: (v: number) => { this.weaponTier = v; },
      setWeaponDamage: (v: number) => { this.weaponDamage = v; },
      setShootInterval: (v: number) => { this.shootInterval = v; },
      setDamageBonus: (v: number) => { this.damageBonus = v; },
      setPowerStacks: (v: number) => { this.powerStacks = v; },
      setPlayerSpeedBonus: (v: number) => { this.player.speedBonus = v; },
      setSelectedClassId: (v: PlayerClassId) => { this.selectedClassId = v; },
      setBattleMode: (v: BattleMode) => { this.battleMode = v; },
      setPreferredTeam: (v: 'red' | 'blue') => { this.preferredTeam = v; },
      setCultivationXp: (v: number) => { this.cultivationXp = v; },
      setCultivationStage: (v: number) => { this.cultivationStage = v; },
      setCultivationStageFloor: (v: number) => { this.cultivationStageFloor = v; },
      setCultivationScoreTracked: (v: number) => { this.cultivationScoreTracked = v; },
      setTacticalSlots: (v: TacticalSlotState[]) => { this.tacticalSlots = v; },
      setTacticalAssignCursor: (v: number) => { this.tacticalAssignCursor = v; },
      setPlayerMaxHp: (v: number) => { this.player.maxHp = v; },
      setPlayerSpeedBase: (v: number) => { this.player.speedBase = v; },
      setCounterCooldown: (v: number) => { this.counterCooldown = v; },
      setCounterWindow: (v: number) => { this.counterWindow = v; },
      syncLocalTeamByMode: () => this.syncLocalTeamByMode(),
      emitMatchConfigChange: () => this.emitMatchConfigChange(),
      syncTacticalHud: () => this.syncTacticalHud(),
      resetSkillCooldowns: () => this.resetSkillCooldowns(),
      startLevel: (i: number) => this.startLevel(i),
      startCampaign: () => this.startCampaign(),
      showBanner: (msg: string, dur: number) => this.showBanner(msg, dur)
    };
  }

  private getMultiplayerContext(): IMultiplayerContext {
    return {
      state: this.state,
      localPlayerId: this.localPlayerId,
      localPlayerName: this.localPlayerName,
      roomId: this.roomId,
      roomHostId: this.roomHostId,
      roomSync: this.roomSync,
      roomRoster: this.roomRoster,
      remotePlayers: this.remotePlayers,
      handledDamageEventIds: this.handledDamageEventIds,
      handledEliminationEventIds: this.handledEliminationEventIds,
      currentLevelIndex: this.currentLevelIndex,
      runtimeConfig: this.runtimeConfig,
      maxPlayers: this.maxPlayers,
      elapsed: this.elapsed,
      lastRoomStateBroadcastAt: this.lastRoomStateBroadcastAt,
      roomStateBroadcastInterval: this.roomStateBroadcastInterval,
      roomSyncInterval: this.roomSyncInterval,
      battleMode: this.battleMode,
      localTeam: this.localTeam,
      selectedClassId: this.selectedClassId,
      matchUsesRoomRules: this.matchUsesRoomRules,
      matchParticipantIds: this.matchParticipantIds,
      player: this.player,
      score: this.score,
      livesLeft: this.livesLeft,
      pvpKills: this.pvpKills,
      pvpDeaths: this.pvpDeaths,
      pvpAssists: this.pvpAssists,
      cultivationStage: this.cultivationStage,
      redPacketAmount: this.redPacketAmount,
      scene: this.scene,
      healthBarLayer: this.healthBarLayer,
      pvpDebug: this.pvpDebug,
      localReady: this.localReady,
      isStealthActive: () => this.isStealthActive(),
      setRoomSync: (c) => { this.roomSync = c; },
      setRoomId: (id) => { this.roomId = id; },
      setRoomHostId: (id) => { this.roomHostId = id; },
      setLocalPlayerId: (id) => { this.localPlayerId = id; },
      setPendingLevelWorldSeed: (s) => { this.pendingLevelWorldSeed = s; },
      setLevelStartTime: (t) => { this.levelStartTime = t; },
      setRoomSyncInterval: (id) => { this.roomSyncInterval = id; },
      setLastRoomStateBroadcastAt: (t) => { this.lastRoomStateBroadcastAt = t; },
      setBattleMode: (m) => { this.battleMode = m; },
      clearRemotePlayers: () => clearRemotePlayersUtil(this.getMultiplayerContext()),
      removeRemotePlayer: (id, r) => removeRemotePlayerUtil(this.getMultiplayerContext(), id, r),
      createRemotePlayerModel: (pid, cid, tid) =>
        createPlayerModelUtil(this.getModelFactoryContext(), cid, tid, true),
      resolveObstacleCollision: (pos, r) =>
        resolveObstacleCollisionUtil(pos, this.obstacles, r, this.tempA, this.tempC),
      resolveDynamicCollision: (pos, r, other, or, f) =>
        resolveDynamicCollisionUtil(pos, r, other, or, f, this.tempA),
      setLocalReady: (r, b) => this.setLocalReady(r, b),
      resetLevelWorldSeed: (s) => resetLevelWorldSeedUtil(this.worldRngState, s),
      startCampaignFromLevel: (i) => this.startCampaignFromLevel(i),
      exitToMenu: () => this.exitToMenu(),
      damagePlayer: (a, id) => this.damagePlayer(a, id),
      showBanner: (msg, dur) => this.showBanner(msg, dur),
      emitMatchConfigChange: () => this.emitMatchConfigChange(),
      refreshIntroOverlayIfVisible: () => this.refreshIntroOverlayIfVisible(),
      ensurePreferredTeamAvailableForDuo: () => this.ensurePreferredTeamAvailableForDuo(),
      syncLocalTeamByMode: () => this.syncLocalTeamByMode(),
      normalizeClassId: (id) => this.normalizeClassId(id),
      normalizeBattleMode: (m) => this.normalizeBattleMode(m),
      normalizeTeamId: (id) => this.normalizeTeamId(id),
      isRoomHost: () => this.isRoomHost(),
      isHostileTeam: (tid) => this.isHostileTeam(tid),
      onLocalPvpKill: () => { this.pvpKills += 1; this.score += 140; },
      onLocalPvpAssist: () => { this.pvpAssists += 1; this.score += 60; },
      onRosterPvpUpdate: (killerId, assistantIds, victimId) => {
        const killer = this.roomRoster.get(killerId);
        if (killer) { killer.pvpKills += 1; killer.score += 140; }
        for (const aid of assistantIds) {
          const a = this.roomRoster.get(aid);
          if (a) { a.pvpAssists += 1; a.score += 60; }
        }
        const victim = this.roomRoster.get(victimId);
        if (victim) { victim.pvpDeaths += 1; victim.livesLeft = Math.max(0, victim.livesLeft - 1); }
      },
      enemies: this.enemies,
      pickups: this.pickups,
      redPackets: this.redPackets,
      sanctuary: this.sanctuary,
      paused: this.paused,
      setPaused: (p: boolean) => this.setPaused(p),
      spawnEnemy: (boss: boolean, typeId?: string, pos?: [number, number, number], name?: string) => {
        const spawnCtx = this.getEnemySpawnContext();
        const type = typeId ? this.runtimeConfig.enemyTypes.find((et) => et.id === typeId) : undefined;
        spawnEnemyUtil(spawnCtx, boss, type, pos, name);
      },
      setScore: (v: number) => { this.score = v; },
      setLivesLeft: (v: number) => { this.livesLeft = v; },
      setPvpKills: (v: number) => { this.pvpKills = v; },
      setPvpDeaths: (v: number) => { this.pvpDeaths = v; },
      setPvpAssists: (v: number) => { this.pvpAssists = v; },
      setRedPacketAmount: (v: number) => { this.redPacketAmount = v; },
      removeEnemy: (index: number, skipRewards?: boolean) => {
        removeEnemyUtil(this.getEnemySpawnContext(), index, skipRewards);
      },
      spawnPickup: (data) => {
        const mesh = createPickupModelUtil(data.kind as any, this.currentLevel?.id ?? 1);
        mesh.position.set(data.position[0], data.position[1], data.position[2]);
        this.scene.add(mesh);
        this.pickups.push({
          mesh,
          kind: data.kind as any,
          label: data.label,
          value: data.value,
          collected: false,
          tacticalSkill: data.tacticalSkill as any
        });
      },
      spawnRedPacket: (pos) => {
        const amount = 88; // 默认值，或者从快照中获取更多细节
        const mesh = createRedPacketModelUtil(amount);
        mesh.position.set(pos[0], pos[1], pos[2]);
        this.scene.add(mesh);
        this.redPackets.push({
          mesh,
          amount,
          collected: false,
          life: RED_PACKET_LIFETIME
        });
      },
      isHostPaused: this.isHostPaused,
      setIsHostPaused: (v: boolean) => { this.isHostPaused = v; },
      finishMultiplayerMatch: (msg: string) => this.finishMultiplayerMatch(msg)
    };
  }

  private getHudContext() {
    return {
      ui: this.ui,
      level: this.currentLevel,
      levelRegions: this.levelRegions,
      currentRegionId: this.currentRegionId,
      player: this.player,
      runtimeConfig: this.runtimeConfig,
      score: this.score,
      greed: this.greed,
      alert: this.alert,
      extractionUnlocked: this.extractionUnlocked,
      frenzy: this.frenzy,
      windowsUsed: this.windowsUsed,
      lootCollected: this.lootCollected,
      redPacketAmount: this.redPacketAmount,
      matchUsesRoomRules: this.matchUsesRoomRules,
      pvpKills: this.pvpKills,
      pvpAssists: this.pvpAssists,
      kills: this.kills,
      timer: this.timer,
      lastLootQualityName: this.lastLootQualityName,
      weaponTier: this.weaponTier,
      weaponDamage: this.weaponDamage,
      powerStacks: this.powerStacks,
      damageBonus: this.damageBonus,
      skillCooldowns: this.skillCooldowns,
      tacticalSlots: this.tacticalSlots,
      cultivationStage: this.cultivationStage,
      cultivationXp: this.cultivationXp,
      enemyThreat: this.enemyThreat,
      counterCooldown: this.counterCooldown,
      backpackOpen: this.backpackOpen,
      livesLeft: this.livesLeft,
      battleMode: this.battleMode,
      extractionProgress: this.extractionProgress,
      runesActivated: this.runesActivated,
      bossDefeated: this.bossDefeated,
      bossSpawned: this.bossSpawned,
      getCurrentMatchParticipants: () => this.getCurrentMatchParticipants(),
      syncBackpackStatus: () => syncBackpackStatusUtil(this.getBackpackContext())
    };
  }

  private getRedPacketsContext() {
    return {
      redPackets: this.redPackets,
      scene: this.scene,
      playerPosition: this.player.mesh.position,
      fogVisibleRadius: this.fogVisibleRadius,
      redPacketDropTimer: this.redPacketDropTimer,
      redPacketDropInterval: RED_PACKET_DROP_INTERVAL,
      redPacketDropBatch: RED_PACKET_DROP_BATCH,
      redPacketLifetime: RED_PACKET_LIFETIME,
      elapsed: this.elapsed,
      currentLevel: this.currentLevel,
      state: this.state,
      pickWorldRandom: <T>(arr: T[]) => this.pickWorldRandom(arr),
      redPacketValues: RED_PACKET_VALUES,
      randomPosition: (mapSize: number, margin: number) => this.randomPosition(mapSize, margin),
      collectRedPacket: (packet: RedPacketState) => this.collectRedPacket(packet)
    };
  }

  private getLootCratesContext() {
    return {
      lootCrates: this.lootCrates,
      runes: this.runes,
      playerPosition: this.player.mesh.position,
      fogVisibleRadius: this.fogVisibleRadius,
      currentLevel: this.currentLevel,
      getLootCollected: () => this.lootCollected,
      getRunesActivated: () => this.runesActivated,
      onLootCollect: (loot: LootState) => {
        this.lootCollected += 1;
        this.campaignLoot += 1;
        this.greed = clamp(this.greed + 4 + loot.qualityTier * 0.9, 0, 100);
        this.alert = clamp(this.alert + 1.8 + loot.qualityTier * 0.45, 0, 100);
        this.score += loot.value;
        gainCultivationUtil(this.getCultivationContext(), loot.cultivationBonus);
        this.lastLootQualityName = `T${loot.qualityTier}·${loot.qualityName}`;
        this.showBanner(`拾取 ${loot.qualityName}（${loot.regionName}） +${loot.value}分 · 修行+${loot.cultivationBonus}`, 1700);
        this.emitMeme('loot');
        this.checkObjectiveAfterInteract();
      },
      onRuneActivate: () => {
        this.runesActivated += 1;
        this.score += 80;
        this.emitMeme();
      },
      unlockExtraction: () => this.unlockExtraction()
    };
  }

  private getTacticalContext() {
    return {
      scene: this.scene,
      vfx: this.vfx,
      player: this.player,
      summons: this.summons,
      bombs: this.bombs,
      enemies: this.enemies,
      elapsed: this.elapsed,
      tempA: this.tempA,
      getClassCombatStyle: () => this.getClassCombatStyle(),
      getCultivationCombatStage: () => this.getCultivationCombatStage(),
      removeEnemy: (i: number) => removeEnemyUtil(this.getEnemySpawnContext(), i),
      showBanner: (msg: string, duration: number) => this.showBanner(msg, duration)
    };
  }

  private getShieldVfxContext() {
    return {
      scene: this.scene,
      vfx: this.vfx,
      player: this.player,
      elapsed: this.elapsed,
      getClassCombatStyle: () => this.getClassCombatStyle()
    };
  }

  private getLanternContext() {
    return { scene: this.scene, lantern: this.lantern, player: this.player };
  }

  private getSanctuaryContext() {
    return {
      sanctuary: this.sanctuary,
      scene: this.scene,
      currentLevel: this.currentLevel,
      player: this.player,
      elapsed: this.elapsed,
      sanctuaryDuration: this.sanctuaryDuration,
      sanctuarySpawnInterval: this.sanctuarySpawnInterval,
      showBanner: (msg: string, duration: number) => this.showBanner(msg, duration),
      randomPosition: (mapSize: number, margin: number) => this.randomPosition(mapSize, margin),
      isBlockedByObstacle: (pos: THREE.Vector3, radius: number) => this.isBlockedByObstacle(pos, radius),
      backpackOpen: this.backpackOpen,
      syncBackpackStatus: () => syncBackpackStatusUtil(this.getBackpackContext())
    };
  }

  public setRuntimeConfig(config: RuntimeConfig, restartCampaign = true): void {
    this.runtimeConfig = normalizeRuntimeConfig(config);
    this.resetSkillCooldowns();
    this.syncSkillHud();
    this.syncTacticalHud();
    this.reloadModelTemplates();

    if (restartCampaign) {
      this.startCampaign();
    }

    updateHudUtil(this.getHudContext());
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('beforeunload', this.onBeforeUnload);
    this.canvas.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    this.canvas.addEventListener('mouseup', this.onMouseUp);
    this.canvas.addEventListener('mouseleave', this.onMouseUp);
  }

  private readonly onBeforeUnload = (): void => {
    this.roomSync?.dispose(true);
  };

  private readonly onResize = (): void => {
    const width = Math.max(1, this.canvas.clientWidth);
    const height = Math.max(1, this.canvas.clientHeight);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.code === 'Escape') {
      event.preventDefault();
      if (this.backpackOpen) {
        this.toggleBackpack(false);
        return;
      }
      if (!event.repeat) {
        this.togglePauseMenu();
      }
      return;
    }

    if (event.code === 'KeyB') {
      event.preventDefault();
      if (this.state === 'running' && !event.repeat) {
        this.toggleBackpack(!this.backpackOpen);
      }
      return;
    }

    if (this.backpackOpen) {
      return;
    }

    if (!this.keys.has(event.code)) {
      this.justPressed.add(event.code);
    }
    this.keys.add(event.code);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    this.mouseNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  };

  private readonly onMouseDown = (event: MouseEvent): void => {
    if (event.button !== 0) {
      return;
    }
    if (this.backpackOpen || this.paused || this.isHostPaused) {
      return;
    }
    this.pointerDown = true;
    tryShootUtil(this.getShootingContext(), this.respawnTimer, this.livesLeft);
  };

  private readonly onMouseUp = (): void => {
    this.pointerDown = false;
  };

  private animate = (): void => {
    requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    if (this.state === 'running') {
      this.updateRunning(dt);
    }

    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
    this.justPressed.clear();
  };

  private updateRunning(dt: number): void {
    const level = this.currentLevel;
    if (!level) {
      return;
    }

    if (this.cultivationStage < this.cultivationStageFloor) {
      this.cultivationStage = this.cultivationStageFloor;
    }

    const blockedByPause = this.paused || this.isHostPaused;

    if (this.matchUsesRoomRules && this.levelStartTime > 0) {
      const matchElapsed = (Date.now() - this.levelStartTime) / 1000;
      const matchDt = Math.min(Math.max(matchElapsed - this.lastMatchElapsed, 0), 0.1);
      this.lastMatchElapsed = matchElapsed;
      if (!blockedByPause) {
        this.elapsed = matchElapsed;
        this.levelElapsed = matchElapsed;
        this.timer = Math.max(0, level.timeLimit - matchElapsed);
        dt = matchDt;
      } else {
        dt = 0;
      }
    } else if (!blockedByPause) {
      this.levelElapsed += dt;
      this.timer = Math.max(0, this.timer - dt);
    } else {
      dt = 0;
    }

    if (dt > 0) {
      this.player.invulnerability = Math.max(0, this.player.invulnerability - dt);
      this.player.shootCooldown = Math.max(0, this.player.shootCooldown - dt);
      this.player.qi = clamp(this.player.qi + dt * (this.frenzy ? 5.4 : 7) * this.getClassConfig().qiRegenMultiplier, 0, 100);
      this.alert = Math.max(0, this.alert - dt * 1.6);
      this.stealthTimer = Math.max(0, this.stealthTimer - dt);
      if (this.stealthTimer <= 0) {
        this.stealthBroken = false;
      }
      this.volleyTimer = Math.max(0, this.volleyTimer - dt);
      this.counterCooldown = Math.max(0, this.counterCooldown - dt);
      this.counterWindow = Math.max(0, this.counterWindow - dt);
      this.enemyThreat = clamp(1 + this.currentLevelIndex * 0.16 + this.levelElapsed * 0.012, 1, 3.2);
      this.pruneDamageContributors();
      this.stepRespawn(dt);

      this.stepSkillCooldowns(dt);
      this.stepTacticalCooldowns(dt);
      this.updateRemotePlayers(dt);
      this.updateRegionAwareness(dt);
      updateSanctuaryUtil(this.getSanctuaryContext(), dt);
    }

    const canControl = this.respawnTimer <= 0 && this.livesLeft > 0 && this.player.hp > 0;
    if (this.backpackOpen || !canControl || this.paused || this.isHostPaused) {
      this.player.velocity.multiplyScalar(clamp(1 - dt * 10, 0, 1));
      this.player.mesh.position.addScaledVector(this.player.velocity, dt);
      this.player.mesh.position.y = 0.86;
    } else {
      this.updateMovementAndSkills(dt);

      if (this.pointerDown) {
        tryShootUtil(this.getShootingContext(), this.respawnTimer, this.livesLeft);
      }
    }

    this.gameController.updatePlayer(dt);
  }

  private updateMovementAndSkills(dt: number): void {
    if (this.respawnTimer > 0 || this.livesLeft <= 0 || this.player.hp <= 0 || !this.player.mesh.visible) {
      return;
    }

    // 触控优先，否则使用键盘
    let inputX = this.touchX;
    let inputZ = this.touchZ;

    if (Math.abs(inputX) < 0.01 && Math.abs(inputZ) < 0.01) {
      inputX = Number(this.keys.has('KeyD')) - Number(this.keys.has('KeyA'));
      inputZ = Number(this.keys.has('KeyS')) - Number(this.keys.has('KeyW'));
    }
    const input = this.tempA.set(inputX, 0, inputZ);
    if (input.lengthSq() > 1) {
      input.normalize();
    }

    const slippery = this.currentLevel?.specialRule === 'slippery';
    const targetSpeed = this.player.speedBase + this.player.speedBonus;
    const desiredVelocity = this.tempB.copy(input).multiplyScalar(targetSpeed);

    this.player.velocity.lerp(desiredVelocity, clamp((slippery ? 2.4 : 9.5) * dt, 0, 1));
    this.player.mesh.position.addScaledVector(this.player.velocity, dt);

    const arenaHalf = (this.currentLevel?.mapSize ?? 48) / 2 - 1.2;
    this.player.mesh.position.x = clamp(this.player.mesh.position.x, -arenaHalf, arenaHalf);
    this.player.mesh.position.z = clamp(this.player.mesh.position.z, -arenaHalf, arenaHalf);

    this.resolveObstacleCollision(this.player.mesh.position, 0.8);
    for (const enemy of this.enemies) {
      this.resolveDynamicCollision(this.player.mesh.position, 0.8, enemy.mesh.position, enemy.radius * 0.8, 1);
    }
    for (const remote of this.remotePlayers.values()) {
      if (!remote.mesh.visible || !remote.alive || remote.levelIndex !== this.currentLevelIndex) {
        continue;
      }
      this.resolveDynamicCollision(this.player.mesh.position, 0.8, remote.mesh.position, 0.78, 1);
    }
    this.resolveObstacleCollision(this.player.mesh.position, 0.8);
    this.player.mesh.position.x = clamp(this.player.mesh.position.x, -arenaHalf, arenaHalf);
    this.player.mesh.position.z = clamp(this.player.mesh.position.z, -arenaHalf, arenaHalf);
    this.player.mesh.position.y = 0.86;

    for (const skill of this.runtimeConfig.skills) {
      if (this.consumeKey(skill.key)) {
        castSkillUtil(this.getShootingContext(), skill, input);
      }
    }

    if (this.consumeKey('KeyR')) {
      const projCtx = this.getProjectilesContext();
      tryCounterSkillUtil(
        this.getShootingContext(),
        this.counterCooldown,
        this.player.qi,
        (i) => removeEnemyProjectileUtil(projCtx, i),
        this.enemyProjectiles
      );
    }

    for (let i = 0; i < this.tacticalSlots.length; i += 1) {
      if (this.consumeKey(this.tacticalSlots[i].key)) {
        this.tryUseTacticalSlot(i);
      }
    }

    const aim = this.getAimDirection();
    this.player.mesh.rotation.y = Math.atan2(aim.x, aim.z);
  }

  private resolveObstacleCollision(position: THREE.Vector3, actorRadius: number): void {
    resolveObstacleCollisionUtil(position, this.obstacles, actorRadius, this.tempA, this.tempC);
  }

  private isBlockedByObstacle(position: THREE.Vector3, padding: number): boolean {
    return isBlockedByObstacleUtil(position, this.obstacles, padding, this.tempA, this.tempC);
  }

  private resolveDynamicCollision(
    position: THREE.Vector3,
    actorRadius: number,
    blockerPosition: THREE.Vector3,
    blockerRadius: number,
    pushScale: number
  ): void {
    resolveDynamicCollisionUtil(position, actorRadius, blockerPosition, blockerRadius, pushScale, this.tempA);
  }

  private segmentPointDistanceSq(start: THREE.Vector3, end: THREE.Vector3, point: THREE.Vector3): number {
    return segmentPointDistanceSqUtil(start, end, point, this.tempA, this.tempB, this.tempD);
  }

  private segmentHitsCircle(start: THREE.Vector3, end: THREE.Vector3, center: THREE.Vector3, radius: number): boolean {
    return segmentHitsCircleUtil(start, end, center, radius, this.tempA, this.tempB, this.tempD);
  }

  private tryUseTacticalSlot(index: number): void {
    const slot = this.tacticalSlots[index];
    if (!slot) {
      return;
    }
    if (!slot.skill) {
      this.showBanner(`战术槽位 ${index + 4} 未绑定技能`, 1200);
      return;
    }
    if (slot.cooldown > 0) {
      this.showBanner(`${TACTICAL_SKILLS[slot.skill].name} 冷却中`, 1200);
      return;
    }

    switch (slot.skill) {
      case 'summon':
        spawnSummonCompanionUtil(this.getTacticalContext());
        break;
      case 'bomb':
        placeBombUtil(this.getTacticalContext());
        break;
      case 'volley': {
        const volleyCombat = this.getClassCombatStyle();
        this.volleyTimer = Math.max(this.volleyTimer, 8);
        this.showBanner('万马齐喑：追加弹道已激活！', 1400);
        createVfxRing(this.scene, this.vfx, this.player.mesh.position, volleyCombat.skillColor, 2.1);
        break;
      }
      case 'pulse':
        castPulseTacticUtil(this.getTacticalContext());
        break;
      default:
        return;
    }

    slot.cooldown = TACTICAL_SKILLS[slot.skill].cooldown;
    this.syncTacticalHud();
  }

  private getCultivationCombatStage(): number {
    return Math.round(clamp(Math.max(this.cultivationStage, this.cultivationStageFloor), 0, CULTIVATION_STAGES.length - 1));
  }

  private getShotCount(): number {
    const stageData = CULTIVATION_STAGES[this.getCultivationCombatStage()];
    const volleyBonus = this.volleyTimer > 0 ? 2 : 0;
    return clamp(1 + stageData.shotBonus + volleyBonus, 1, 6);
  }

  private stepTacticalCooldowns(dt: number): void {
    for (const slot of this.tacticalSlots) {
      slot.cooldown = Math.max(0, slot.cooldown - dt);
    }
  }

  private updateSpecialRules(dt: number): void {
    const level = this.currentLevel;
    if (!level) {
      return;
    }

    if (level.specialRule === 'gamble') {
      this.gambleTimer -= dt;
      if (this.gambleTimer <= 0) {
        this.gambleTimer = 18 + this.worldRandom() * 7;
        this.triggerGambleEvent();
      }
    }

    if (level.specialRule === 'boss' && this.lootCollected >= level.targetLoot && !this.bossSpawned) {
      this.spawnBoss();
    }

    updateLootCratesUtil(this.getLootCratesContext(), dt);
  }


  private getInteractionContext(): IInteractionContext {
    return {
      player: this.player,
      scene: this.scene,
      vfx: this.vfx,
      redPackets: this.redPackets,
      pickups: this.pickups,
      lootCrates: this.lootCrates,
      runes: this.runes,
      currentLevel: this.currentLevel,
      extractionZones: this.extractionZones,
      lootCollected: this.lootCollected,
      runesActivated: this.runesActivated,
      bossSpawned: this.bossSpawned,
      bossDefeated: this.bossDefeated,
      extractionUnlocked: this.extractionUnlocked,
      activeExtraction: this.activeExtraction,
      windowTimer: this.windowTimer,
      score: this.score,
      greed: this.greed,
      alert: this.alert,
      campaignLoot: this.campaignLoot,
      lastLootQualityName: this.lastLootQualityName,
      weaponTier: this.weaponTier,
      weaponDamage: this.weaponDamage,
      shootInterval: this.shootInterval,
      setLootCollected: (fn: (v: number) => number) => { this.lootCollected = fn(this.lootCollected); },
      setCampaignLoot: (fn: (v: number) => number) => { this.campaignLoot = fn(this.campaignLoot); },
      setGreed: (fn: (v: number) => number) => { this.greed = fn(this.greed); },
      setAlert: (fn: (v: number) => number) => { this.alert = fn(this.alert); },
      setScore: (fn: (v: number) => number) => { this.score = fn(this.score); },
      setLastLootQualityName: (v: string) => { this.lastLootQualityName = v; },
      setWeaponTier: (fn: (v: number) => number) => { this.weaponTier = fn(this.weaponTier); },
      setWeaponDamage: (fn: (v: number) => number) => { this.weaponDamage = fn(this.weaponDamage); },
      setShootInterval: (fn: (v: number) => number) => { this.shootInterval = fn(this.shootInterval); },
      setRunesActivated: (fn: (v: number) => number) => { this.runesActivated = fn(this.runesActivated); },
      setExtractionUnlocked: (v: boolean) => { this.extractionUnlocked = v; },
      setActiveExtractionIndex: (v: number) => { this.activeExtraction = v; },
      setWindowsUsed: (v: number) => { this.windowsUsed = v; },
      setWindowTimer: (v: number) => { this.windowTimer = v; },
      getBackpackContext: () => this.getBackpackContext(),
      getCultivationContext: () => this.getCultivationContext(),
      worldInt: (max: number) => this.worldInt(max),
      assignTacticalSkill: (skill: TacticalSkillId) => this.assignTacticalSkill(skill),
      syncTacticalHud: () => this.syncTacticalHud(),
      activateStealth: (duration: number) => this.activateStealth(duration),
      spawnBoss: () => this.spawnBoss(),
      unlockExtraction: () => this.unlockExtraction(),
      showBanner: (msg: string, duration?: number) => this.showBanner(msg, duration),
      emitMeme: (key?: string) => this.emitMeme(key as EventMemeKey),
      broadcastLocalRoomState: (force?: boolean) => this.broadcastLocalRoomState(force),
      redPacketFxLayer: this.ui.redPacketFxLayer,
      setRedPacketAmount: (fn: (v: number) => number) => { this.redPacketAmount = fn(this.redPacketAmount); }
    };
  }

  private collectRedPacket(packet: RedPacketState): void {
    collectRedPacketUtil(this.getInteractionContext(), packet);
  }

  private handleInteract(): void {
    handleInteractUtil(this.getInteractionContext());
  }

  private applyPickup(pickup: PickupState): void {
    applyPickupUtil(this.getInteractionContext(), pickup);
  }

  private checkObjectiveAfterInteract(): void {
    checkObjectiveAfterInteractUtil(this.getInteractionContext());
  }

  private unlockExtraction(): void {
    if (this.extractionUnlocked) {
      return;
    }

    this.extractionUnlocked = true;
    this.activeExtraction = 0;
    this.windowsUsed = 1;
    this.windowTimer = this.currentLevel?.extractionWindowDuration ?? 25;
    setActiveExtractionUtil({ extractionZones: this.extractionZones, extractionUnlocked: this.extractionUnlocked }, this.activeExtraction);
    this.showBanner('撤离点已开放，立刻突围！');
    this.emitMeme('extract');
  }

  private isExtractionReady(): boolean {
    return isExtractionReadyUtil(this.getInteractionContext());
  }

  private damagePlayer(amount: number, sourcePlayerId?: string): void {
    if (this.respawnTimer > 0 || this.livesLeft <= 0 || !this.player.mesh.visible) {
      if (this.pvpDebug && sourcePlayerId) console.log('[PvP] damagePlayer SKIP: dead/respawning', { respawn: this.respawnTimer, lives: this.livesLeft });
      return;
    }

    if (this.player.invulnerability > 0) {
      if (this.pvpDebug && sourcePlayerId) console.log('[PvP] damagePlayer SKIP: invuln', this.player.invulnerability);
      return;
    }
    if (isInsideSanctuaryUtil(this.getSanctuaryContext()) && !sourcePlayerId) {
      return;
    }

    if (this.counterWindow > 0) {
      this.counterWindow = 0;
      for (const enemy of this.enemies) {
        if (enemy.mesh.position.distanceTo(this.player.mesh.position) < 5.6) {
          enemy.stunTimer = Math.max(enemy.stunTimer, 0.95);
          enemy.chargeTime = 0;
        }
      }
      const projCtx = this.getProjectilesContext();
      for (let i = this.enemyProjectiles.length - 1; i >= 0; i -= 1) {
        if (this.enemyProjectiles[i].mesh.position.distanceTo(this.player.mesh.position) < 7) {
          removeEnemyProjectileUtil(projCtx, i);
        }
      }
      createVfxRing(this.scene, this.vfx, this.player.mesh.position, this.getClassCombatStyle().skillColor, 2.3);
      this.showBanner('马上有盾触发反制：震退来袭敌招！', 1300);
      amount *= 0.35;
    }

    if (sourcePlayerId && sourcePlayerId !== this.localPlayerId && amount > 0.001) {
      this.lastDamageFromPlayerId = sourcePlayerId;
      this.recentPvpDamageByAttacker.set(sourcePlayerId, this.elapsed);
    }

    let remaining = amount;
    if (this.player.shield > 0) {
      const absorbed = Math.min(this.player.shield, remaining);
      this.player.shield -= absorbed;
      remaining -= absorbed;

      // Shield hit effect
      createVfxBurst(this.scene, this.vfx, this.player.mesh.position.clone().add(new THREE.Vector3(0, 1, 0)), this.getClassCombatStyle().skillColor, 0.4, 5);
      const mat = this.player.shieldMesh.material as THREE.MeshStandardMaterial;
      mat.opacity = 0.6; // Flash shield
    }

    if (remaining > 0) {
      const newHp = Math.max(0, this.player.hp - remaining);
      this.player.hp = newHp;
      createVfxBurst(this.scene, this.vfx, this.player.mesh.position, '#ff0000', 0.5, 10);

      if (newHp <= 0 || this.player.hp < 0.5) {
        this.player.hp = 0;
        this.handleLocalPlayerLifeLoss();
      }
    }

    this.player.invulnerability = sourcePlayerId ? 0 : 0.2;
    createVfxBurst(this.scene, this.vfx, this.player.mesh.position, '#ff8f74', 0.5);
    this.emitMeme('hurt');
  }

  private triggerGambleEvent(): void {
    const roll = this.worldRandom();
    if (roll < 0.33) {
      this.score += 200;
      this.player.qi = clamp(this.player.qi + 20, 0, 100);
      this.showBanner('赌坊事件：鸿运当头，分数大涨！');
      return;
    }

    if (roll < 0.66) {
      this.spawnEnemy(false);
      this.spawnEnemy(false);
      this.greed = clamp(this.greed + 12, 0, 100);
      this.alert = clamp(this.alert + 10, 0, 100);
      this.showBanner('赌坊事件：风声走漏，敌潮压境！');
      return;
    }

    this.player.hp = clamp(this.player.hp + 16, 0, this.player.maxHp);
    this.score += 90;
    this.showBanner('赌坊事件：小赚一笔并恢复生命。');
  }

  private isStealthActive(): boolean {
    return this.stealthTimer > 0 && !this.stealthBroken;
  }

  private activateStealth(duration: number): void {
    this.stealthTimer = Math.max(this.stealthTimer, duration);
    this.stealthBroken = false;
    this.broadcastLocalRoomState(true);
  }

  private breakStealthByAttack(): void {
    if (!this.isStealthActive()) {
      return;
    }
    this.stealthBroken = true;
    this.showBanner('你发动了攻击，隐身已解除。', 1200);
    this.broadcastLocalRoomState(true);
  }

  private pruneDamageContributors(): void {
    for (const [playerId, timestamp] of this.recentPvpDamageByAttacker) {
      if (this.elapsed - timestamp > 10) {
        this.recentPvpDamageByAttacker.delete(playerId);
      }
    }
    if (this.lastDamageFromPlayerId) {
      const last = this.recentPvpDamageByAttacker.get(this.lastDamageFromPlayerId);
      if (typeof last !== 'number' || this.elapsed - last > 10) {
        this.lastDamageFromPlayerId = null;
      }
    }
  }

  private stepRespawn(dt: number): void {
    stepRespawnUtil(this.getLevelFlowContext(), dt);
  }

  private handleLocalPlayerLifeLoss(): void {
    handleLocalPlayerLifeLossUtil(this.getLevelFlowContext());
  }

  private getCurrentMatchParticipants(): RoomRosterMember[] {
    const latestMembers = new Map<string, RoomRosterMember>();
    for (const member of this.getLiveLobbyMembers(18000)) {
      latestMembers.set(member.id, member);
    }

    const ids = this.matchParticipantIds.size > 0
      ? Array.from(this.matchParticipantIds)
      : Array.from(latestMembers.keys());

    const participants: RoomRosterMember[] = [];
    for (const id of ids) {
      if (id === this.localPlayerId) {
        participants.push(this.getLocalRosterMember());
        continue;
      }
      const member = latestMembers.get(id);
      if (member) {
        participants.push(member);
      }
    }
    if (participants.length === 0) {
      participants.push(this.getLocalRosterMember());
    }
    return participants;
  }

  private allMatchPlayersOutOfLives(): boolean {
    if (!this.matchUsesRoomRules) {
      return false;
    }
    const participants = this.getCurrentMatchParticipants();
    return participants.length > 0 && participants.every((member) => member.livesLeft <= 0);
  }

  private finishMultiplayerMatch(reason: string): void {
    finishMultiplayerMatchUtil(this.getLevelFlowContext(), reason);
  }

  private finishLevel(): void {
    finishLevelUtil(this.getLevelFlowContext());
  }

  private failLevel(reason: string): void {
    failLevelUtil(this.getLevelFlowContext(), reason);
  }

  private finishCampaign(): void {
    finishCampaignUtil(this.getLevelFlowContext());
  }

  private healPlayer(amount: number): void {
    const oldHp = this.player.hp;
    this.player.hp = clamp(this.player.hp + amount, 0, this.player.maxHp);
    if (this.player.hp > oldHp) {
      this.spawnFloatingText(this.player.mesh.position, `+${Math.round(amount)}`, '#52ffbd');
    }
  }

  private spawnFloatingText(position: THREE.Vector3, text: string, color: string): void {
    const node = document.createElement('div');
    node.textContent = text;
    node.style.position = 'absolute';
    node.style.color = color;
    node.style.fontWeight = 'bold';
    node.style.fontSize = '1.2rem';
    node.style.textShadow = '0 0 4px rgba(0,0,0,0.8)';
    node.style.pointerEvents = 'none';
    node.style.transform = 'translate(-50%, -50%)';
    node.style.transition = 'top 0.8s ease, opacity 0.8s ease';

    // Project position to screen
    const p = position.clone().add(new THREE.Vector3(0, 1.8, 0));
    p.project(this.camera);
    const x = (p.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-(p.y * 0.5) + 0.5) * window.innerHeight;

    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    document.body.appendChild(node);

    requestAnimationFrame(() => {
      node.style.top = `${y - 60}px`;
      node.style.opacity = '0';
    });

    setTimeout(() => node.remove(), 800);
  }

  private startCampaign(): void {
    this.startCampaignFromLevel(0);
  }

  private startCampaignFromLevel(levelIndex: number): void {
    this.setPaused(false);
    clearCampaignCheckpointUtil();
    this.toggleBackpack(false);
    this.setLocalReady(false, false);
    this.syncLocalTeamByMode();
    this.emitMatchConfigChange();
    this.livesLeft = PLAYER_MAX_LIVES;
    this.pvpKills = 0;
    this.pvpDeaths = 0;
    this.pvpAssists = 0;
    this.respawnTimer = 0;
    this.lastDamageFromPlayerId = null;
    this.recentPvpDamageByAttacker.clear();
    this.matchParticipantIds.clear();
    for (const member of this.getLiveLobbyMembers()) {
      this.matchParticipantIds.add(member.id);
    }
    if (this.matchParticipantIds.size === 0) {
      this.matchParticipantIds.add(this.localPlayerId);
    }
    this.matchUsesRoomRules = Boolean(this.roomSync && this.matchParticipantIds.size > 1);
    this.player.mesh.visible = true;
    this.cameraLookOffset.set(0, 0, 0);
    this.cameraDashRecovery = 0;
    this.score = 0;
    this.campaignKills = 0;
    this.campaignLoot = 0;
    this.campaignMaxGreed = 0;
    this.weaponTier = 1;
    this.weaponDamage = 26;
    this.shootInterval = 0.16;
    this.damageBonus = 0;
    this.powerStacks = 0;
    this.volleyTimer = 0;
    this.cultivationXp = 0;
    this.cultivationStage = 0;
    this.cultivationStageFloor = 0;
    this.cultivationScoreTracked = 0;
    this.redPacketAmount = 0;
    this.redPacketDropTimer = RED_PACKET_DROP_INTERVAL;
    this.stealthTimer = 0;
    this.stealthBroken = false;
    this.enemyThreat = 1;
    this.counterCooldown = 0;
    this.counterWindow = 0;
    this.player.speedBonus = 0;
    this.applyClassLoadout(true);
    this.backpack.length = 0;
    this.selectedBackpackItemId = null;
    refreshBackpackOverlayUtil(this.getBackpackContext());
    clearSanctuaryUtil(this.getSanctuaryContext(), true);
    this.enemyTypeRecentHistory.length = 0;
    this.tacticalAssignCursor = 0;
    this.tacticalSlots = TACTICAL_KEYS.map((key) => ({ key, skill: null, cooldown: 0 }));
    this.syncTacticalHud();
    this.resetSkillCooldowns();
    this.startLevel(levelIndex);
  }

  private getLevelBootstrapContext(): ILevelBootstrapContext {
    return {
      levels: this.runtimeConfig.levels,
      finishCampaign: () => this.finishCampaign(),
      setPaused: (p: boolean) => { this.setPaused(p); },
      toggleBackpack: (open: boolean) => { this.toggleBackpack(open); },
      clearLevel: () => { this.clearLevel(); },
      setCurrentLevelIndex: (i: number) => { this.currentLevelIndex = i; },
      setCurrentLevel: (l: LevelConfig) => { this.currentLevel = l; },
      resolveLevelWorldSeed: (i: number) => this.resolveLevelWorldSeed(i),
      resetLevelWorldSeed: (s: number) => this.resetLevelWorldSeed(s),
      isRoomHost: () => this.isRoomHost(),
      setPendingLevelWorldSeed: (s: number | null) => { this.pendingLevelWorldSeed = s; },
      applyPalette: (l: LevelConfig) => { this.applyPalette(l); },
      buildArena: (l: LevelConfig) => buildArenaImpl(
        { scene: this.scene, obstacles: this.obstacles, worldObjects: this.worldObjects, worldRandom: () => this.worldRandom(), randomPosition: (mapSize: number, margin: number) => this.randomPosition(mapSize, margin) },
        l
      ),
      configureLevelRegions: (l: LevelConfig) => configureLevelRegionsImpl(
        { scene: this.scene, levelRegions: this.levelRegions, worldObjects: this.worldObjects, currentLevelIndex: this.currentLevelIndex },
        l
      ),
      spawnLoot: (l: LevelConfig) => { this.spawnLoot(l); },
      spawnPickups: (l: LevelConfig) => { this.spawnPickups(l); },
      spawnRunes: (l: LevelConfig) => { spawnRunesUtil({ scene: this.scene, runes: this.runes }, l); },
      createExtractionZones: (l: LevelConfig) => createExtractionZonesImpl({ scene: this.scene, extractionZones: this.extractionZones }, l),
      spawnEnemies: (c: number) => { this.spawnEnemies(c); },
      setPlayerPosition: (pos: THREE.Vector3) => { this.player.mesh.position.copy(pos).setY(0.86); },
      setPlayerVelocity: (x: number, y: number, z: number) => { this.player.velocity.set(x, y, z); },
      applyClassLoadout: (a: boolean, b?: boolean) => { this.applyClassLoadout(a, b); },
      setPlayerHp: (v: number) => { this.player.hp = v; },
      setPlayerShield: (v: number) => { this.player.shield = v; },
      setPlayerQi: (v: number) => { this.player.qi = v; },
      setPlayerInvulnerability: (v: number) => { this.player.invulnerability = v; },
      setPlayerShootCooldown: (v: number) => { this.player.shootCooldown = v; },
      resetSkillCooldowns: () => { this.resetSkillCooldowns(); },
      setCounterWindow: (v: number) => { this.counterWindow = v; },
      setLevelElapsed: (v: number) => { this.levelElapsed = v; },
      setEnemyThreat: (v: number) => { this.enemyThreat = v; },
      setTimer: (v: number) => { this.timer = v; },
      setSpawnTimer: (v: number) => { this.spawnTimer = v; },
      setGambleTimer: (v: number) => { this.gambleTimer = v; },
      setLootCollected: (v: number) => { this.lootCollected = v; },
      setLastLootQualityName: (v: string) => { this.lastLootQualityName = v; },
      setKills: (v: number) => { this.kills = v; },
      setGreed: (v: number) => { this.greed = v; },
      setAlert: (v: number) => { this.alert = v; },
      setRedPacketDropTimer: (v: number) => { this.redPacketDropTimer = v; },
      setRedPackets: (a: unknown[]) => { this.redPackets = a as typeof this.redPackets; },
      setStealthTimer: (v: number) => { this.stealthTimer = v; },
      setStealthBroken: (v: boolean) => { this.stealthBroken = v; },
      setExtractionUnlocked: (v: boolean) => { this.extractionUnlocked = v; },
      setExtractionProgress: (v: number) => { this.extractionProgress = v; },
      setActiveExtraction: (v: number) => { this.activeExtraction = v; },
      setWindowsUsed: (v: number) => { this.windowsUsed = v; },
      setWindowTimer: (v: number) => { this.windowTimer = v; },
      setFrenzy: (v: boolean) => { this.frenzy = v; },
      setRunesActivated: (v: number) => { this.runesActivated = v; },
      setBossSpawned: (v: boolean) => { this.bossSpawned = v; },
      setBossDefeated: (v: boolean) => { this.bossDefeated = v; },
      setCurrentRegionId: (v: number) => { this.currentRegionId = v; },
      clearSanctuary: (full: boolean) => { clearSanctuaryUtil(this.getSanctuaryContext(), full); },
      clearEnemyTypeRecentHistory: () => { this.enemyTypeRecentHistory.length = 0; },
      setState: (s: string) => { this.state = s as GameState; },
      hideOverlay: () => { this.hideOverlay(); },
      showBanner: (msg: string, dur?: number) => { this.showBanner(msg, dur); },
      getClassConfig: () => this.getClassConfig(),
      getPlayerMaxHp: () => this.player.maxHp,
      getBattleMode: () => this.battleMode,
      getLocalTeam: () => this.localTeam,
      syncRoomLevelStart: (i: number) => {
        if (this.roomSync && this.isRoomHost()) {
          this.levelStartTime = Date.now();
          this.lastMatchElapsed = 0;
          this.roomSync.sendLevelSync(i, this.worldRngState.levelWorldSeed, this.levelStartTime);
        }
      },
      saveCampaignCheckpoint: (i: number) => {
        saveCampaignCheckpointUtil(this.getCampaignSaveContext(), i);
        this.lastAutoSaveAt = this.elapsed;
      },
      updateHud: () => { updateHudUtil(this.getHudContext()); },
      emitMeme: () => { this.emitMeme(); },
      broadcastLocalRoomState: (force?: boolean) => { this.broadcastLocalRoomState(force); },
      redPacketDropInterval: RED_PACKET_DROP_INTERVAL
    };
  }

  private startLevel(index: number): void {
    bootstrapLevelUtil(this.getLevelBootstrapContext(), index);
  }

  private applyPalette(level: LevelConfig): void {
    this.scene.background = new THREE.Color(level.palette.fog);
    this.scene.fog = new THREE.FogExp2(level.palette.fog, 0.0092 + level.id * 0.0004);
    this.ambientLight.color.set(level.palette.ambient);
    this.ambientLight.color.lerp(new THREE.Color('#fff8ec'), 0.14);
    this.directionalLight.color.set(level.palette.directional);
    this.directionalLight.color.lerp(new THREE.Color('#ffe8b4'), 0.08);
    this.applyBrightnessSettings();
  }

  private updateRegionAwareness(_dt: number): void {
    const playerRegion = this.getRegionByPosition(this.player.mesh.position);
    if (playerRegion && playerRegion.id !== this.currentRegionId) {
      this.currentRegionId = playerRegion.id;
      if (!playerRegion.discovered) {
        playerRegion.discovered = true;
        gainCultivationUtil(this.getCultivationContext(), Math.max(2, Math.round(5 * playerRegion.cultivationScale)));
        this.showBanner(`发现新区域：${playerRegion.name}`);
      }
    }
  }

  private getRegionByPosition(position: THREE.Vector3): RegionState | null {
    if (this.levelRegions.length === 0 || !this.currentLevel) {
      return null;
    }

    const core = this.levelRegions.find((region) => region.zone === 'core');
    const coreRadius = this.currentLevel.mapSize * 0.22;
    const distanceFromCenter = Math.hypot(position.x, position.z);
    if (core && distanceFromCenter <= coreRadius) {
      return core;
    }

    const zone: RegionState['zone'] =
      position.x >= 0
        ? position.z >= 0
          ? 'ne'
          : 'se'
        : position.z >= 0
          ? 'nw'
          : 'sw';
    return this.levelRegions.find((region) => region.zone === zone) ?? core ?? this.levelRegions[0] ?? null;
  }

  private pickSpawnRegion(): RegionState {
    if (this.levelRegions.length === 0) {
      throw new Error('No level regions configured.');
    }

    let total = 0;
    for (const region of this.levelRegions) {
      total += region.spawnWeight;
    }

    let roll = this.worldRandom() * Math.max(total, 0.001);
    for (const region of this.levelRegions) {
      roll -= region.spawnWeight;
      if (roll <= 0) {
        return region;
      }
    }
    return this.levelRegions[this.levelRegions.length - 1];
  }

  private pickLootQualityForRegion(region: RegionState): LootQuality {
    const levelBias = this.currentLevelIndex >= 0 ? Math.floor(this.currentLevelIndex * 0.3) : 0;
    const minTier = Math.max(1, Math.min(10, region.lootQualityRange[0] + levelBias));
    const maxTier = Math.max(minTier, Math.min(10, region.lootQualityRange[1] + levelBias));
    const tier = minTier + this.worldInt(maxTier - minTier + 1);
    return LOOT_QUALITIES[tier - 1];
  }

  private randomPositionInRegion(region: RegionState, margin: number): THREE.Vector3 {
    const mapSize = this.currentLevel?.mapSize ?? 50;
    const half = mapSize / 2 - margin;
    const quarter = mapSize * 0.12;
    if (region.zone === 'core') {
      const radius = mapSize * 0.2;
      const angle = this.worldRandom() * Math.PI * 2;
      const dist = Math.sqrt(this.worldRandom()) * Math.max(1.2, radius - margin * 0.6);
      return new THREE.Vector3(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
    }

    const minX = region.zone === 'ne' || region.zone === 'se' ? quarter : -half;
    const maxX = region.zone === 'ne' || region.zone === 'se' ? half : -quarter;
    const minZ = region.zone === 'ne' || region.zone === 'nw' ? quarter : -half;
    const maxZ = region.zone === 'ne' || region.zone === 'nw' ? half : -quarter;

    return new THREE.Vector3(
      this.worldRange(minX, maxX),
      0,
      this.worldRange(minZ, maxZ)
    );
  }

  private spawnLoot(level: LevelConfig): void {
    const total = level.targetLoot + 4;
    for (let i = 0; i < total; i += 1) {
      const region = this.pickSpawnRegion();
      const quality = this.pickLootQualityForRegion(region);
      const crate = createLootCrateUtil(quality, level.id);
      crate.position.copy(this.randomPositionInRegion(region, 4.5)).setY(0.64);
      this.scene.add(crate);
      const baseValue = 95 + this.worldInt(110);
      this.lootCrates.push({
        mesh: crate,
        value: Math.round(baseValue * quality.scoreMultiplier * region.scoreScale),
        qualityTier: quality.tier,
        qualityName: quality.name,
        qualityColor: quality.color,
        regionName: region.name,
        cultivationBonus: Math.max(1, Math.round(quality.cultivationBonus * region.cultivationScale)),
        collected: false
      });
    }
  }

  private spawnPickups(level: LevelConfig): void {
    const count = 3 + Math.floor(level.id * 0.9);
    const powers: PowerEffect[] = ['heal', 'shield', 'qi', 'damage', 'speed'];
    const tacticalSkills: TacticalSkillId[] = ['summon', 'bomb', 'volley', 'pulse'];
    const weaponNames = ['踏马连弩', '春联长枪', '赤焰马弓', '舞狮斩刃'];
    const powerNames: Record<PowerEffect, string> = {
      heal: '马上回春丹',
      shield: '马上有盾符',
      qi: '爆竹年气丸',
      damage: '开年锋芒帖',
      speed: '踏云疾蹄令'
    };

    for (let i = 0; i < count; i += 1) {
      const roll = this.worldRandom();
      const kind: PickupState['kind'] = roll < 0.2 ? 'tactical' : roll < 0.56 ? 'weapon' : roll < 0.9 ? 'power' : 'invisibility';
      const effect = kind === 'power' ? this.pickWorldRandom(powers) : undefined;
      const tacticalSkill = kind === 'tactical' ? this.pickWorldRandom(tacticalSkills) : undefined;
      const label =
        kind === 'weapon'
          ? this.pickWorldRandom(weaponNames)
          : kind === 'power'
            ? powerNames[effect as PowerEffect]
            : kind === 'invisibility'
              ? '隐身锦囊'
              : `战术残卷·${TACTICAL_SKILLS[tacticalSkill as TacticalSkillId].name}`;

      const mesh = createPickupModelUtil(kind, level.id);
      mesh.position.copy(this.randomPosition(level.mapSize, 5)).setY(0.9);
      this.scene.add(mesh);
      this.pickups.push({
        mesh,
        kind,
        effect,
        tacticalSkill,
        label,
        value: kind === 'weapon' ? 110 : kind === 'tactical' ? 95 : kind === 'invisibility' ? 0 : 80,
        collected: false
      });
    }
  }

  private spawnEnemies(count: number): void {
    const ctx = this.getEnemySpawnContext();
    for (let i = 0; i < count; i += 1) {
      spawnEnemyUtil(ctx, false);
    }
  }

  private spawnEnemy(isBoss: boolean): void {
    spawnEnemyUtil(this.getEnemySpawnContext(), isBoss);
  }

  private spawnBoss(): void {
    spawnBossUtil(this.getEnemySpawnContext());
  }

  private removeEnemy(index: number): void {
    removeEnemyUtil(this.getEnemySpawnContext(), index);
  }

  private clearLevel(): void {
    for (const object of this.worldObjects) {
      this.scene.remove(object);
    }
    this.worldObjects = [];
    this.obstacles = [];

    for (const enemy of this.enemies) {
      this.scene.remove(enemy.mesh);
      destroyHealthBarUtil(enemy.healthBar);
    }
    this.enemies = [];

    for (const bullet of this.bullets) {
      this.scene.remove(bullet.mesh);
    }
    this.bullets = [];

    for (const projectile of this.enemyProjectiles) {
      this.scene.remove(projectile.mesh);
    }
    this.enemyProjectiles = [];

    for (const summon of this.summons) {
      this.scene.remove(summon.mesh);
    }
    this.summons = [];

    for (const bomb of this.bombs) {
      this.scene.remove(bomb.mesh);
    }
    this.bombs = [];

    for (const fx of this.vfx) {
      this.scene.remove(fx.mesh);
    }
    this.vfx = [];

    for (const loot of this.lootCrates) {
      this.scene.remove(loot.mesh);
    }
    this.lootCrates = [];

    for (const pickup of this.pickups) {
      this.scene.remove(pickup.mesh);
    }
    this.pickups = [];

    for (const packet of this.redPackets) {
      this.scene.remove(packet.mesh);
    }
    this.redPackets = [];

    for (const rune of this.runes) {
      this.scene.remove(rune.mesh);
    }
    this.runes = [];

    for (const zone of this.extractionZones) {
      this.scene.remove(zone.group);
    }
    this.extractionZones = [];

    if (this.lantern.mesh) {
      this.scene.remove(this.lantern.mesh);
      this.lantern.mesh = null;
    }
    this.lantern.life = 0;
    clearSanctuaryUtil(this.getSanctuaryContext(), false);
    this.levelRegions = [];
    this.currentRegionId = -1;
    this.lastLootQualityName = '未拾取';
    this.enemyTypeRecentHistory.length = 0;
    this.levelStartTime = 0;
    this.lastMatchElapsed = 0;
    this.clearRemotePlayers();
  }

  private updateCamera(dt: number): void {
    this.cameraDashRecovery = Math.max(0, this.cameraDashRecovery - dt);
    const desired = this.tempA.copy(this.player.mesh.position).add(this.cameraOffset);
    const lerp = 1 - Math.exp(-dt * (this.cameraDashRecovery > 0 ? 2.2 : 4.4));
    this.camera.position.lerp(desired, lerp);

    const offsetLerp = 1 - Math.exp(-dt * (this.cameraDashRecovery > 0 ? 1.8 : 5.5));
    this.tempB.set(0, 0, 0);
    this.cameraLookOffset.lerp(this.tempB, offsetLerp);

    this.tempC.copy(this.player.mesh.position).setY(0.8).add(this.cameraLookOffset);
    const focusLerp = 1 - Math.exp(-dt * (this.cameraDashRecovery > 0 ? 1.25 : 5.2));
    this.cameraFocus.lerp(this.tempC, focusLerp);
    this.camera.lookAt(this.cameraFocus);
  }

  private emitMeme(key?: EventMemeKey): void {
    if (this.elapsed - this.lastMemeAt < 1.1) {
      return;
    }

    const pool = key ? EVENT_MEMES[key] : MEME_LINES;
    this.ui.memeToast.textContent = pickRandom(pool);
    this.ui.memeToast.classList.add('show');

    if (this.memeHideTimer !== null) {
      window.clearTimeout(this.memeHideTimer);
    }
    this.memeHideTimer = window.setTimeout(() => {
      this.ui.memeToast.classList.remove('show');
    }, 2200);

    this.lastMemeAt = this.elapsed;
  }

  private showBanner(text: string, duration = 1900): void {
    this.ui.extractBanner.textContent = text;
    this.ui.extractBanner.classList.add('visible');

    if (this.bannerHideTimer !== null) {
      window.clearTimeout(this.bannerHideTimer);
    }
    this.bannerHideTimer = window.setTimeout(() => {
      this.ui.extractBanner.classList.remove('visible');
    }, duration);
  }

  private getMovementInput(): THREE.Vector3 {
    const x = Number(this.keys.has('KeyD')) - Number(this.keys.has('KeyA'));
    const z = Number(this.keys.has('KeyS')) - Number(this.keys.has('KeyW'));
    const v = this.tempA.set(x, 0, z);
    if (v.lengthSq() > 1) v.normalize();
    return v;
  }

  private getAimDirection(): THREE.Vector3 {
    this.raycaster.setFromCamera(this.mouseNdc, this.camera);
    const point = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, point)) {
      point.sub(this.player.mesh.position).setY(0);
      if (point.lengthSq() < 0.0001) {
        return new THREE.Vector3(0, 0, -1);
      }
      return point.normalize();
    }
    return new THREE.Vector3(0, 0, -1);
  }

  private getAimGroundPoint(maxDistance: number): THREE.Vector3 {
    this.raycaster.setFromCamera(this.mouseNdc, this.camera);
    const origin = this.player.mesh.position.clone().setY(0);
    const point = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.groundPlane, point)) {
      const fallback = this.getAimDirection();
      return origin.addScaledVector(fallback, maxDistance);
    }

    point.setY(0);
    this.tempA.copy(point).sub(origin).setY(0);
    const distance = this.tempA.length();
    if (distance < 0.4) {
      const fallback = this.getAimDirection();
      return origin.addScaledVector(fallback, Math.min(1.2, maxDistance));
    }
    if (distance > maxDistance) {
      this.tempA.multiplyScalar(maxDistance / distance);
      return origin.add(this.tempA);
    }
    return point;
  }

  private showIntroOverlay(): void {
    showIntroOverlayUtil(this.getOverlayContext());
  }

  private showOverlay(
    kicker: string,
    title: string,
    body: string,
    actionText: string,
    onAction: () => void,
    secondary?: { text: string; onAction: () => void },
    tertiary?: { text: string; onAction: () => void }
  ): void {
    showOverlayUtil(this.getOverlayContext(), kicker, title, body, actionText, onAction, secondary, tertiary);
  }

  private hideOverlay(): void {
    hideOverlayUtil(this.getOverlayContext());
  }

  private syncSkillHud(): void {
    for (let i = 0; i < 3; i += 1) {
      const skill = this.runtimeConfig.skills[i];
      if (!skill) {
        this.ui.skillKey[i].textContent = '-';
        this.ui.skillName[i].textContent = '未配置';
        this.ui.skillCd[i].textContent = '-';
        continue;
      }
      this.ui.skillKey[i].textContent = skill.key.replace('Digit', '');
      this.ui.skillName[i].textContent = skill.name;
      this.ui.skillCd[i].textContent = '就绪';
    }
  }

  private syncTacticalHud(): void {
    for (let i = 0; i < this.tacticalSlots.length; i += 1) {
      const slot = this.tacticalSlots[i];
      if (!slot.skill) {
        this.ui.tacticalName[i].textContent = '未拾取';
        this.ui.tacticalCd[i].textContent = '-';
        continue;
      }

      this.ui.tacticalName[i].textContent = TACTICAL_SKILLS[slot.skill].name;
      this.ui.tacticalCd[i].textContent = slot.cooldown > 0 ? `CD ${slot.cooldown.toFixed(1)}s` : '就绪';
    }
  }

  private assignTacticalSkill(skill: TacticalSkillId): number {
    const existed = this.tacticalSlots.findIndex((slot) => slot.skill === skill);
    if (existed >= 0) {
      this.tacticalSlots[existed].cooldown = 0;
      return existed;
    }

    for (let step = 0; step < this.tacticalSlots.length; step += 1) {
      const index = (this.tacticalAssignCursor + step) % this.tacticalSlots.length;
      if (!this.tacticalSlots[index].skill) {
        this.tacticalSlots[index].skill = skill;
        this.tacticalSlots[index].cooldown = 0;
        this.tacticalAssignCursor = (index + 1) % this.tacticalSlots.length;
        return index;
      }
    }

    const index = this.tacticalAssignCursor % this.tacticalSlots.length;
    this.tacticalSlots[index].skill = skill;
    this.tacticalSlots[index].cooldown = 0;
    this.tacticalAssignCursor = (index + 1) % this.tacticalSlots.length;
    return index;
  }

  private resetSkillCooldowns(): void {
    this.skillCooldowns['skill-1'] = 0;
    this.skillCooldowns['skill-2'] = 0;
    this.skillCooldowns['skill-3'] = 0;
  }

  private stepSkillCooldowns(dt: number): void {
    this.skillCooldowns['skill-1'] = Math.max(0, this.skillCooldowns['skill-1'] - dt);
    this.skillCooldowns['skill-2'] = Math.max(0, this.skillCooldowns['skill-2'] - dt);
    this.skillCooldowns['skill-3'] = Math.max(0, this.skillCooldowns['skill-3'] - dt);
  }

  private reloadModelTemplates(): void {
    const ticket = ++this.modelLoadTicket;
    const { playerModelDataUrl, enemyModelDataUrl, bossModelDataUrl } = this.runtimeConfig.models;
    const enemyTypes = this.runtimeConfig.enemyTypes;
    const enemyTypeTemplateTasks = enemyTypes.map((enemyType) => this.loadModelTemplate(enemyType.modelDataUrl));

    Promise.all([
      this.loadModelTemplate(playerModelDataUrl),
      this.loadModelTemplate(enemyModelDataUrl),
      this.loadModelTemplate(bossModelDataUrl),
      ...enemyTypeTemplateTasks
    ]).then((templates) => {
      if (ticket !== this.modelLoadTicket) {
        return;
      }

      const [player, enemy, boss, ...enemyTypeTemplates] = templates;

      this.playerTemplate = player;
      this.enemyTemplate = enemy;
      this.bossTemplate = boss;
      this.enemyTypeTemplates.clear();
      for (let i = 0; i < enemyTypes.length; i += 1) {
        this.enemyTypeTemplates.set(enemyTypes[i].id, enemyTypeTemplates[i] ?? null);
      }

      const position = this.player.mesh.position.clone();
      const rotation = this.player.mesh.rotation.y;
      this.scene.remove(this.player.mesh);
      this.player.mesh = createPlayerModelUtil(this.getModelFactoryContext(), this.selectedClassId, this.localTeam, false);
      this.player.mesh.position.copy(position);
      this.player.mesh.rotation.y = rotation;
      this.scene.add(this.player.mesh);
    });
  }

  private loadModelTemplate(dataUrl?: string): Promise<THREE.Object3D | null> {
    if (!dataUrl) {
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      this.gltfLoader.load(
        dataUrl,
        (gltf) => resolve(gltf.scene),
        undefined,
        () => resolve(null)
      );
    });
  }

  private randomSpawnPosition(): THREE.Vector3 {
    const level = this.currentLevel;
    if (!level) {
      return new THREE.Vector3();
    }

    const minDistance = Math.max(10, level.mapSize * 0.14);
    for (let i = 0; i < 22; i += 1) {
      const region = this.levelRegions.length > 0 ? this.pickSpawnRegion() : null;
      const pos = region ? this.randomPositionInRegion(region, 2.6) : this.randomPosition(level.mapSize, 2.6);
      if (pos.distanceToSquared(this.player.mesh.position) >= minDistance * minDistance) {
        return pos;
      }
    }

    return this.randomPosition(level.mapSize, 2.6);
  }

  private randomPosition(mapSize: number, margin: number): THREE.Vector3 {
    const half = mapSize / 2 - margin;
    return new THREE.Vector3(this.worldRange(-half, half), 0, this.worldRange(-half, half));
  }

  private consumeKey(code: string): boolean {
    if (!this.justPressed.has(code)) {
      return false;
    }
    this.justPressed.delete(code);
    return true;
  }

  private getUI<T extends HTMLElement = HTMLElement>(selector: string): T {
    const node = document.querySelector<T>(selector);
    if (!node) {
      throw new Error(`Missing required UI node: ${selector}`);
    }
    return node;
  }
}
