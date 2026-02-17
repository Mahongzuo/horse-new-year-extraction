/**
 * 战役存档模块 - 保存、加载、清除、应用存档
 */
import { clamp } from '../math-utils';
import { CAMPAIGN_SAVE_STORAGE_KEY, CULTIVATION_STAGES, TACTICAL_KEYS } from '../constants';
import type { TacticalSkillId } from '../constants';
import type { CampaignSaveState, PlayerClassId, BattleMode, TacticalSlotState } from '../types';

export interface ICampaignSaveContext {
  levelsLength: number;
  normalizeClassId: (v: string | null | undefined) => PlayerClassId;
  normalizeBattleMode: (v: string | null | undefined) => BattleMode;
  normalizeTeamId: (v: string | null | undefined) => string;
  getClassConfig: (classId?: PlayerClassId) => { hpMultiplier: number; speedBonus: number };
  score: number;
  campaignKills: number;
  campaignLoot: number;
  campaignMaxGreed: number;
  weaponTier: number;
  weaponDamage: number;
  shootInterval: number;
  damageBonus: number;
  powerStacks: number;
  playerSpeedBonus: number;
  tacticalSlots: TacticalSlotState[];
  selectedClassId: PlayerClassId;
  battleMode: BattleMode;
  preferredTeam: string;
  cultivationXp: number;
  cultivationStage: number;
  setScore: (v: number) => void;
  setCampaignKills: (v: number) => void;
  setCampaignLoot: (v: number) => void;
  setCampaignMaxGreed: (v: number) => void;
  setWeaponTier: (v: number) => void;
  setWeaponDamage: (v: number) => void;
  setShootInterval: (v: number) => void;
  setDamageBonus: (v: number) => void;
  setPowerStacks: (v: number) => void;
  setPlayerSpeedBonus: (v: number) => void;
  setSelectedClassId: (v: PlayerClassId) => void;
  setBattleMode: (v: BattleMode) => void;
  setPreferredTeam: (v: 'red' | 'blue') => void;
  setCultivationXp: (v: number) => void;
  setCultivationStage: (v: number) => void;
  setCultivationStageFloor: (v: number) => void;
  setCultivationScoreTracked: (v: number) => void;
  setTacticalSlots: (slots: TacticalSlotState[]) => void;
  setTacticalAssignCursor: (v: number) => void;
  setPlayerMaxHp: (v: number) => void;
  setPlayerSpeedBase: (v: number) => void;
  setCounterCooldown: (v: number) => void;
  setCounterWindow: (v: number) => void;
  syncLocalTeamByMode: () => void;
  emitMatchConfigChange: () => void;
  syncTacticalHud: () => void;
  resetSkillCooldowns: () => void;
  startLevel: (index: number) => void;
  startCampaign: () => void;
  showBanner: (msg: string, duration: number) => void;
}

export function saveCampaignCheckpoint(ctx: Pick<ICampaignSaveContext, 'levelsLength' | 'score' | 'campaignKills' | 'campaignLoot' | 'campaignMaxGreed' | 'weaponTier' | 'weaponDamage' | 'shootInterval' | 'damageBonus' | 'powerStacks' | 'playerSpeedBonus' | 'tacticalSlots' | 'selectedClassId' | 'battleMode' | 'preferredTeam' | 'cultivationXp' | 'cultivationStage'>, levelIndex: number): void {
  if (levelIndex < 0 || levelIndex >= ctx.levelsLength) {
    return;
  }

  const payload: CampaignSaveState = {
    version: 1,
    levelIndex,
    score: ctx.score,
    campaignKills: ctx.campaignKills,
    campaignLoot: ctx.campaignLoot,
    campaignMaxGreed: ctx.campaignMaxGreed,
    weaponTier: ctx.weaponTier,
    weaponDamage: ctx.weaponDamage,
    shootInterval: ctx.shootInterval,
    damageBonus: ctx.damageBonus,
    powerStacks: ctx.powerStacks,
    speedBonus: ctx.playerSpeedBonus,
    cultivationXp: ctx.cultivationXp,
    cultivationStage: ctx.cultivationStage,
    tacticalSkills: ctx.tacticalSlots.map((slot) => slot.skill),
    selectedClassId: ctx.selectedClassId,
    battleMode: ctx.battleMode,
    preferredTeam: ctx.preferredTeam as 'red' | 'blue',
    savedAt: Date.now()
  };

  localStorage.setItem(CAMPAIGN_SAVE_STORAGE_KEY, JSON.stringify(payload));
}

export function loadCampaignCheckpoint(ctx: Pick<ICampaignSaveContext, 'levelsLength' | 'normalizeClassId' | 'normalizeBattleMode' | 'normalizeTeamId'>): CampaignSaveState | null {
  try {
    const raw = localStorage.getItem(CAMPAIGN_SAVE_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<CampaignSaveState>;
    if (parsed.version !== 1 || typeof parsed.levelIndex !== 'number') {
      return null;
    }

    return {
      version: 1,
      levelIndex: Math.round(clamp(parsed.levelIndex!, 0, ctx.levelsLength - 1)),
      score: Number(parsed.score) || 0,
      campaignKills: Number(parsed.campaignKills) || 0,
      campaignLoot: Number(parsed.campaignLoot) || 0,
      campaignMaxGreed: Number(parsed.campaignMaxGreed) || 0,
      weaponTier: Math.round(clamp(Number(parsed.weaponTier) || 1, 1, 20)),
      weaponDamage: Number(parsed.weaponDamage) || 26,
      shootInterval: clamp(Number(parsed.shootInterval) || 0.16, 0.05, 0.3),
      damageBonus: Number(parsed.damageBonus) || 0,
      powerStacks: Math.max(0, Math.round(Number(parsed.powerStacks) || 0)),
      speedBonus: clamp(Number(parsed.speedBonus) || 0, 0, 6),
      cultivationXp: Math.max(0, Math.round(Number(parsed.cultivationXp) || 0)),
      cultivationStage: Math.round(clamp(Number(parsed.cultivationStage) || 0, 0, CULTIVATION_STAGES.length - 1)),
      tacticalSkills: Array.isArray(parsed.tacticalSkills)
        ? TACTICAL_KEYS.map((_, index) => {
          const rawSkill = parsed.tacticalSkills?.[index];
          return rawSkill === 'summon' || rawSkill === 'bomb' || rawSkill === 'volley' || rawSkill === 'pulse'
            ? rawSkill
            : null;
        })
        : TACTICAL_KEYS.map(() => null),
      selectedClassId: ctx.normalizeClassId(parsed.selectedClassId),
      battleMode: ctx.normalizeBattleMode(parsed.battleMode),
      preferredTeam: ctx.normalizeTeamId(parsed.preferredTeam) === 'blue' ? 'blue' : 'red',
      savedAt: Number(parsed.savedAt) || Date.now()
    };
  } catch {
    return null;
  }
}

export function clearCampaignCheckpoint(): void {
  localStorage.removeItem(CAMPAIGN_SAVE_STORAGE_KEY);
}

export function applyCampaignSaveState(ctx: ICampaignSaveContext, save: CampaignSaveState): void {
  ctx.setScore(save.score);
  ctx.setCampaignKills(save.campaignKills);
  ctx.setCampaignLoot(save.campaignLoot);
  ctx.setCampaignMaxGreed(save.campaignMaxGreed);
  ctx.setWeaponTier(save.weaponTier);
  ctx.setWeaponDamage(save.weaponDamage);
  ctx.setShootInterval(save.shootInterval);
  ctx.setDamageBonus(save.damageBonus);
  ctx.setPowerStacks(save.powerStacks);
  ctx.setPlayerSpeedBonus(save.speedBonus);
  ctx.setSelectedClassId(ctx.normalizeClassId(save.selectedClassId));
  ctx.setBattleMode(ctx.normalizeBattleMode(save.battleMode));
  ctx.setPreferredTeam(save.preferredTeam as 'red' | 'blue');
  ctx.syncLocalTeamByMode();
  ctx.emitMatchConfigChange();
  ctx.setPlayerMaxHp(Math.round(100 * ctx.getClassConfig(ctx.normalizeClassId(save.selectedClassId)).hpMultiplier));
  ctx.setPlayerSpeedBase(clamp(10 + ctx.getClassConfig(ctx.normalizeClassId(save.selectedClassId)).speedBonus, 7.2, 13.4));
  ctx.setCultivationXp(save.cultivationXp);
  ctx.setCultivationStage(save.cultivationStage);
  ctx.setCultivationStageFloor(save.cultivationStage);
  ctx.setCultivationScoreTracked(Math.floor(save.score / 80));
  const newSlots = TACTICAL_KEYS.map((key, index) => ({
    key,
    skill: save.tacticalSkills[index] ?? null,
    cooldown: 0
  }));
  ctx.setTacticalSlots(newSlots);
  const cursor = newSlots.findIndex((slot) => slot.skill === null);
  ctx.setTacticalAssignCursor(cursor < 0 ? 0 : cursor);
  ctx.syncTacticalHud();
  ctx.resetSkillCooldowns();
  ctx.setCounterCooldown(0);
  ctx.setCounterWindow(0);
}

export function continueCampaignFromSave(ctx: ICampaignSaveContext): void {
  const save = loadCampaignCheckpoint(ctx);
  if (!save) {
    ctx.startCampaign();
    return;
  }

  applyCampaignSaveState(ctx, save);
  ctx.startLevel(save.levelIndex);
  ctx.showBanner(`已载入存档：第 ${save.levelIndex + 1} 关`, 2200);
}
