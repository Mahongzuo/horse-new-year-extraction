/**
 * 大厅配置模块 - 队伍统计、大厅视图、准备校验、状态文本
 */
import { getTeamLabel } from '../team-utils';
import { PLAYER_CLASS_CONFIGS } from '../game-constants';
import { TEAM_CAPACITY } from '../game-constants';
import type { LobbyViewModel, LobbySlotViewModel, RoomRosterMember, TeamId, TeamOption } from '../types';

export interface ILobbyConfigContext {
  roomSync: unknown;
  roomId: string;
  roomHostId: string;
  localPlayerId: string;
  battleMode: string;
  localTeam: TeamId;
  preferredTeam: string;
  maxPlayers: number;
  roomRoster: Map<string, RoomRosterMember>;
  getLocalRosterMember: () => RoomRosterMember;
  isRoomHost: () => boolean;
}

export function getTeamCounts(ctx: ILobbyConfigContext): { red: number; blue: number } {
  if (ctx.battleMode !== 'duo') {
    return { red: 0, blue: 0 };
  }

  const now = Date.now();
  let red = 0;
  let blue = 0;
  if (ctx.localTeam === 'red') {
    red += 1;
  } else if (ctx.localTeam === 'blue') {
    blue += 1;
  }

  for (const member of ctx.roomRoster.values()) {
    if (now - member.updatedAt > 45000) {
      continue;
    }
    if (member.mode !== 'duo') {
      continue;
    }
    if (member.teamId === 'red') {
      red += 1;
    } else if (member.teamId === 'blue') {
      blue += 1;
    }
  }
  return { red, blue };
}

export function canJoinTeam(ctx: ILobbyConfigContext, teamId: 'red' | 'blue'): boolean {
  if (ctx.battleMode !== 'duo') {
    return true;
  }
  if (ctx.localTeam === teamId) {
    return true;
  }

  const counts = getTeamCounts(ctx);
  return (teamId === 'red' ? counts.red : counts.blue) < TEAM_CAPACITY;
}

export function getTeamOptions(ctx: ILobbyConfigContext): TeamOption[] {
  const counts = getTeamCounts(ctx);
  return [
    {
      id: 'red',
      name: `赤焰队 ${counts.red}/${TEAM_CAPACITY}`,
      count: counts.red,
      available: canJoinTeam(ctx, 'red')
    },
    {
      id: 'blue',
      name: `青岚队 ${counts.blue}/${TEAM_CAPACITY}`,
      count: counts.blue,
      available: canJoinTeam(ctx, 'blue')
    }
  ];
}

export function getLobbyViewModel(ctx: ILobbyConfigContext): LobbyViewModel {
  const inRoom = Boolean(ctx.roomSync);
  const members = getLiveLobbyMembers(ctx);
  const readyCount = members.filter((member) => member.ready).length;
  const slots: LobbySlotViewModel[] = [];

  const toSlot = (slotId: string, teamId: TeamId, member?: RoomRosterMember): LobbySlotViewModel => {
    if (!member) {
      return {
        slotId,
        playerId: null,
        name: '等待加入',
        className: '-',
        ready: false,
        teamId,
        isHost: false,
        isSelf: false
      };
    }

    return {
      slotId,
      playerId: member.id,
      name: member.name,
      className: PLAYER_CLASS_CONFIGS[member.classId].name,
      ready: member.ready,
      teamId: member.teamId,
      isHost: member.id === ctx.roomHostId,
      isSelf: member.id === ctx.localPlayerId
    };
  };

  if (ctx.battleMode === 'duo') {
    const blueMembers = members.filter((member) => member.teamId === 'blue').slice(0, TEAM_CAPACITY);
    const redMembers = members.filter((member) => member.teamId === 'red').slice(0, TEAM_CAPACITY);
    for (let i = 0; i < TEAM_CAPACITY; i += 1) {
      slots.push(toSlot(`blue-${i + 1}`, 'blue', blueMembers[i]));
    }
    for (let i = 0; i < TEAM_CAPACITY; i += 1) {
      slots.push(toSlot(`red-${i + 1}`, 'red', redMembers[i]));
    }
  } else {
    const sorted = [...members]
      .sort((a, b) => {
        if (a.id === ctx.roomHostId) {
          return -1;
        }
        if (b.id === ctx.roomHostId) {
          return 1;
        }
        return a.name.localeCompare(b.name, 'zh-Hans-CN');
      })
      .slice(0, ctx.maxPlayers);
    for (let i = 0; i < ctx.maxPlayers; i += 1) {
      slots.push(toSlot(`brawl-${i + 1}`, 'free', sorted[i]));
    }
  }

  return {
    inRoom,
    roomId: ctx.roomId,
    isHost: ctx.isRoomHost(),
    mode: ctx.battleMode as 'brawl' | 'duo',
    playerCount: members.length,
    readyCount: readyCount,
    slots
  };
}

export function getLiveLobbyMembers(ctx: ILobbyConfigContext, maxAgeMs = 45000): RoomRosterMember[] {
  const now = Date.now();
  const members: RoomRosterMember[] = [ctx.getLocalRosterMember()];
  for (const member of ctx.roomRoster.values()) {
    if (now - member.updatedAt > maxAgeMs) {
      continue;
    }
    members.push({ ...member });
  }
  members.sort((a, b) => {
    if (a.id === ctx.roomHostId) {
      return -1;
    }
    if (b.id === ctx.roomHostId) {
      return 1;
    }
    return a.name.localeCompare(b.name, 'zh-Hans-CN');
  });
  return members;
}

export function validateRoomStartReadiness(
  ctx: ILobbyConfigContext,
  members = getLiveLobbyMembers(ctx)
): { ok: boolean; reason: string } {
  if (!ctx.roomSync) {
    return { ok: true, reason: '' };
  }
  if (members.length < 2) {
    return { ok: false, reason: '房间内至少需要 2 名玩家才能开始。' };
  }
  if (members.some((member) => member.mode !== ctx.battleMode)) {
    return { ok: false, reason: '仍有玩家模式未同步，请稍后重试。' };
  }
  const pending = members.filter((member) => !member.ready && member.id !== ctx.roomHostId);
  if (pending.length > 0) {
    return {
      ok: false,
      reason: `仍有玩家未准备：${pending.map((member) => member.name).join('、')}`
    };
  }
  if (ctx.battleMode === 'duo') {
    const red = members.filter((member) => member.teamId === 'red').length;
    const blue = members.filter((member) => member.teamId === 'blue').length;
    if (red === 0 || blue === 0) {
      return { ok: false, reason: '2v2 需要红蓝双方都至少有 1 名玩家。' };
    }
  }
  return { ok: true, reason: '' };
}

export function buildLobbyStatusText(ctx: ILobbyConfigContext): string {
  if (!ctx.roomSync) {
    return '当前为单人模式：可直接开始战役。';
  }
  const members = getLiveLobbyMembers(ctx);
  const hostReady = members.some((m) => m.id === ctx.roomHostId);
  const nonHostReady = members.filter((m) => m.id !== ctx.roomHostId && m.ready).length;
  const readyCount = (hostReady ? 1 : 0) + nonHostReady;
  const lines = members.map((member, index) => {
    const hostTag = member.id === ctx.roomHostId ? '[HOST]' : '      ';
    const selfTag = member.id === ctx.localPlayerId ? '（你）' : '';
    const teamPart = member.mode === 'duo' ? ` · ${getTeamLabel(member.teamId)}` : '';
    const className = PLAYER_CLASS_CONFIGS[member.classId].name;
    const readyStr = member.id === ctx.roomHostId ? '房主（无需准备）' : (member.ready ? '已准备' : '未准备');
    return `${index + 1}. ${hostTag}${member.name}${selfTag} · ${className}${teamPart} · ${readyStr}`;
  });
  const readiness = validateRoomStartReadiness(ctx, members);
  const summary = readiness.ok ? '全部满足，可由房主开始。' : readiness.reason;
  return `房间 ${ctx.roomId || '-'} · 玩家 ${members.length}/${ctx.maxPlayers} · 准备 ${readyCount}/${members.length}\n${lines.join('\n')}\n开局条件：${summary}`;
}

export function ensurePreferredTeamAvailableForDuo(ctx: ILobbyConfigContext & { setPreferredTeam: (v: 'red' | 'blue') => void }): void {
  if (ctx.battleMode !== 'duo') {
    return;
  }

  const desired = ctx.preferredTeam === 'blue' ? 'blue' : 'red';
  if (ctx.localTeam === desired) {
    return;
  }
  const counts = getTeamCounts(ctx);
  const desiredCount = desired === 'red' ? counts.red : counts.blue;
  if (desiredCount < TEAM_CAPACITY) {
    return;
  }

  const fallback = desired === 'blue' ? 'red' : 'blue';
  const fallbackCount = fallback === 'red' ? counts.red : counts.blue;
  if (fallbackCount < TEAM_CAPACITY) {
    ctx.setPreferredTeam(fallback);
  }
}
