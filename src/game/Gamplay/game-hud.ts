import { CULTIVATION_STAGES } from './constants';
import { PLAYER_MAX_LIVES } from './game-constants';
import type { UIRefs } from './types';
import type { SkillId } from './types';
import type { TacticalSlotState } from './types';

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export interface IHudContext {
  ui: UIRefs;
  level: { id: number; name: string; targetLoot: number; extractionWindowCount?: number; specialRule?: string } | null;
  levelRegions: Array<{ id: number; name: string; difficulty: number; discovered?: boolean }>;
  currentRegionId: number;
  player: { hp: number; maxHp: number; shield: number; qi: number };
  runtimeConfig: { levels: unknown[]; skills: Array<{ id: string }> };
  score: number;
  greed: number;
  alert: number;
  extractionUnlocked: boolean;
  frenzy: boolean;
  windowsUsed: number;
  lootCollected: number;
  redPacketAmount: number;
  matchUsesRoomRules: boolean;
  pvpKills: number;
  pvpAssists: number;
  kills: number;
  timer: number;
  lastLootQualityName: string;
  weaponTier: number;
  weaponDamage: number;
  powerStacks: number;
  damageBonus: number;
  skillCooldowns: Record<SkillId, number>;
  tacticalSlots: TacticalSlotState[];
  cultivationStage: number;
  cultivationXp: number;
  enemyThreat: number;
  counterCooldown: number;
  backpackOpen: boolean;
  livesLeft: number;
  battleMode: string;
  extractionProgress: number;
  runesActivated: number;
  bossDefeated: boolean;
  bossSpawned: boolean;
  getCurrentMatchParticipants: () => Array<{ livesLeft: number }>;
  syncBackpackStatus: () => void;
}

export function updateHud(ctx: IHudContext): void {
  const level = ctx.level;
  const region =
    ctx.currentRegionId >= 0
      ? ctx.levelRegions.find((item) => item.id === ctx.currentRegionId) ?? null
      : null;

  ctx.ui.level.textContent = level ? `${level.id} / ${ctx.runtimeConfig.levels.length}` : '-';
  ctx.ui.health.textContent = `${Math.round(ctx.player.hp)} / ${ctx.player.maxHp}`;
  ctx.ui.shield.textContent = `${Math.round(ctx.player.shield)}`;
  ctx.ui.qi.textContent = `${Math.round(ctx.player.qi)}`;
  ctx.ui.score.textContent = `${Math.round(ctx.score)}`;

  ctx.ui.greed.textContent = `${Math.round(ctx.greed)}`;
  ctx.ui.alert.textContent = `${Math.round(ctx.alert)}`;
  ctx.ui.window.textContent = ctx.extractionUnlocked
    ? ctx.frenzy
      ? '暴走阶段'
      : `${ctx.windowsUsed} / ${level?.extractionWindowCount ?? '-'}`
    : '未开启';

  ctx.ui.loot.textContent = `${ctx.lootCollected} / ${level?.targetLoot ?? 0}`;
  ctx.ui.redPacket.textContent = `${ctx.redPacketAmount}`;
  ctx.ui.kills.textContent = ctx.matchUsesRoomRules
    ? `${ctx.pvpKills}（助攻 ${ctx.pvpAssists}）`
    : `${ctx.kills}`;
  ctx.ui.timer.textContent = formatTime(ctx.timer);
  ctx.ui.region.textContent = region ? `${region.name} · 危险 ${region.difficulty.toFixed(2)}x` : '待命区';
  ctx.ui.lootQuality.textContent = ctx.lastLootQualityName;
  ctx.ui.objective.textContent = currentObjectiveText(ctx);
  ctx.ui.weapon.textContent = `Lv.${ctx.weaponTier} · 伤害 ${ctx.weaponDamage}`;
  ctx.ui.power.textContent = `战力层数 ${ctx.powerStacks} · 伤害加成 ${ctx.damageBonus}`;

  for (let i = 0; i < ctx.runtimeConfig.skills.length && i < 3; i += 1) {
    const skill = ctx.runtimeConfig.skills[i];
    const remaining = ctx.skillCooldowns[skill.id as SkillId];
    ctx.ui.skillCd[i].textContent = remaining > 0 ? `CD ${remaining.toFixed(1)}s` : '就绪';
  }

  for (let i = 0; i < ctx.tacticalSlots.length; i += 1) {
    const slot = ctx.tacticalSlots[i];
    ctx.ui.tacticalCd[i].textContent = slot.skill
      ? slot.cooldown > 0
        ? `CD ${slot.cooldown.toFixed(1)}s`
        : '就绪'
      : '-';
  }

  const cultivationData = CULTIVATION_STAGES[ctx.cultivationStage];
  ctx.ui.cultivationRank.textContent = cultivationData.rank;
  ctx.ui.cultivationXp.textContent = Number.isFinite(cultivationData.expToNext)
    ? `${Math.round(ctx.cultivationXp)} / ${Math.round(cultivationData.expToNext)}`
    : `${Math.round(ctx.cultivationXp)} / 圆满`;
  ctx.ui.cultivationBonus.textContent = `伤害 +${cultivationData.damageBonus} · 额外弹道 +${cultivationData.shotBonus}`;
  ctx.ui.enemyThreat.textContent = region
    ? `${ctx.enemyThreat.toFixed(2)}x · 区域 ${region.difficulty.toFixed(2)}x`
    : `${ctx.enemyThreat.toFixed(2)}x`;

  ctx.ui.counterCd.textContent =
    ctx.counterCooldown > 0 ? `CD ${ctx.counterCooldown.toFixed(1)}s` : '就绪';

  if (ctx.backpackOpen) {
    ctx.syncBackpackStatus();
  }
}

export function currentObjectiveText(ctx: IHudContext): string {
  const level = ctx.level;
  if (!level) {
    return '等待行动...';
  }

  if (ctx.matchUsesRoomRules) {
    const aliveCount = ctx.getCurrentMatchParticipants().filter((member) => member.livesLeft > 0).length;
    const modeText = ctx.battleMode === 'duo' ? '2v2 团队对抗' : '乱斗自由混战';
    return `${modeText} · 存活 ${aliveCount} 人 · 你的命数 ${ctx.livesLeft}/${PLAYER_MAX_LIVES}`;
  }

  if (!ctx.extractionUnlocked) {
    if (ctx.lootCollected < level.targetLoot) {
      return `搜集战利品：${ctx.lootCollected}/${level.targetLoot}`;
    }
    if (level.specialRule === 'rune' && ctx.runesActivated < 3) {
      return `激活春联符柱：${ctx.runesActivated}/3`;
    }
    if (level.specialRule === 'boss' && !ctx.bossDefeated) {
      return ctx.bossSpawned ? '击败赤霄年兽·马相' : '继续搜刮，准备触发 Boss';
    }
    const explored = ctx.levelRegions.filter((item) => item.discovered).length;
    if (ctx.levelRegions.length > 0 && explored < ctx.levelRegions.length) {
      return `侦察区域：${explored}/${ctx.levelRegions.length}`;
    }
    return '等待撤离点激活';
  }

  return `前往撤离点读条：${ctx.extractionProgress.toFixed(1)} / 3.6`;
}
