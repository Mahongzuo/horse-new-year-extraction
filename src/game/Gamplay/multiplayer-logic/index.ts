/**
 * 多人联机逻辑模块 - 房间连接、远程玩家同步、PvP 伤害/淘汰
 */
import * as THREE from 'three';
import { clamp } from '../math-utils';
import { createRoomCode, createSessionId } from '../math-utils';
import { RoomSyncClient } from '../multiplayer';
import type {
  MultiplayerDamageEvent,
  MultiplayerEliminationEvent,
  MultiplayerLevelSyncEvent,
  MultiplayerStateSnapshot
} from '../multiplayer';
import { PLAYER_MAX_LIVES } from '../game-constants';
import { CULTIVATION_STAGES } from '../constants';
import { createHealthBar as createHealthBarUtil, updateHealthBar as updateHealthBarUtil, destroyHealthBar as destroyHealthBarUtil } from '../health-bar';
import type {
  RemotePlayerState,
  RoomRosterMember,
  EnemyState,
  PickupState,
  RedPacketState,
  SanctuaryState
} from '../types';
import type { PlayerClassId, BattleMode, TeamId } from '../types';

export interface IMultiplayerContext {
  state: string;
  localPlayerId: string;
  localPlayerName: string;
  roomId: string;
  roomHostId: string;
  roomSync: RoomSyncClient | null;
  roomRoster: Map<string, RoomRosterMember>;
  remotePlayers: Map<string, RemotePlayerState>;
  handledDamageEventIds: Set<string>;
  handledEliminationEventIds: Set<string>;
  currentLevelIndex: number;
  runtimeConfig: { levels: Array<unknown> };
  maxPlayers: number;
  elapsed: number;
  lastRoomStateBroadcastAt: number;
  roomStateBroadcastInterval: number;
  roomSyncInterval: number | null;
  battleMode: BattleMode;
  localTeam: TeamId;
  selectedClassId: PlayerClassId;
  matchUsesRoomRules: boolean;
  matchParticipantIds: Set<string>;
  player: { mesh: THREE.Group; velocity: THREE.Vector3; hp: number; maxHp: number; shield: number };
  score: number;
  livesLeft: number;
  pvpKills: number;
  pvpDeaths: number;
  pvpAssists: number;
  cultivationStage: number;
  redPacketAmount: number;
  scene: THREE.Scene;
  healthBarLayer: HTMLDivElement;
  pvpDebug: boolean;
  isStealthActive: () => boolean;
  setRoomSync: (client: RoomSyncClient | null) => void;
  setRoomId: (id: string) => void;
  setRoomHostId: (id: string) => void;
  setLocalPlayerId: (id: string) => void;
  setPendingLevelWorldSeed: (seed: number | null) => void;
  setLevelStartTime: (t: number) => void;
  setRoomSyncInterval: (id: number | null) => void;
  setLastRoomStateBroadcastAt: (t: number) => void;
  setBattleMode: (mode: BattleMode) => void;
  clearRemotePlayers: () => void;
  removeRemotePlayer: (playerId: string, removeRoster?: boolean) => void;
  createRemotePlayerModel: (playerId: string, classId: PlayerClassId, teamId: TeamId) => THREE.Group;
  resolveObstacleCollision: (pos: THREE.Vector3, radius: number) => void;
  resolveDynamicCollision: (pos: THREE.Vector3, radius: number, otherPos: THREE.Vector3, otherRadius: number, factor: number) => void;
  setLocalReady: (ready: boolean, showBanner?: boolean) => void;
  resetLevelWorldSeed: (seed: number) => void;
  startCampaignFromLevel: (index: number) => void;
  exitToMenu: () => void;
  damagePlayer: (amount: number, attackerId: string) => void;
  showBanner: (msg: string, duration?: number) => void;
  emitMatchConfigChange: () => void;
  refreshIntroOverlayIfVisible: () => void;
  ensurePreferredTeamAvailableForDuo: () => void;
  syncLocalTeamByMode: () => void;
  normalizeClassId: (id: string | undefined) => PlayerClassId;
  normalizeBattleMode: (mode: string | undefined) => BattleMode;
  normalizeTeamId: (id: string | undefined) => TeamId;
  isRoomHost: () => boolean;
  isHostileTeam: (teamId: TeamId) => boolean;
  localReady: boolean;
  onLocalPvpKill: () => void;
  onLocalPvpAssist: () => void;
  onRosterPvpUpdate: (killerId: string, assistantIds: string[], victimId: string) => void;
  spawnEnemy: (isBoss: boolean, typeId?: string, pos?: [number, number, number], name?: string) => void;

  // 房主权威同步数据
  enemies: EnemyState[];
  pickups: PickupState[];
  redPackets: RedPacketState[];
  sanctuary: SanctuaryState;
  paused: boolean;
  setPaused: (paused: boolean) => void;
  setScore: (v: number) => void;
  setLivesLeft: (v: number) => void;
  setPvpKills: (v: number) => void;
  setPvpDeaths: (v: number) => void;
  setPvpAssists: (v: number) => void;
  setRedPacketAmount: (v: number) => void;
  removeEnemy: (index: number, skipRewards?: boolean) => void;
  spawnPickup: (data: { kind: string, position: [number, number, number], label: string, value: number, tacticalSkill?: string }) => void;
  spawnRedPacket: (position: [number, number, number]) => void;
  isHostPaused: boolean;
  setIsHostPaused: (v: boolean) => void;
  finishMultiplayerMatch: (reason: string) => void;
}

export type GetMultiplayerContext = () => IMultiplayerContext;

export interface ConnectToRoomOptions {
  preferHost?: boolean;
}

export function connectToRoom(
  getCtx: GetMultiplayerContext,
  roomId: string,
  hostId: string,
  options?: ConnectToRoomOptions
): void {
  const ctx = getCtx();
  const normalizedRoomId = (roomId || '').trim().toUpperCase() || createRoomCode();
  const normalizedHostId = (hostId || '').trim();
  const shouldActAsHost =
    options?.preferHost === true
      ? true
      : options?.preferHost === false
        ? false
        : !normalizedHostId || normalizedHostId === ctx.localPlayerId;

  if (
    ctx.roomSync
    && ctx.roomId === normalizedRoomId
    && ((shouldActAsHost && ctx.isRoomHost()) || (!shouldActAsHost && !ctx.isRoomHost()))
  ) {
    return;
  }

  if (ctx.roomSync) {
    ctx.roomSync.dispose(true);
  }

  ctx.setRoomId(normalizedRoomId);

  if (shouldActAsHost) {
    ctx.setLocalPlayerId('HOST');
  } else if (ctx.localPlayerId === 'HOST') {
    ctx.setLocalPlayerId(createSessionId('player'));
  }
  ctx.setRoomHostId('HOST');
  // 重要：ctx 是一个属性快照，setLocalPlayerId 更新的是 PlayGame 实例上的值，
  // 而 ctx.localPlayerId 仍然是旧值。必须重新获取最新的 localPlayerId。
  const freshCtx = getCtx();
  const syncLocalId = freshCtx.localPlayerId;

  ctx.clearRemotePlayers();
  ctx.roomRoster.clear();
  ctx.handledDamageEventIds.clear();
  ctx.handledEliminationEventIds.clear();
  ctx.setLocalReady(false, false);
  ctx.setPendingLevelWorldSeed(null);
  ctx.resetLevelWorldSeed(1);

  const roomSync = new RoomSyncClient(normalizedRoomId, syncLocalId, {
    onState: (snapshot) => handleRemotePlayerSnapshot(getCtx(), snapshot),
    onDamage: (event) => handleIncomingPlayerDamage(getCtx(), event),
    onLevelSync: (event) => handleRoomLevelSync(getCtx(), event),
    onElimination: (event) => handleIncomingEliminationEvent(getCtx(), event),
    onLeave: (playerId) => removeRemotePlayer(getCtx(), playerId),
    onReset: (fromPlayerId) => handleRoomReset(getCtx(), fromPlayerId)
  });

  ctx.setRoomSync(roomSync);
  ctx.emitMatchConfigChange();

  if (!roomSync.isEnabled()) {
    ctx.showBanner('当前浏览器不支持多人同步通道。', 1800);
    return;
  }

  // 使用 getCtx() 获取最新的上下文（包含刚设置的 roomSync），以确保初始广播能正常工作
  broadcastLocalRoomState(getCtx(), true);

  if (ctx.roomSyncInterval) {
    window.clearInterval(ctx.roomSyncInterval);
  }
  const intervalId = window.setInterval(() => {
    // 每次回调都获取最新上下文，避免使用过时的快照
    const latestCtx = getCtx();
    if (latestCtx.roomSync && latestCtx.state === 'menu') {
      broadcastLocalRoomState(latestCtx, true);
    }
  }, 1000);
  ctx.setRoomSyncInterval(intervalId);
}

export function handleRoomLevelSync(ctx: IMultiplayerContext, event: MultiplayerLevelSyncEvent): void {
  if (event.fromPlayerId !== ctx.roomHostId || ctx.isRoomHost()) {
    return;
  }

  const levelIndex = Math.round(clamp(event.levelIndex, 0, ctx.runtimeConfig.levels.length - 1));
  ctx.setPendingLevelWorldSeed(
    typeof event.worldSeed === 'number' ? Math.max(1, Math.floor(event.worldSeed)) : null
  );
  if (typeof event.levelStartTime === 'number' && event.levelStartTime > 0) {
    ctx.setLevelStartTime(event.levelStartTime);
  }
  if (ctx.currentLevelIndex === levelIndex && ctx.state === 'running') {
    return;
  }

  ctx.startCampaignFromLevel(levelIndex);
  ctx.showBanner('房主切换了关卡，已同步战场。', 1700);
}

export function handleRoomReset(ctx: IMultiplayerContext, fromPlayerId: string): void {
  if (fromPlayerId !== ctx.roomHostId || ctx.isRoomHost()) {
    return;
  }

  ctx.clearRemotePlayers();
  ctx.exitToMenu();
  ctx.showBanner('房主结束了战局，已返回主菜单。', 1800);
}

export function createLocalRoomSnapshot(ctx: IMultiplayerContext): MultiplayerStateSnapshot {
  const levelIndex = ctx.currentLevelIndex >= 0 ? ctx.currentLevelIndex : -1;
  return {
    id: ctx.localPlayerId,
    name: ctx.localPlayerName,
    levelIndex,
    classId: ctx.selectedClassId,
    mode: ctx.battleMode,
    teamId: ctx.localTeam,
    ready: ctx.localReady,
    livesLeft: ctx.livesLeft,
    score: Math.round(ctx.score),
    pvpKills: ctx.pvpKills,
    pvpDeaths: ctx.pvpDeaths,
    pvpAssists: ctx.pvpAssists,
    cultivationStage: ctx.cultivationStage,
    redPacketAmount: ctx.redPacketAmount,
    stealthActive: ctx.isStealthActive(),
    position: [ctx.player.mesh.position.x, ctx.player.mesh.position.y, ctx.player.mesh.position.z],
    velocity: [ctx.player.velocity.x, ctx.player.velocity.y, ctx.player.velocity.z],
    rotationY: ctx.player.mesh.rotation.y,
    hp: ctx.player.hp,
    maxHp: ctx.player.maxHp,
    shield: ctx.player.shield,
    alive: ctx.player.hp > 0 && ctx.state === 'running' && ctx.livesLeft > 0,
    updatedAt: Date.now(),
    gameState: ctx.state as any,

    // 如果是房主，广播世界状态
    isPaused: ctx.isRoomHost() ? ctx.paused : undefined,
    enemies: ctx.isRoomHost() ? ctx.enemies.map(e => ({
      typeId: e.typeId,
      position: [e.mesh.position.x, e.mesh.position.y, e.mesh.position.z],
      hp: e.hp,
      maxHp: e.maxHp,
      isBoss: e.isBoss,
      name: e.name
    })) : undefined,
    pickups: ctx.isRoomHost() ? ctx.pickups.map(p => ({
      kind: p.kind,
      position: [p.mesh.position.x, p.mesh.position.y, p.mesh.position.z],
      collected: p.collected,
      label: p.label,
      value: p.value,
      tacticalSkill: p.tacticalSkill
    })) : undefined,
    redPackets: ctx.isRoomHost() ? ctx.redPackets.map(r => ({
      position: [r.mesh.position.x, r.mesh.position.y, r.mesh.position.z],
      collected: r.collected
    })) : undefined,
    sanctuary: ctx.isRoomHost() ? {
      position: [ctx.sanctuary.position.x, ctx.sanctuary.position.y, ctx.sanctuary.position.z],
      radius: ctx.sanctuary.radius,
      life: ctx.sanctuary.life
    } : undefined,
    roster: ctx.isRoomHost() ? Array.from(ctx.roomRoster.values()) : undefined
  };
}

export function broadcastLocalRoomState(ctx: IMultiplayerContext, force = false): void {
  if (!ctx.roomSync) {
    return;
  }

  const snapshot = createLocalRoomSnapshot(ctx);

  if (!force && ctx.elapsed - ctx.lastRoomStateBroadcastAt < ctx.roomStateBroadcastInterval) {
    return;
  }

  ctx.setLastRoomStateBroadcastAt(ctx.elapsed);
  if (force) {
    ctx.roomSync.announce(snapshot);
    return;
  }
  ctx.roomSync.sendState(snapshot);
}

export function handleRemotePlayerSnapshot(ctx: IMultiplayerContext, snapshot: MultiplayerStateSnapshot): void {
  if (!snapshot?.id || snapshot.id === ctx.localPlayerId) {
    return;
  }

  const classId = ctx.normalizeClassId(snapshot.classId);
  const mode = ctx.normalizeBattleMode(snapshot.mode);
  const teamId = ctx.normalizeTeamId(snapshot.teamId);
  const ready = Boolean(snapshot.ready);
  const livesLeft = Math.max(0, Math.round(snapshot.livesLeft ?? PLAYER_MAX_LIVES));
  const score = Math.round(snapshot.score ?? 0);
  const pvpKills = Math.max(0, Math.round(snapshot.pvpKills ?? 0));
  const pvpDeaths = Math.max(0, Math.round(snapshot.pvpDeaths ?? 0));
  const pvpAssists = Math.max(0, Math.round(snapshot.pvpAssists ?? 0));
  const cultivationStage = Math.round(clamp(Number(snapshot.cultivationStage) || 0, 0, CULTIVATION_STAGES.length - 1));
  const redPacketAmount = Math.max(0, Math.round(snapshot.redPacketAmount ?? 0));
  const stealthActive = Boolean(snapshot.stealthActive);
  const previousRoster = ctx.roomRoster.get(snapshot.id);
  ctx.roomRoster.set(snapshot.id, {
    id: snapshot.id,
    name: snapshot.name,
    classId,
    mode,
    teamId,
    levelIndex: snapshot.levelIndex,
    ready,
    livesLeft,
    score,
    pvpKills,
    pvpDeaths,
    pvpAssists,
    cultivationStage,
    redPacketAmount,
    updatedAt: Date.now()
  });
  if (
    !previousRoster ||
    previousRoster.mode !== mode ||
    previousRoster.teamId !== teamId ||
    previousRoster.classId !== classId ||
    previousRoster.ready !== ready ||
    previousRoster.livesLeft !== livesLeft ||
    previousRoster.score !== score ||
    previousRoster.pvpKills !== pvpKills ||
    previousRoster.pvpDeaths !== pvpDeaths ||
    previousRoster.pvpAssists !== pvpAssists ||
    previousRoster.cultivationStage !== cultivationStage ||
    previousRoster.redPacketAmount !== redPacketAmount
  ) {
    ctx.emitMatchConfigChange();
  }

  if (snapshot.id === ctx.roomHostId && !ctx.isRoomHost()) {
    const hostMode = mode;
    if (hostMode !== ctx.battleMode) {
      ctx.setBattleMode(hostMode);
      ctx.setLocalReady(false, false);
      ctx.ensurePreferredTeamAvailableForDuo();
      ctx.syncLocalTeamByMode();
      ctx.emitMatchConfigChange();
      ctx.showBanner(`房主切换到${hostMode === 'duo' ? '2v2' : '乱斗'}模式，已同步。`, 1500);
    }
  }

  if (snapshot.levelIndex < 0) {
    ctx.removeRemotePlayer(snapshot.id, false);
    return;
  }

  let remote = ctx.remotePlayers.get(snapshot.id);
  if (!remote) {
    if (ctx.remotePlayers.size >= ctx.maxPlayers - 1) {
      return;
    }

    const mesh = ctx.createRemotePlayerModel(snapshot.id, classId, teamId);
    const healthBar = createHealthBarUtil('#7ee7ff', 0.9, 0.1, 1.9, ctx.healthBarLayer);
    mesh.position.set(snapshot.position[0], 0.86, snapshot.position[2]);
    mesh.rotation.y = snapshot.rotationY;
    ctx.scene.add(mesh);
    remote = {
      id: snapshot.id,
      name: snapshot.name,
      classId,
      mode,
      teamId,
      mesh,
      healthBar,
      stealthActive,
      hp: snapshot.hp,
      maxHp: snapshot.maxHp,
      shield: snapshot.shield,
      levelIndex: snapshot.levelIndex,
      alive: snapshot.alive,
      lastUpdateAt: Date.now(),
      targetPosition: new THREE.Vector3(snapshot.position[0], 0.86, snapshot.position[2]),
      targetVelocity: new THREE.Vector3(snapshot.velocity[0], snapshot.velocity[1], snapshot.velocity[2]),
      targetRotationY: snapshot.rotationY
    };
    ctx.remotePlayers.set(snapshot.id, remote);
    ctx.showBanner(`玩家 ${snapshot.name} 已加入房间`, 1300);
  }

  if (!remote) {
    return;
  }

  const classChanged = remote.classId !== classId || remote.teamId !== teamId;
  remote.name = snapshot.name;
  remote.classId = classId;
  remote.mode = mode;
  remote.teamId = teamId;
  remote.stealthActive = stealthActive;
  remote.hp = snapshot.hp;
  remote.maxHp = snapshot.maxHp;
  remote.shield = snapshot.shield;
  remote.levelIndex = snapshot.levelIndex;
  remote.alive = snapshot.alive && snapshot.hp > 0 && livesLeft > 0;
  remote.lastUpdateAt = Date.now();
  remote.targetPosition.set(snapshot.position[0], 0.86, snapshot.position[2]);
  remote.targetVelocity.set(snapshot.velocity[0], snapshot.velocity[1], snapshot.velocity[2]);
  remote.targetRotationY = snapshot.rotationY;

  if (classChanged) {
    const prevPosition = remote.mesh.position.clone();
    const prevRotationY = remote.mesh.rotation.y;
    ctx.scene.remove(remote.mesh);
    remote.mesh = ctx.createRemotePlayerModel(remote.id, classId, teamId);
    remote.mesh.position.copy(prevPosition);
    remote.mesh.rotation.y = prevRotationY;
    ctx.scene.add(remote.mesh);
  }

  if (remote.mesh.position.distanceToSquared(remote.targetPosition) > 280) {
    remote.mesh.position.copy(remote.targetPosition);
  }

  if (ctx.state === 'menu') {
    ctx.refreshIntroOverlayIfVisible();
  }

  // 房主权威同步应用
  if (snapshot.id === ctx.roomHostId && !ctx.isRoomHost()) {
    // 0. 同步全局状态
    if (snapshot.gameState && snapshot.gameState !== ctx.state) {
      if (
        snapshot.gameState === 'gameOver' ||
        snapshot.gameState === 'levelComplete' ||
        snapshot.gameState === 'campaignComplete'
      ) {
        ctx.finishMultiplayerMatch('房主已结束对局。');
      }
    }

    // 1. 同步暂停状态
    if (typeof snapshot.isPaused !== 'undefined') {
      if (ctx.isHostPaused !== snapshot.isPaused) {
        ctx.setIsHostPaused(snapshot.isPaused);
      }
    }

    // 2. 同步敌人（简单同步，根据索引匹配或数量补齐）
    if (snapshot.enemies) {
      const snapEnemies = snapshot.enemies;
      // 数量补齐
      while (ctx.enemies.length < snapEnemies.length) {
        const e = snapEnemies[ctx.enemies.length];
        ctx.spawnEnemy(e.isBoss, e.typeId, e.position, e.name);
      }
      // 数据更新
      for (let i = 0; i < snapEnemies.length; i++) {
        const e = ctx.enemies[i];
        if (!e) continue;
        const s = snapEnemies[i];
        e.hp = s.hp;
        e.maxHp = s.maxHp;
        e.mesh.position.set(s.position[0], s.position[1], s.position[2]);
        // 标记：如果 HP 为 0，确保它在下一帧被移除
      }
      // 移除多余的（房主端已消失的）
      if (ctx.enemies.length > snapEnemies.length) {
        for (let i = ctx.enemies.length - 1; i >= snapEnemies.length; i--) {
          ctx.removeEnemy(i, true); // 仅销毁模型，不参与积分结算
        }
      }
    }

    // 3. 同步拾取物状态 (Spawn missing ones for guests)
    if (snapshot.pickups) {
      while (ctx.pickups.length < snapshot.pickups.length) {
        ctx.spawnPickup(snapshot.pickups[ctx.pickups.length]);
      }
      for (let i = 0; i < snapshot.pickups.length; i++) {
        if (snapshot.pickups[i].collected && !ctx.pickups[i].collected) {
          ctx.pickups[i].collected = true;
          ctx.pickups[i].mesh.visible = false;
        }
      }
    }

    // 4. 同步红包状态 (Spawn missing ones for guests)
    if (snapshot.redPackets) {
      while (ctx.redPackets.length < snapshot.redPackets.length) {
        ctx.spawnRedPacket(snapshot.redPackets[ctx.redPackets.length].position);
      }
      for (let i = 0; i < snapshot.redPackets.length; i++) {
        if (snapshot.redPackets[i].collected && !ctx.redPackets[i].collected) {
          ctx.redPackets[i].collected = true;
          ctx.redPackets[i].mesh.visible = false;
        }
      }
    }

    // 5. 同步安全区
    if (snapshot.sanctuary) {
      ctx.sanctuary.position.set(snapshot.sanctuary.position[0], snapshot.sanctuary.position[1], snapshot.sanctuary.position[2]);
      ctx.sanctuary.radius = snapshot.sanctuary.radius;
      ctx.sanctuary.life = snapshot.sanctuary.life;
    }

    // 6. 全员名册同步 (Score & Stats Authority)
    if (snapshot.roster) {
      for (const m of snapshot.roster) {
        // 更新其他人的名册信息（分数、KDA等）
        if (m.id !== ctx.localPlayerId) {
          ctx.roomRoster.set(m.id, m);
        } else {
          // 本地数据：更新分数与击杀等权威数据以房主为准
          ctx.setScore(m.score);
          ctx.setPvpKills(m.pvpKills);
          ctx.setPvpDeaths(m.pvpDeaths);
          ctx.setPvpAssists(m.pvpAssists);
          ctx.setLivesLeft(m.livesLeft);
          ctx.setRedPacketAmount(m.redPacketAmount);
        }
      }
      ctx.emitMatchConfigChange();
    }
  }
}

export function updateRemotePlayers(ctx: IMultiplayerContext, dt: number): void {
  const now = Date.now();
  for (const [playerId, remote] of ctx.remotePlayers) {
    if (now - remote.lastUpdateAt > 9000) {
      ctx.removeRemotePlayer(playerId);
      continue;
    }

    const hiddenByStealth = remote.stealthActive && ctx.isHostileTeam(remote.teamId);
    const visible = remote.levelIndex === ctx.currentLevelIndex && remote.alive && !hiddenByStealth;
    remote.mesh.visible = visible;
    if (!visible) {
      continue;
    }

    remote.targetPosition.addScaledVector(remote.targetVelocity, dt * 0.2);
    remote.mesh.position.lerp(remote.targetPosition, clamp(dt * 8.2, 0, 1));
    const deltaY = Math.atan2(
      Math.sin(remote.targetRotationY - remote.mesh.rotation.y),
      Math.cos(remote.targetRotationY - remote.mesh.rotation.y)
    );
    remote.mesh.rotation.y += deltaY * clamp(dt * 7.2, 0, 1);
    ctx.resolveObstacleCollision(remote.mesh.position, 0.76);
    ctx.resolveDynamicCollision(remote.mesh.position, 0.76, ctx.player.mesh.position, 0.8, 1);
    ctx.resolveObstacleCollision(remote.mesh.position, 0.76);
    remote.mesh.position.y = 0.86;
    updateHealthBarUtil(remote.healthBar, remote.hp, remote.maxHp);
  }
}

export function removeRemotePlayer(ctx: IMultiplayerContext, playerId: string, removeRoster = true): void {
  const remote = ctx.remotePlayers.get(playerId);
  if (remote) {
    ctx.scene.remove(remote.mesh);
    destroyHealthBarUtil(remote.healthBar);
    ctx.remotePlayers.delete(playerId);
  }

  if (removeRoster && ctx.roomRoster.delete(playerId)) {
    ctx.emitMatchConfigChange();
  }
  ctx.matchParticipantIds.delete(playerId);
  ctx.refreshIntroOverlayIfVisible();
}

export function clearRemotePlayers(ctx: IMultiplayerContext): void {
  for (const remote of ctx.remotePlayers.values()) {
    ctx.scene.remove(remote.mesh);
    destroyHealthBarUtil(remote.healthBar);
  }
  ctx.remotePlayers.clear();
}

export function handleIncomingPlayerDamage(ctx: IMultiplayerContext, event: MultiplayerDamageEvent): void {
  if (ctx.pvpDebug) console.log('[PvP] handleIncoming', event.id, { target: event.targetId, me: ctx.localPlayerId, level: event.levelIndex, myLevel: ctx.currentLevelIndex });
  if (event.targetId !== ctx.localPlayerId || event.levelIndex !== ctx.currentLevelIndex) {
    if (ctx.pvpDebug) console.log('[PvP] handleIncoming SKIP: target/level mismatch');
    return;
  }

  const mode = ctx.battleMode;
  const attackerTeam = ctx.normalizeTeamId(event.attackerTeamId);
  if (mode === 'duo' && attackerTeam !== 'free' && ctx.localTeam !== 'free' && attackerTeam === ctx.localTeam) {
    if (ctx.pvpDebug) console.log('[PvP] handleIncoming SKIP: same team');
    return;
  }

  if (ctx.handledDamageEventIds.has(event.id)) {
    if (ctx.pvpDebug) console.log('[PvP] handleIncoming SKIP: duplicate event');
    return;
  }
  ctx.handledDamageEventIds.add(event.id);
  if (ctx.handledDamageEventIds.size > 360) {
    const arr = Array.from(ctx.handledDamageEventIds);
    ctx.handledDamageEventIds.clear();
    arr.slice(-180).forEach((id) => ctx.handledDamageEventIds.add(id));
  }

  if (ctx.pvpDebug) console.log('[PvP] handleIncoming APPLY damage', event.amount, 'from', event.attackerId);
  ctx.damagePlayer(Math.max(1, event.amount), event.attackerId);
  broadcastLocalRoomState(ctx, true);
}

export function handleIncomingEliminationEvent(ctx: IMultiplayerContext, event: MultiplayerEliminationEvent): void {
  if (!event?.id || ctx.handledEliminationEventIds.has(event.id)) {
    return;
  }

  if (!ctx.matchUsesRoomRules || ctx.state !== 'running') {
    return;
  }
  if (event.levelIndex !== ctx.currentLevelIndex) {
    return;
  }

  ctx.handledEliminationEventIds.add(event.id);
  if (ctx.handledEliminationEventIds.size > 220) {
    const oldest = ctx.handledEliminationEventIds.values().next().value as string | undefined;
    if (oldest) {
      ctx.handledEliminationEventIds.delete(oldest);
    }
  }

  const killerId = event.killerId ?? '';
  const assistantIds = Array.isArray(event.assistantIds) ? event.assistantIds : [];
  const victimId = event.victimId;

  if (killerId === ctx.localPlayerId) {
    ctx.onLocalPvpKill();
    ctx.showBanner('完成击杀 +1', 900);
  }
  if (assistantIds.includes(ctx.localPlayerId)) {
    ctx.onLocalPvpAssist();
    ctx.showBanner('拿到助攻 +1', 900);
  }

  ctx.onRosterPvpUpdate(killerId, assistantIds, victimId);

  ctx.emitMatchConfigChange();
  broadcastLocalRoomState(ctx, true);
}

export function sendEliminationEvent(
  ctx: IMultiplayerContext,
  victimId: string,
  killerId: string | undefined,
  assistantIds: string[]
): void {
  if (!ctx.roomSync || ctx.currentLevelIndex < 0) {
    return;
  }
  const payload: MultiplayerEliminationEvent = {
    id: createSessionId('elim'),
    victimId,
    killerId,
    assistantIds,
    levelIndex: ctx.currentLevelIndex,
    sentAt: Date.now()
  };
  ctx.handledEliminationEventIds.add(payload.id);
  if (ctx.handledEliminationEventIds.size > 220) {
    const oldest = ctx.handledEliminationEventIds.values().next().value as string | undefined;
    if (oldest) {
      ctx.handledEliminationEventIds.delete(oldest);
    }
  }
  ctx.roomSync.sendElimination(payload);
}

export function sendPlayerDamageToRemote(ctx: IMultiplayerContext, targetPlayerId: string, damage: number): void {
  if (!ctx.roomSync || !targetPlayerId || targetPlayerId === ctx.localPlayerId || ctx.currentLevelIndex < 0) {
    if (ctx.pvpDebug) console.log('[PvP] sendDamage SKIP:', { targetPlayerId, localId: ctx.localPlayerId, level: ctx.currentLevelIndex });
    return;
  }

  if (ctx.pvpDebug) console.log('[PvP] sendDamage ->', targetPlayerId, 'amount:', damage, 'from:', ctx.localPlayerId);
  const payload: MultiplayerDamageEvent = {
    id: createSessionId('dmg'),
    attackerId: ctx.localPlayerId,
    targetId: targetPlayerId,
    amount: Math.max(1, damage),
    levelIndex: ctx.currentLevelIndex,
    attackerClassId: ctx.selectedClassId,
    attackerTeamId: ctx.localTeam,
    mode: ctx.battleMode,
    sentAt: Date.now()
  };
  ctx.roomSync.sendDamage(payload);
}
