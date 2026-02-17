/**
 * 关卡流程模块 - 关卡完成/失败、战役结算、多人结算、复活逻辑
 */
import { PLAYER_MAX_LIVES } from '../game-constants';
import { getTeamLabel } from '../team-utils';
import { showOverlay } from '../overlay';
import type { IOverlayContext } from '../overlay';
import type { RoomRosterMember } from '../types';

export interface ILevelFlowContext extends IOverlayContext {
  state: string;
  currentLevel: { id: number; name: string; mapSize: number } | null;
  currentLevelIndex: number;
  runtimeConfig: { levels: Array<{ name: string }> };
  timer: number;
  kills: number;
  score: number;
  campaignKills: number;
  campaignLoot: number;
  campaignMaxGreed: number;
  weaponTier: number;
  powerStacks: number;
  greed: number;
  alert: number;
  frenzy: boolean;
  redPacketAmount: number;
  matchUsesRoomRules: boolean;
  battleMode: string;
  livesLeft: number;
  respawnTimer: number;
  lastDamageFromPlayerId: string | null;
  recentPvpDamageByAttacker: Map<string, number>;
  player: { mesh: { visible: boolean }; velocity: { set: (x: number, y: number, z: number) => void }; hp: number; maxHp: number; shield: number; qi: number; invulnerability: number };
  setPaused: (paused: boolean) => void;
  toggleBackpack: (open: boolean) => void;
  setState: (state: string) => void;
  setMatchUsesRoomRules: (v: boolean) => void;
  setLocalReady: (ready: boolean, showBanner?: boolean) => void;
  addScore: (amount: number) => void;
  addCampaignKills: (amount: number) => void;
  setCampaignMaxGreed: (v: number) => void;
  setRespawnTimer: (v: number) => void;
  setLivesLeft: (v: number) => void;
  setPvpDeaths: (fn: (n: number) => number) => void;
  setLastDamageFromPlayerId: (id: string | null) => void;
  clearRecentPvpDamageByAttacker: () => void;
  setPlayerHp: (v: number) => void;
  setPlayerShield: (v: number) => void;
  setPlayerQi: (v: number) => void;
  setPlayerVisible: (v: boolean) => void;
  setPlayerPosition: (x: number, y: number, z: number) => void;
  setPlayerInvulnerability: (v: number) => void;
  getClassConfig: () => { startShield: number; name: string; role: string };
  getCurrentMatchParticipants: () => RoomRosterMember[];
  getCultivationRankByStage: (stage: number) => string;
  sendEliminationEvent: (victimId: string, killerId: string | undefined, assistantIds: string[]) => void;
  broadcastLocalRoomState: (force?: boolean) => void;
  startLevel: (index: number) => void;
  startCampaign: () => void;
  finishCampaign: () => void;
  exitToMenu: () => void;
  clearCampaignCheckpoint: () => void;
  randomPosition: (mapSize: number, margin: number) => { x: number; y: number; z: number };
  localPlayerId: string;
}

export function finishLevel(ctx: ILevelFlowContext): void {
  const level = ctx.currentLevel;
  if (!level || ctx.state !== 'running') {
    return;
  }

  const timeBonus = Math.floor(ctx.timer * 4);
  const killBonus = ctx.kills * 38;
  const extractionBonus = ctx.frenzy ? 360 : 280;
  const riskBonus = Math.floor(ctx.greed * 4 + ctx.alert * 2);
  const pickupBonus = ctx.weaponTier * 60 + ctx.powerStacks * 40;
  const totalBonus = timeBonus + killBonus + extractionBonus + riskBonus + pickupBonus;

  const next = ctx.currentLevelIndex + 1;
  const hasNext = next < ctx.runtimeConfig.levels.length;
  const newScore = ctx.score + totalBonus;

  ctx.addScore(totalBonus);
  ctx.addCampaignKills(ctx.kills);
  ctx.setCampaignMaxGreed(Math.max(ctx.campaignMaxGreed, ctx.greed));

  ctx.setPaused(false);
  ctx.toggleBackpack(false);
  ctx.setState('levelComplete');

  const statsHtml = `
    <div class="overlay-stat-grid">
      <div class="overlay-stat-big">
        <span>本关得分</span>
        <strong>${totalBonus}</strong>
      </div>
      <div class="overlay-stat-big">
        <span>当前总分</span>
        <strong>${Math.round(newScore)}</strong>
      </div>
      <div class="overlay-stat-big">
        <span>击败数</span>
        <strong>${ctx.kills}</strong>
      </div>
      <div class="overlay-stat-big">
        <span>红包累计</span>
        <strong>${ctx.redPacketAmount}</strong>
      </div>
    </div>
    <p style="font-size: 0.8rem; opacity: 0.8;">
      生存奖励 +${timeBonus} · 撤离奖励 +${extractionBonus} · 风险加成 +${riskBonus}
    </p>
  `;

  showOverlay(
    ctx,
    '关卡突破',
    `第 ${level.id} 关完成：${level.name}`,
    statsHtml,
    hasNext ? '进入下一关' : '查看总评',
    () => {
      if (hasNext) {
        ctx.startLevel(next);
      } else {
        ctx.finishCampaign();
      }
    }
  );
}

export function failLevel(ctx: ILevelFlowContext, reason: string): void {
  if (ctx.state !== 'running') {
    return;
  }

  if (ctx.matchUsesRoomRules) {
    finishMultiplayerMatch(ctx, reason);
    return;
  }

  ctx.setPaused(false);
  ctx.toggleBackpack(false);
  ctx.setState('gameOver');
  ctx.broadcastLocalRoomState(true);

  const statsHtml = `
    <p>${reason}</p>
    <div class="overlay-stat-grid">
      <div class="overlay-stat-big">
        <span>最终总分</span>
        <strong>${Math.round(ctx.score)}</strong>
      </div>
      <div class="overlay-stat-big">
        <span>击败敌人</span>
        <strong>${ctx.kills}</strong>
      </div>
      <div class="overlay-stat-big">
        <span>红包累计</span>
        <strong>${ctx.redPacketAmount}</strong>
      </div>
    </div>
  `;

  showOverlay(
    ctx,
    '行动失败',
    `第 ${ctx.currentLevel?.id ?? '-'} 关失守`,
    statsHtml,
    '重试本关',
    () => ctx.startLevel(ctx.currentLevelIndex)
  );
}

export function finishCampaign(ctx: ILevelFlowContext): void {
  const rank =
    ctx.score >= 11000
      ? '赤焰天马'
      : ctx.score >= 8500
        ? '金鬃统领'
        : ctx.score >= 6200
          ? '灯市猎手'
          : '庙会新兵';

  ctx.setPaused(false);
  ctx.setState('campaignComplete');
  ctx.clearCampaignCheckpoint();

  const statsHtml = `
    <div class="overlay-stat-grid" style="grid-template-columns: 1fr 1fr 1fr;">
      <div class="overlay-stat-big">
        <span>最终计分</span>
        <strong>${Math.round(ctx.score)}</strong>
      </div>
      <div class="overlay-stat-big">
        <span>总击败</span>
        <strong>${ctx.campaignKills}</strong>
      </div>
      <div class="overlay-stat-big">
        <span>红包累计</span>
        <strong>${ctx.redPacketAmount}</strong>
      </div>
      <div class="overlay-stat-big">
        <span>总战利品</span>
        <strong>${ctx.campaignLoot}</strong>
      </div>
      <div class="overlay-stat-big">
        <span>最高贪婪</span>
        <strong>${Math.round(ctx.campaignMaxGreed)}</strong>
      </div>
      <div class="overlay-stat-big">
        <span>武器等级</span>
        <strong>${ctx.weaponTier}</strong>
      </div>
    </div>
  `;

  showOverlay(
    ctx,
    '新春战报',
    `通关 ${ctx.runtimeConfig.levels.length} 关 · 评级 ${rank}`,
    statsHtml,
    '再来一局',
    () => ctx.startCampaign()
  );
}

export function buildMultiplayerScoreboardText(ctx: ILevelFlowContext): string {
  const participants = ctx.getCurrentMatchParticipants();
  const ranked = [...participants].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.pvpKills !== a.pvpKills) return b.pvpKills - a.pvpKills;
    return a.pvpDeaths - b.pvpDeaths;
  });

  const localPlayerId = ctx.localPlayerId;
  const lines = ranked.map((member, index) => {
    const self = member.id === localPlayerId ? '（你）' : '';
    const team = member.mode === 'duo' ? ` · ${getTeamLabel(member.teamId)}` : '';
    const rank = ctx.getCultivationRankByStage(member.cultivationStage);
    return `${index + 1}. ${member.name}${self}${team}\n   分数 ${member.score} · K/D/A ${member.pvpKills}/${member.pvpDeaths}/${member.pvpAssists} · 境界 ${rank} · 命数 ${member.livesLeft}/${PLAYER_MAX_LIVES} · 红包 ${member.redPacketAmount}`;
  });

  if (ctx.battleMode === 'duo') {
    const redTotal = participants.filter((m) => m.teamId === 'red').reduce((sum, m) => sum + m.score, 0);
    const blueTotal = participants.filter((m) => m.teamId === 'blue').reduce((sum, m) => sum + m.score, 0);
    const winner = redTotal === blueTotal ? '双方打平' : redTotal > blueTotal ? '赤焰队获胜' : '青岚队获胜';
    return `队伍总分：赤焰队 ${redTotal} / 青岚队 ${blueTotal}\n结果：${winner}\n\n个人数据：\n${lines.join('\n')}`;
  }

  return `乱斗排名（按分数）\n${lines.join('\n')}`;
}

export function finishMultiplayerMatch(ctx: ILevelFlowContext, reason: string): void {
  if (ctx.state !== 'running') {
    return;
  }
  ctx.setPaused(false);
  ctx.toggleBackpack(false);
  ctx.setState('campaignComplete');
  ctx.player.velocity.set(0, 0, 0);
  ctx.setPlayerVisible(ctx.livesLeft > 0);
  const scoreboard = buildMultiplayerScoreboardText(ctx);
  ctx.setMatchUsesRoomRules(false);
  ctx.setLocalReady(false, false);
  showOverlay(
    ctx,
    '多人对局结算',
    ctx.battleMode === 'duo' ? '2v2 团队对抗结束' : '乱斗对抗结束',
    `${reason}\n\n${scoreboard}`,
    '返回大厅',
    () => ctx.exitToMenu()
  );
  ctx.broadcastLocalRoomState(true);
}

export function stepRespawn(ctx: ILevelFlowContext, dt: number): void {
  if (ctx.respawnTimer <= 0 || ctx.livesLeft <= 0 || !ctx.currentLevel || ctx.state !== 'running') {
    return;
  }

  const newTimer = Math.max(0, ctx.respawnTimer - dt);
  ctx.setRespawnTimer(newTimer);
  if (newTimer > 0) {
    return;
  }

  const spawnPoint = ctx.randomPosition(
    ctx.currentLevel.mapSize,
    Math.min(8.2, ctx.currentLevel.mapSize * 0.14)
  );
  ctx.setPlayerVisible(true);
  ctx.setPlayerPosition(spawnPoint.x, 0.86, spawnPoint.z);
  ctx.player.velocity.set(0, 0, 0);
  ctx.setPlayerHp(ctx.player.maxHp);
  ctx.setPlayerShield(Math.round(ctx.getClassConfig().startShield * 0.6));
  ctx.setPlayerQi(Math.max(ctx.player.qi, 60));
  ctx.setPlayerInvulnerability(1);
  ctx.showBanner(`已复活，剩余命数 ${ctx.livesLeft}/${PLAYER_MAX_LIVES}`, 1300);
  ctx.broadcastLocalRoomState(true);
}

export function handleLocalPlayerLifeLoss(ctx: ILevelFlowContext): void {
  if (!ctx.matchUsesRoomRules || ctx.livesLeft <= 0) {
    return;
  }

  ctx.setPvpDeaths((n) => n + 1);
  ctx.setLivesLeft(Math.max(0, ctx.livesLeft - 1));

  const killerId = ctx.lastDamageFromPlayerId ?? undefined;
  const assistIds = Array.from(ctx.recentPvpDamageByAttacker.keys())
    .filter((id) => id !== killerId)
    .slice(0, 2);
  ctx.sendEliminationEvent(ctx.localPlayerId, killerId, assistIds);

  ctx.setLastDamageFromPlayerId(null);
  ctx.clearRecentPvpDamageByAttacker();
  ctx.setPlayerHp(0);
  ctx.setPlayerShield(0);
  ctx.player.velocity.set(0, 0, 0);
  ctx.setPlayerVisible(false);

  if (ctx.livesLeft > 0) {
    ctx.setRespawnTimer(2.6);
    ctx.showBanner(`你已倒下，2.6s 后复活（剩余 ${ctx.livesLeft} 命）。`, 1500);
  } else {
    ctx.setRespawnTimer(0);
    ctx.showBanner('命数耗尽，进入观战。', 1800);
  }

  ctx.broadcastLocalRoomState(true);
}
