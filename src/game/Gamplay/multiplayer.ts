declare const Peer: any;
import type { RoomRosterMember } from './types';

export interface MultiplayerStateSnapshot {
  id: string;
  name: string;
  levelIndex: number;
  classId?: string;
  mode?: 'brawl' | 'duo';
  teamId?: 'free' | 'red' | 'blue';
  ready?: boolean;
  livesLeft?: number;
  score?: number;
  pvpKills?: number;
  pvpDeaths?: number;
  pvpAssists?: number;
  cultivationStage?: number;
  redPacketAmount?: number;
  stealthActive?: boolean;
  position: [number, number, number];
  velocity: [number, number, number];
  rotationY: number;
  hp: number;
  maxHp: number;
  shield: number;
  alive: boolean;
  updatedAt: number;
  gameState?: 'menu' | 'running' | 'levelComplete' | 'gameOver' | 'campaignComplete';

  // 房主权威同步数据
  isPaused?: boolean;
  enemies?: Array<{
    typeId: string;
    position: [number, number, number];
    hp: number;
    maxHp: number;
    isBoss: boolean;
    name: string;
  }>;
  pickups?: Array<{
    kind: string;
    position: [number, number, number];
    collected: boolean;
    label: string;
    value: number;
    tacticalSkill?: string;
  }>;
  redPackets?: Array<{
    position: [number, number, number];
    collected: boolean;
  }>;
  sanctuary?: {
    position: [number, number, number];
    radius: number;
    life: number;
  };

  // 房主权威：全员名册同步
  roster?: RoomRosterMember[];
}

export interface MultiplayerDamageEvent {
  id: string;
  attackerId: string;
  targetId: string;
  amount: number;
  levelIndex: number;
  attackerClassId?: string;
  attackerTeamId?: 'free' | 'red' | 'blue';
  mode?: 'brawl' | 'duo';
  sentAt: number;
}

export interface MultiplayerLevelSyncEvent {
  fromPlayerId: string;
  levelIndex: number;
  worldSeed?: number;
  levelStartTime?: number;
}

export interface MultiplayerEliminationEvent {
  id: string;
  victimId: string;
  killerId?: string;
  assistantIds?: string[];
  levelIndex: number;
  sentAt: number;
}

export interface RoomSyncHandlers {
  onState: (snapshot: MultiplayerStateSnapshot) => void;
  onDamage: (event: MultiplayerDamageEvent) => void;
  onLevelSync: (event: MultiplayerLevelSyncEvent) => void;
  onElimination: (event: MultiplayerEliminationEvent) => void;
  onLeave: (playerId: string) => void;
  onReset: (fromPlayerId: string) => void;
}

interface MessageBase {
  roomId: string;
  playerId: string;
  sentAt: number;
}

type RoomMessageData =
  | { type: 'hello'; snapshot: MultiplayerStateSnapshot }
  | { type: 'state'; snapshot: MultiplayerStateSnapshot }
  | { type: 'damage'; payload: MultiplayerDamageEvent }
  | { type: 'level-sync'; levelIndex: number; worldSeed?: number; levelStartTime?: number }
  | { type: 'elimination'; payload: MultiplayerEliminationEvent }
  | { type: 'reset' }
  | { type: 'leave' };

type RoomMessage = MessageBase & RoomMessageData;

export class RoomSyncClient {
  private readonly roomId: string;
  private readonly localPlayerId: string;
  private readonly handlers: RoomSyncHandlers;
  private peer: any = null;
  private connections: Map<string, any> = new Map();
  public isHost: boolean = false;
  private lastLocalSnapshot: MultiplayerStateSnapshot | null = null;
  private disposed: boolean = false;
  private discoverRetryCount: number = 0;
  private readonly maxDiscoverRetries: number = 8;
  private discoverRetryTimer: ReturnType<typeof setTimeout> | null = null;

  public constructor(roomId: string, localPlayerId: string, handlers: RoomSyncHandlers) {
    this.roomId = roomId;
    this.localPlayerId = localPlayerId;
    this.handlers = handlers;
    this.initPeer();
  }

  private initPeer(): void {
    if (this.disposed) return;

    // 房间 ID 规范化：Peer ID 必须以字母命名开头，不能以下划线或减号开头
    const peerId = `GH-${this.roomId}-${this.localPlayerId}`;

    this.peer = new Peer(peerId, {
      debug: 1,
      config: {
        'iceServers': [
          { 'urls': 'stun:stun.l.google.com:19302' },
          { 'urls': 'stun:stun1.l.google.com:19302' },
          { 'urls': 'stun:stun2.l.google.com:19302' }
        ]
      }
    });

    this.peer.on('open', (id: string) => {
      if (this.disposed) return;
      console.log('PeerJS 开启成功，ID:', id);
      if (this.localPlayerId === 'HOST') {
        this.isHost = true;
      } else {
        this.discoverRetryCount = 0;
        this.discoverPeers();
      }
    });

    this.peer.on('connection', (conn: any) => {
      if (this.disposed) return;
      console.log('收到新的连接请求:', conn.peer);
      this.setupConnection(conn);
    });

    this.peer.on('error', (err: any) => {
      if (this.disposed) return;
      console.error('PeerJS 错误:', err.type, err);
      if (err.type === 'unavailable-id' && this.localPlayerId === 'HOST') {
        console.warn('房主 ID 被占用或尚未释放，5秒后尝试自动重新注册...');
        setTimeout(() => {
          if (this.disposed) return;
          if (this.peer && !this.peer.destroyed) {
            this.peer.destroy();
            setTimeout(() => this.initPeer(), 1000);
          }
        }, 5000);
      }
      // Guest 遇到 peer-unavailable 说明房主还未注册，由 discoverPeers 的重试逻辑处理
    });
  }

  private discoverPeers(): void {
    if (this.disposed || !this.peer || this.peer.destroyed || this.localPlayerId === 'HOST') return;

    const hostPeerId = `GH-${this.roomId}-HOST`;
    console.log('正在寻找战场（房主）:', hostPeerId, `(尝试 ${this.discoverRetryCount + 1}/${this.maxDiscoverRetries})`);

    // 如果已经连接了房主且连接正常，不再发起新连接
    const existing = this.connections.get(hostPeerId);
    if (existing && existing.open) return;

    // 清理之前可能残留的失败连接
    if (existing && !existing.open) {
      try { existing.close(); } catch (_) { /* ignore */ }
      this.connections.delete(hostPeerId);
    }

    const conn = this.peer.connect(hostPeerId, { reliable: true });
    this.setupConnection(conn);

    // 针对 Guest 的重试逻辑：如果连接失败，间隔递增后重试（最多重试 maxDiscoverRetries 次）
    const retryDelay = Math.min(3000 + this.discoverRetryCount * 1500, 8000);
    this.discoverRetryTimer = setTimeout(() => {
      if (this.disposed) return;
      if (!conn.open) {
        this.discoverRetryCount += 1;
        if (this.discoverRetryCount < this.maxDiscoverRetries) {
          console.warn(`连接房主未成功 (${this.discoverRetryCount}/${this.maxDiscoverRetries})，${retryDelay / 1000}s 后重试...`);
          try { conn.close(); } catch (_) { /* ignore */ }
          this.discoverPeers();
        } else {
          console.error('已达到最大重试次数，无法连接到房主。请确认房主在线后刷新页面。');
        }
      }
    }, retryDelay);

    conn.on('open', () => {
      if (this.discoverRetryTimer) {
        clearTimeout(this.discoverRetryTimer);
        this.discoverRetryTimer = null;
      }
      this.discoverRetryCount = 0;
      console.log('成功捕获房主信号并握手！');
    });
  }

  private setupConnection(conn: any): void {
    conn.on('open', () => {
      this.connections.set(conn.peer, conn);
      console.log('已建立通路至:', conn.peer);

      const remotePeerId = conn.peer;
      const parts = remotePeerId.split('-');
      const remotePlayerId = parts[parts.length - 1];

      // 连接开启后，立即发送心跳/状态（如果已有）
      if (this.lastLocalSnapshot) {
        console.log('数据通道已开启，排队发送初始快照...', conn.peer);
        // 稍微延迟 50ms 确保对方的数据通道事件处理器已挂载
        setTimeout(() => {
          if (conn.open) {
            conn.send({
              type: 'hello',
              roomId: this.roomId,
              playerId: this.localPlayerId,
              sentAt: Date.now(),
              snapshot: this.lastLocalSnapshot!
            });
          }
        }, 80);
      }
    });

    conn.on('data', (data: any) => {
      this.handleMessage(data as RoomMessage);
    });

    conn.on('close', () => {
      console.log('连接关闭:', conn.peer);
      const parts = conn.peer.split('-');
      const remotePlayerId = parts[parts.length - 1];
      this.handlers.onLeave(remotePlayerId);
      this.connections.delete(conn.peer);
    });

    conn.on('error', (err: any) => {
      console.error('连接发生异常:', conn.peer, err);
      if (this.localPlayerId !== 'HOST' && conn.peer.endsWith('-HOST')) {
        // 连房主出错了，稍后由 discoverPeers 重试
      }
    });
  }

  public isEnabled(): boolean {
    return !!this.peer;
  }

  public announce(snapshot: MultiplayerStateSnapshot): void {
    this.lastLocalSnapshot = snapshot;
    this.broadcast({
      type: 'hello',
      roomId: this.roomId,
      playerId: this.localPlayerId,
      sentAt: Date.now(),
      snapshot
    });
  }

  public sendState(snapshot: MultiplayerStateSnapshot): void {
    this.lastLocalSnapshot = snapshot;
    this.broadcast({
      type: 'state',
      roomId: this.roomId,
      playerId: this.localPlayerId,
      sentAt: Date.now(),
      snapshot
    });
  }

  public sendDamage(payload: MultiplayerDamageEvent): void {
    this.broadcast({
      type: 'damage',
      roomId: this.roomId,
      playerId: this.localPlayerId,
      sentAt: Date.now(),
      payload
    });
  }

  public sendLevelSync(levelIndex: number, worldSeed?: number, levelStartTime?: number): void {
    this.broadcast({
      type: 'level-sync',
      roomId: this.roomId,
      playerId: this.localPlayerId,
      sentAt: Date.now(),
      levelIndex,
      worldSeed,
      levelStartTime
    });
  }

  public sendElimination(payload: MultiplayerEliminationEvent): void {
    this.broadcast({
      type: 'elimination',
      roomId: this.roomId,
      playerId: this.localPlayerId,
      sentAt: Date.now(),
      payload
    });
  }

  public sendReset(): void {
    this.broadcast({
      type: 'reset',
      roomId: this.roomId,
      playerId: this.localPlayerId,
      sentAt: Date.now()
    });
  }

  public dispose(sendLeave = true): void {
    this.disposed = true;

    if (this.discoverRetryTimer) {
      clearTimeout(this.discoverRetryTimer);
      this.discoverRetryTimer = null;
    }

    if (sendLeave) {
      this.broadcast({
        type: 'leave',
        roomId: this.roomId,
        playerId: this.localPlayerId,
        sentAt: Date.now()
      });
    }

    this.connections.forEach(conn => {
      try { conn.close(); } catch (_) { /* ignore */ }
    });
    this.connections.clear();
    try { this.peer?.destroy(); } catch (_) { /* ignore */ }
  }

  private broadcast(message: RoomMessage, excludePeerId?: string): void {
    this.connections.forEach(conn => {
      if (conn.open && conn.peer !== excludePeerId) {
        conn.send(message);
      }
    });
  }

  private handleMessage(message: RoomMessage): void {
    if (message.roomId !== this.roomId || message.playerId === this.localPlayerId) {
      return;
    }

    const senderPeerId = `GH-${this.roomId}-${message.playerId}`;

    switch (message.type) {
      case 'hello':
      case 'state':
        if (message.snapshot) {
          this.handlers.onState(message.snapshot);
          // 房主负责中转消息给其他所有人（星型拓扑）
          if (this.isHost) {
            this.broadcast(message, senderPeerId);
          }
        }
        break;
      case 'damage':
        if (message.payload) {
          const payload = message.payload as MultiplayerDamageEvent;
          const isTargetSelf = payload.targetId === this.localPlayerId;
          if (typeof (globalThis as { PVP_DEBUG?: boolean }).PVP_DEBUG !== 'undefined' && (globalThis as { PVP_DEBUG?: boolean }).PVP_DEBUG) {
            console.log('[PvP-multi] damage recv', { from: message.playerId, target: payload.targetId, me: this.localPlayerId, isHost: this.isHost, isTargetSelf, connCount: this.connections.size });
          }
          this.handlers.onDamage(payload);
          if (this.isHost && !isTargetSelf) {
            if ((globalThis as { PVP_DEBUG?: boolean }).PVP_DEBUG) console.log('[PvP-multi] host forwarding to', this.connections.size, 'peers');
            this.broadcast(message, senderPeerId);
          }
        }
        break;
      case 'level-sync':
        this.handlers.onLevelSync({
          fromPlayerId: message.playerId,
          levelIndex: message.levelIndex,
          worldSeed: message.worldSeed,
          levelStartTime: (message as { levelStartTime?: number }).levelStartTime
        });
        if (this.isHost) this.broadcast(message, senderPeerId);
        break;
      case 'elimination':
        if (message.payload) {
          this.handlers.onElimination(message.payload);
          if (this.isHost) this.broadcast(message, senderPeerId);
        }
        break;
      case 'reset':
        this.handlers.onReset(message.playerId);
        if (this.isHost) this.broadcast(message, senderPeerId);
        break;
      case 'leave':
        this.handlers.onLeave(message.playerId);
        if (this.isHost) this.broadcast(message, senderPeerId);
        break;
    }
  }
}
