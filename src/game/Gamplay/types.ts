import type * as THREE from 'three';
import type { TacticalKey, TacticalSkillId } from './constants';
import type { EnemyBehavior } from '../runtime-config';

export type GameState = 'menu' | 'running' | 'levelComplete' | 'gameOver' | 'campaignComplete';
export type SkillId = 'skill-1' | 'skill-2' | 'skill-3';
export type PowerEffect = 'heal' | 'shield' | 'qi' | 'damage' | 'speed';
export type EnemyKind = EnemyBehavior;
export type RegionSkillFlavor = 'normal' | 'rush' | 'arc' | 'burst' | 'guard';
export type BackpackRarity = 'common' | 'rare' | 'epic';
export type BattleMode = 'brawl' | 'duo';
export type TeamId = 'free' | 'red' | 'blue';
export type PlayerClassId =
  | 'marksman'
  | 'stormlancer'
  | 'blazeguard'
  | 'mystic'
  | 'warden'
  | 'saboteur'
  | 'assassin'
  | 'support';
export type PrimaryAttackPattern = 'projectile' | 'meleeWave' | 'groundSpell' | 'dashStrike';
export type ClassPrimaryVfxFlavor =
  | 'sunshot'
  | 'windblade'
  | 'embercleave'
  | 'ghostfire'
  | 'ironshock'
  | 'firecracker'
  | 'shadowfang'
  | 'lotusbloom';
export type ClassSkillVfxFlavor =
  | 'sunflare'
  | 'stormtrail'
  | 'moltenguard'
  | 'spiritlantern'
  | 'aegiswall'
  | 'blastsigil'
  | 'nightstep'
  | 'springblessing';

export interface HealthBarState {
  root: HTMLDivElement;
  fill: HTMLDivElement;
  innerWidth: number;
  offsetY: number;
}

export interface BackpackItemState {
  id: string;
  name: string;
  description: string;
  effect: PowerEffect;
  potency: number;
  rarity: BackpackRarity;
}

export interface SanctuaryState {
  group: THREE.Group | null;
  ring: THREE.Mesh | null;
  aura: THREE.Mesh | null;
  position: THREE.Vector3;
  radius: number;
  life: number;
  spawnTimer: number;
}

export interface PlayerState {
  mesh: THREE.Group;
  healthBar: HealthBarState;
  shieldMesh: THREE.Mesh;
  hp: number;
  maxHp: number;
  shield: number;
  qi: number;
  speedBase: number;
  speedBonus: number;
  velocity: THREE.Vector3;
  invulnerability: number;
  shootCooldown: number;
}

export interface EnemyState {
  mesh: THREE.Group;
  healthBar: HealthBarState;
  typeId: string;
  kind: EnemyKind;
  regionId: number;
  regionName: string;
  regionSkillFlavor: RegionSkillFlavor;
  regionSkillPower: number;
  name: string;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  attackRange: number;
  attackCooldown: number;
  attackTimer: number;
  skillCooldown: number;
  skillTimer: number;
  chargeTime: number;
  stunTimer: number;
  scoreReward: number;
  cultivationReward: number;
  isBoss: boolean;
}

export interface EnemyProjectileState {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  damage: number;
  life: number;
  hitRadius: number;
  splashRadius: number;
}

export interface BulletState {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  damage: number;
  radius: number;
  splashRadius: number;
  stun: number;
  pierce: number;
  hitColor: string;
  healOnHit: number;
}

export interface LootState {
  mesh: THREE.Group;
  value: number;
  qualityTier: number;
  qualityName: string;
  qualityColor: string;
  regionName: string;
  cultivationBonus: number;
  collected: boolean;
}

export interface RegionState {
  id: number;
  name: string;
  zone: 'ne' | 'nw' | 'sw' | 'se' | 'core';
  difficulty: number;
  hpScale: number;
  damageScale: number;
  speedScale: number;
  skillCooldownScale: number;
  skillPowerScale: number;
  cultivationScale: number;
  scoreScale: number;
  lootQualityRange: [number, number];
  spawnWeight: number;
  skillFlavor: RegionSkillFlavor;
  tint: string;
  discovered: boolean;
  fogOpacity: number;
  fogMesh?: THREE.Mesh;
}

export interface PickupState {
  mesh: THREE.Group;
  kind: 'weapon' | 'power' | 'tactical' | 'invisibility';
  effect?: PowerEffect;
  tacticalSkill?: TacticalSkillId;
  label: string;
  value: number;
  collected: boolean;
}

export interface RedPacketState {
  mesh: THREE.Group;
  amount: number;
  collected: boolean;
  life: number;
}

export interface RuneState {
  mesh: THREE.Mesh;
  activated: boolean;
}

export interface ObstacleState {
  mesh: THREE.Object3D;
  radius: number;
}

export interface TacticalSlotState {
  key: TacticalKey;
  skill: TacticalSkillId | null;
  cooldown: number;
}

export interface SummonState {
  mesh: THREE.Group;
  life: number;
  fireCooldown: number;
}

export interface BombState {
  mesh: THREE.Mesh;
  timer: number;
  damage: number;
  radius: number;
}

export interface ExtractionZone {
  group: THREE.Group;
  ring: THREE.Mesh;
  beacon: THREE.Mesh;
  position: THREE.Vector3;
}

export interface LanternField {
  mesh: THREE.Mesh | null;
  position: THREE.Vector3;
  radius: number;
  life: number;
}

export interface VfxState {
  mesh: THREE.Object3D;
  life: number;
  maxLife: number;
  scaleSpeed: number;
  fadeOut: boolean;
  velocity?: THREE.Vector3;
}

export interface PlayerClassConfig {
  id: PlayerClassId;
  name: string;
  role: string;
  description: string;
  counterTargets: PlayerClassId[];
  hpMultiplier: number;
  weaponDamageMultiplier: number;
  fireRateMultiplier: number;
  qiRegenMultiplier: number;
  speedBonus: number;
  startShield: number;
  pvpDamageMultiplier: number;
  pvpTakenMultiplier: number;
}

export interface BattleModeConfig {
  id: BattleMode;
  name: string;
  description: string;
}

export interface ClassCombatStyle {
  attackPattern: PrimaryAttackPattern;
  primaryVfxFlavor: ClassPrimaryVfxFlavor;
  skillVfxFlavor: ClassSkillVfxFlavor;
  attackRange: number;
  attackRadius: number;
  dashDistance: number;
  dashWidth: number;
  extraShots: number;
  spreadStep: number;
  damageMultiplier: number;
  projectileSpeedMultiplier: number;
  projectileLifeMultiplier: number;
  projectileScale: number;
  projectileRadius: number;
  projectileSplashRadius: number;
  projectileStun: number;
  projectilePierce: number;
  projectileColor: string;
  projectileEmissive: string;
  hitColor: string;
  hitHeal: number;
  skillColor: string;
  dashMultiplier: number;
  shieldMultiplier: number;
  novaMultiplier: number;
}

export interface ClassVisualStyle {
  body: string;
  robe: string;
  trim: string;
  mane: string;
  emblem: string;
}

export interface CampaignSaveState {
  version: 1;
  levelIndex: number;
  score: number;
  campaignKills: number;
  campaignLoot: number;
  campaignMaxGreed: number;
  weaponTier: number;
  weaponDamage: number;
  shootInterval: number;
  damageBonus: number;
  powerStacks: number;
  speedBonus: number;
  cultivationXp: number;
  cultivationStage: number;
  tacticalSkills: Array<TacticalSkillId | null>;
  selectedClassId: PlayerClassId;
  battleMode: BattleMode;
  preferredTeam: TeamId;
  savedAt: number;
}

export interface RemotePlayerState {
  id: string;
  name: string;
  classId: PlayerClassId;
  mode: BattleMode;
  teamId: TeamId;
  mesh: THREE.Group;
  healthBar: HealthBarState;
  stealthActive: boolean;
  hp: number;
  maxHp: number;
  shield: number;
  levelIndex: number;
  alive: boolean;
  lastUpdateAt: number;
  targetPosition: THREE.Vector3;
  targetVelocity: THREE.Vector3;
  targetRotationY: number;
}

export interface RoomRosterMember {
  id: string;
  name: string;
  classId: PlayerClassId;
  mode: BattleMode;
  teamId: TeamId;
  levelIndex: number;
  ready: boolean;
  livesLeft: number;
  score: number;
  pvpKills: number;
  pvpDeaths: number;
  pvpAssists: number;
  cultivationStage: number;
  redPacketAmount: number;
  updatedAt: number;
}

export interface LobbySlotViewModel {
  slotId: string;
  playerId: string | null;
  name: string;
  className: string;
  ready: boolean;
  teamId: TeamId;
  isHost: boolean;
  isSelf: boolean;
}

export interface LobbyViewModel {
  inRoom: boolean;
  roomId: string;
  isHost: boolean;
  mode: BattleMode;
  playerCount: number;
  readyCount: number;
  slots: LobbySlotViewModel[];
}

export interface TeamOption {
  id: Exclude<TeamId, 'free'>;
  name: string;
  count: number;
  available: boolean;
}

export interface UIRefs {
  level: HTMLElement;
  health: HTMLElement;
  shield: HTMLElement;
  qi: HTMLElement;
  score: HTMLElement;
  objective: HTMLElement;
  greed: HTMLElement;
  alert: HTMLElement;
  window: HTMLElement;
  loot: HTMLElement;
  redPacket: HTMLElement;
  kills: HTMLElement;
  timer: HTMLElement;
  region: HTMLElement;
  lootQuality: HTMLElement;
  weapon: HTMLElement;
  power: HTMLElement;
  extractBanner: HTMLElement;
  memeToast: HTMLElement;
  overlay: HTMLDivElement;
  overlayKicker: HTMLElement;
  overlayTitle: HTMLElement;
  overlayBody: HTMLElement;
  overlayAction: HTMLButtonElement;
  overlaySecondary: HTMLButtonElement;
  overlayTertiary: HTMLButtonElement;
  overlayPauseTools: HTMLDivElement;
  overlayLevelSelect: HTMLSelectElement;
  overlayClassSelect: HTMLSelectElement;
  overlayModeSelect: HTMLSelectElement;
  overlayTeamSelect: HTMLSelectElement;
  overlayTeamTip: HTMLElement;
  overlaySave: HTMLButtonElement;
  overlayLoad: HTMLButtonElement;
  skillKey: [HTMLElement, HTMLElement, HTMLElement];
  skillName: [HTMLElement, HTMLElement, HTMLElement];
  skillCd: [HTMLElement, HTMLElement, HTMLElement];
  tacticalName: [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
  tacticalCd: [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
  counterCd: HTMLElement;
  cultivationRank: HTMLElement;
  cultivationXp: HTMLElement;
  cultivationBonus: HTMLElement;
  enemyThreat: HTMLElement;
  redPacketFxLayer: HTMLDivElement;
  backpackOverlay: HTMLDivElement;
  backpackList: HTMLDivElement;
  backpackDetailTitle: HTMLElement;
  backpackDetailBody: HTMLElement;
  backpackUse: HTMLButtonElement;
  backpackClose: HTMLButtonElement;
  backpackStatus: HTMLElement;
}
