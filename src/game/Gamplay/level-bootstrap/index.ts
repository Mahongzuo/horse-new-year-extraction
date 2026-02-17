/**
 * 关卡启动模块 - 关卡初始化、场景构建、玩家出生、状态重置
 */
import * as THREE from 'three';
import { pickRandom } from '../math-utils';
import type { LevelConfig } from '../../data';

export interface ILevelBootstrapContext {
  levels: LevelConfig[];
  finishCampaign: () => void;
  setPaused: (paused: boolean) => void;
  toggleBackpack: (open: boolean) => void;
  clearLevel: () => void;
  setCurrentLevelIndex: (i: number) => void;
  setCurrentLevel: (level: LevelConfig) => void;
  resolveLevelWorldSeed: (index: number) => number;
  resetLevelWorldSeed: (seed: number) => void;
  isRoomHost: () => boolean;
  setPendingLevelWorldSeed: (seed: number | null) => void;
  applyPalette: (level: LevelConfig) => void;
  buildArena: (level: LevelConfig) => void;
  configureLevelRegions: (level: LevelConfig) => void;
  spawnLoot: (level: LevelConfig) => void;
  spawnPickups: (level: LevelConfig) => void;
  spawnRunes: (level: LevelConfig) => void;
  createExtractionZones: (level: LevelConfig) => void;
  spawnEnemies: (count: number) => void;
  setPlayerPosition: (pos: THREE.Vector3) => void;
  setPlayerVelocity: (x: number, y: number, z: number) => void;
  applyClassLoadout: (resetHealth: boolean, resetWeaponStats?: boolean) => void;
  setPlayerHp: (v: number) => void;
  setPlayerShield: (v: number) => void;
  setPlayerQi: (v: number) => void;
  setPlayerInvulnerability: (v: number) => void;
  setPlayerShootCooldown: (v: number) => void;
  resetSkillCooldowns: () => void;
  setCounterWindow: (v: number) => void;
  setLevelElapsed: (v: number) => void;
  setEnemyThreat: (v: number) => void;
  setTimer: (v: number) => void;
  setSpawnTimer: (v: number) => void;
  setGambleTimer: (v: number) => void;
  setLootCollected: (v: number) => void;
  setLastLootQualityName: (v: string) => void;
  setKills: (v: number) => void;
  setGreed: (v: number) => void;
  setAlert: (v: number) => void;
  setRedPacketDropTimer: (v: number) => void;
  setRedPackets: (arr: unknown[]) => void;
  setStealthTimer: (v: number) => void;
  setStealthBroken: (v: boolean) => void;
  setExtractionUnlocked: (v: boolean) => void;
  setExtractionProgress: (v: number) => void;
  setActiveExtraction: (v: number) => void;
  setWindowsUsed: (v: number) => void;
  setWindowTimer: (v: number) => void;
  setFrenzy: (v: boolean) => void;
  setRunesActivated: (v: number) => void;
  setBossSpawned: (v: boolean) => void;
  setBossDefeated: (v: boolean) => void;
  setCurrentRegionId: (v: number) => void;
  clearSanctuary: (full: boolean) => void;
  clearEnemyTypeRecentHistory: () => void;
  setState: (state: string) => void;
  hideOverlay: () => void;
  showBanner: (msg: string, duration?: number) => void;
  getClassConfig: () => { name: string; startShield: number };
  getPlayerMaxHp: () => number;
  getBattleMode: () => string;
  getLocalTeam: () => string;
  syncRoomLevelStart: (index: number) => void;
  saveCampaignCheckpoint: (index: number) => void;
  updateHud: () => void;
  emitMeme: () => void;
  broadcastLocalRoomState: (force?: boolean) => void;
  redPacketDropInterval: number;
}

export function bootstrapLevel(ctx: ILevelBootstrapContext, index: number): void {
  const levels = ctx.levels;
  if (index < 0 || index >= levels.length) {
    ctx.finishCampaign();
    return;
  }

  ctx.setPaused(false);
  ctx.toggleBackpack(false);
  ctx.clearLevel();
  ctx.setCurrentLevelIndex(index);
  ctx.setCurrentLevel(levels[index]);
  const levelWorldSeed = ctx.resolveLevelWorldSeed(index);
  ctx.resetLevelWorldSeed(levelWorldSeed);
  if (!ctx.isRoomHost()) {
    ctx.setPendingLevelWorldSeed(null);
  }

  const level = levels[index];
  ctx.applyPalette(level);
  ctx.buildArena(level);
  ctx.configureLevelRegions(level);
  ctx.spawnLoot(level);
  ctx.spawnPickups(level);
  if (level.specialRule === 'rune') {
    ctx.spawnRunes(level);
  }
  ctx.createExtractionZones(level);
  ctx.spawnEnemies(level.initialEnemies);

  const mapCenter = 0;
  const halfSize = level.mapSize / 2;
  const offset = 4;
  const corners = [
    new THREE.Vector3(-halfSize + offset, 0, -halfSize + offset),
    new THREE.Vector3(halfSize - offset, 0, -halfSize + offset),
    new THREE.Vector3(-halfSize + offset, 0, halfSize - offset),
    new THREE.Vector3(halfSize - offset, 0, halfSize - offset)
  ];
  const spawnPoint = pickRandom(corners);

  ctx.setPlayerPosition(spawnPoint);
  ctx.setPlayerVelocity(0, 0, 0);
  ctx.applyClassLoadout(true, false);
  ctx.setPlayerHp(ctx.getPlayerMaxHp());
  ctx.setPlayerShield(ctx.getClassConfig().startShield);
  ctx.setPlayerQi(100);
  ctx.setPlayerInvulnerability(0);
  ctx.setPlayerShootCooldown(0);
  ctx.resetSkillCooldowns();
  ctx.setCounterWindow(0);
  ctx.setLevelElapsed(0);
  ctx.setEnemyThreat(Math.max(1, 1 + index * 0.16));

  ctx.setTimer(level.timeLimit);
  ctx.setSpawnTimer(2);
  ctx.setGambleTimer(14);

  ctx.setLootCollected(0);
  ctx.setLastLootQualityName('未拾取');
  ctx.setKills(0);
  ctx.setGreed(0);
  ctx.setAlert(0);
  ctx.setRedPacketDropTimer(ctx.redPacketDropInterval);
  ctx.setRedPackets([]);
  ctx.setStealthTimer(0);
  ctx.setStealthBroken(false);

  ctx.setExtractionUnlocked(false);
  ctx.setExtractionProgress(0);
  ctx.setActiveExtraction(-1);
  ctx.setWindowsUsed(0);
  ctx.setWindowTimer(0);
  ctx.setFrenzy(false);

  ctx.setRunesActivated(0);
  ctx.setBossSpawned(false);
  ctx.setBossDefeated(false);
  ctx.setCurrentRegionId(-1);
  ctx.clearSanctuary(true);
  ctx.clearEnemyTypeRecentHistory();

  ctx.setState('running');
  ctx.hideOverlay();
  const className = ctx.getClassConfig().name;
  const modeLabel = ctx.getBattleMode() === 'duo'
    ? `2v2·${ctx.getLocalTeam() === 'blue' ? '青岚队' : '赤焰队'}`
    : '乱斗';
  ctx.showBanner(`第 ${level.id} 关：${level.name} · ${level.subtitle} · ${className} · ${modeLabel}`, 2600);
  ctx.syncRoomLevelStart(index);
  ctx.broadcastLocalRoomState(true);
  ctx.saveCampaignCheckpoint(index);
  ctx.emitMeme();
  ctx.updateHud();
}
