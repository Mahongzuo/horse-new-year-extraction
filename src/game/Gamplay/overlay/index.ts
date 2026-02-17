/**
 * Overlay 模块 - 管理弹窗、暂停界面、模式选择等 UI 流程
 */
import { clamp } from '../math-utils';
import { PLAYER_MAX_LIVES, TEAM_CAPACITY } from '../game-constants';
import type { UIRefs, TeamOption } from '../types';

export interface OverlaySecondary {
  text: string;
  onAction: () => void;
}

export interface IOverlayContext {
  ui: UIRefs;
  state: string;
  paused: boolean;
  currentLevel: { id: number; name: string } | null;
  currentLevelIndex: number;
  runtimeConfig: { levels: Array<{ name: string }> };
  selectedClassId: string;
  battleMode: string;
  preferredTeam: string;
  roomSync: unknown;
  localReady: boolean;
  resumeFromPause: () => void;
  setOverlayHandlers: (action: (() => void) | null, secondary: (() => void) | null, tertiary: (() => void) | null) => void;
  loadCampaignCheckpoint: () => { levelIndex: number; savedAt: number } | null;
  getClassConfig: () => { name: string; role: string };
  getPrimaryAttackLabel: (classId: string) => string;
  getClassOptions: () => Array<{ id: string; name: string; role: string }>;
  getBattleModeOptions: () => Array<{ id: string; name: string }>;
  getTeamOptions: () => TeamOption[];
  buildLobbyStatusText: () => string;
  validateRoomStartReadiness: () => { ok: boolean; reason: string };
  isRoomHost: () => boolean;
  setPaused: (paused: boolean) => void;
  setPauseToolsVisible: (visible: boolean) => void;
  showBanner: (msg: string, duration?: number) => void;
  hideOverlay: () => void;
  startFromLevel: (index: number) => void;
  startCampaignFromLevel: (index: number) => void;
  startCampaign: () => void;
  setLocalReady: (ready: boolean, showBanner?: boolean) => void;
  createRoomAndCopyInviteLink: () => Promise<void>;
  continueCampaignFromSave: () => void;
  exportInviteLink: () => string;
  leaveRoomToSingleMode: () => void;
  toggleBackpack: (open: boolean) => void;
}

export function showOverlay(
  ctx: IOverlayContext,
  kicker: string,
  title: string,
  body: string,
  actionText: string,
  onAction: () => void,
  secondary?: OverlaySecondary,
  tertiary?: OverlaySecondary
): void {
  const rightHud = document.querySelector('.hud-right') as HTMLElement;
  if (rightHud) {
    rightHud.style.display = 'grid';
  }
  ctx.setPauseToolsVisible(false);
  ctx.ui.overlay.style.display = 'grid';
  ctx.ui.overlayKicker.textContent = kicker;
  ctx.ui.overlayTitle.textContent = title;
  ctx.ui.overlayBody.innerHTML = body.replace(/\n/g, '<br>');
  ctx.ui.overlayAction.textContent = actionText;
  ctx.setOverlayHandlers(onAction, secondary?.onAction ?? null, tertiary?.onAction ?? null);

  if (secondary) {
    ctx.ui.overlaySecondary.style.display = 'inline-flex';
    ctx.ui.overlaySecondary.textContent = secondary.text;
  } else {
    ctx.ui.overlaySecondary.style.display = 'none';
  }

  if (tertiary) {
    ctx.ui.overlayTertiary.style.display = 'inline-flex';
    ctx.ui.overlayTertiary.textContent = tertiary.text;
  } else {
    ctx.ui.overlayTertiary.style.display = 'none';
  }
  window.dispatchEvent(new CustomEvent('horse-game-overlay-update'));
}

export function hideOverlay(ctx: IOverlayContext): void {
  ctx.ui.overlay.style.display = 'none';
  ctx.setPauseToolsVisible(false);
  ctx.ui.overlaySecondary.style.display = 'none';
  ctx.ui.overlayTertiary.style.display = 'none';
  ctx.setOverlayHandlers(null, null, null);

  const rightHud = document.querySelector('.hud-right') as HTMLElement;
  if (rightHud) {
    rightHud.style.display = 'none';
  }
  window.dispatchEvent(new CustomEvent('horse-game-overlay-update'));
}

export function showInitialOverlay(ctx: IOverlayContext): void {
  const checkpoint = ctx.loadCampaignCheckpoint();
  const inRoom = Boolean(ctx.roomSync);
  if (!inRoom && !checkpoint) {
    showModeSelectOverlay(ctx);
    return;
  }
  showIntroOverlay(ctx);
}

export function showModeSelectOverlay(ctx: IOverlayContext): void {
  showOverlay(
    ctx,
    '选择模式',
    '赤焰马年，新春欢乐斗',
    '请选择游戏模式：\n\n单机模式：独自闯关，可随时保存进度。\n多人模式：创建或加入房间，与好友联机对战。',
    '单机模式',
    () => {
      hideOverlay(ctx);
      showIntroOverlay(ctx);
    },
    {
      text: '多人模式',
      onAction: async () => {
        await ctx.createRoomAndCopyInviteLink();
        hideOverlay(ctx);
        showIntroOverlay(ctx);
      }
    }
  );
}

export function showIntroOverlay(ctx: IOverlayContext): void {
  const checkpoint = ctx.loadCampaignCheckpoint();
  const klass = ctx.getClassConfig();
  const modeLabel =
    ctx.battleMode === 'duo'
      ? `2v2（当前队伍：${ctx.preferredTeam === 'blue' ? '青岚队' : '赤焰队'}）`
      : '乱斗（FFA）';
  const inRoom = Boolean(ctx.roomSync);
  const host = ctx.isRoomHost();
  const saveHint =
    !inRoom && checkpoint
      ? `\n\n检测到存档：第 ${checkpoint.levelIndex + 1} 关（${new Date(checkpoint.savedAt).toLocaleString('zh-CN', { hour12: false })}）`
      : '';
  const roomHint = inRoom
    ? `\n\n${ctx.buildLobbyStatusText()}\n\n规则：全员准备后由房主开始；每位玩家共 ${PLAYER_MAX_LIVES} 条命。`
    : '';

  showOverlay(
    ctx,
    '新春特别行动',
    '赤焰马年，新春欢乐斗',
    `WASD 移动，鼠标左键职业普攻，1/2/3 释放技能，R 断阵反制。\n\n当前职业：${klass.name}（${klass.role}）\n主攻类型：${ctx.getPrimaryAttackLabel(ctx.selectedClassId)}\n当前模式：${modeLabel}\n\n可在下方直接选择关卡/职业/模式/队伍后开局。${roomHint}${saveHint}`,
    inRoom ? (host ? '房主开始对战' : '等待房主开始') : checkpoint ? '按配置开始新战役' : '按配置开始行动',
    () => {
      const selected = Math.round(
        clamp(Number(ctx.ui.overlayLevelSelect.value), 0, ctx.runtimeConfig.levels.length - 1)
      );
      if (inRoom && !host) {
        ctx.showBanner('请等待房主开始。', 1400);
        return;
      }
      if (inRoom) {
        const readiness = ctx.validateRoomStartReadiness();
        if (!readiness.ok) {
          ctx.showBanner(readiness.reason, 2200);
          return;
        }
        ctx.startFromLevel(selected);
        hideOverlay(ctx);
        return;
      }
      ctx.startCampaignFromLevel(selected);
      hideOverlay(ctx);
    },
    inRoom
      ? host
        ? { text: '复制邀请链接', onAction: () => ctx.createRoomAndCopyInviteLink() }
        : {
            text: ctx.localReady ? '取消准备' : '准备就绪',
            onAction: () => ctx.setLocalReady(!ctx.localReady, true)
          }
      : {
          text: '创建房间并复制链接',
          onAction: () => ctx.createRoomAndCopyInviteLink()
        },
    !inRoom && checkpoint
      ? { text: '继续存档', onAction: () => ctx.continueCampaignFromSave() }
      : inRoom
        ? { text: '返回单机模式', onAction: () => ctx.leaveRoomToSingleMode() }
        : undefined
  );
  syncPauseTools(ctx);
  ctx.setPauseToolsVisible(true);
  window.dispatchEvent(new CustomEvent('horse-game-overlay-update'));
}

export function openPauseOverlay(ctx: IOverlayContext): void {
  if (ctx.state !== 'running' || ctx.paused) {
    return;
  }

  const levelText = ctx.currentLevel
    ? `第 ${ctx.currentLevel.id} 关 · ${ctx.currentLevel.name}`
    : '战役进行中';
  const hostTools = !ctx.roomSync || ctx.isRoomHost();
  syncPauseTools(ctx);
  ctx.setPaused(true);
  showOverlay(
    ctx,
    '行动暂停',
    levelText,
    '按 ESC 或点击"继续行动"返回战场。可在此直接选关、存档、读档并复制邀请链接。',
    '继续行动',
    () => ctx.resumeFromPause(),
    hostTools
      ? {
          text: '从选关开始',
          onAction: () => {
            const selected = Number(ctx.ui.overlayLevelSelect.value);
            ctx.setPaused(false);
            hideOverlay(ctx);
            ctx.startFromLevel(selected);
          }
        }
      : {
          text: '等待房主选关',
          onAction: () => ctx.showBanner('联机中仅房主可切换关卡。', 1400)
        },
    {
      text: '复制邀请链接',
      onAction: () => copyInviteLinkFromPause(ctx)
    }
  );
  ctx.setPauseToolsVisible(true);
}

export function syncPauseTools(ctx: IOverlayContext): void {
  const previousLevelValue = Number(ctx.ui.overlayLevelSelect.value);
  const options = ctx.runtimeConfig.levels
    .map((level, index) => `<option value="${index}">第 ${index + 1} 关 · ${level.name}</option>`)
    .join('');
  ctx.ui.overlayLevelSelect.innerHTML = options;
  const fallbackLevel =
    ctx.currentLevelIndex >= 0
      ? ctx.currentLevelIndex
      : clamp(
          Number.isFinite(previousLevelValue) ? previousLevelValue : 0,
          0,
          ctx.runtimeConfig.levels.length - 1
        );
  ctx.ui.overlayLevelSelect.value = String(Math.round(fallbackLevel));

  const hostTools = !ctx.roomSync || ctx.isRoomHost();
  ctx.ui.overlayLevelSelect.disabled = !hostTools;
  ctx.ui.overlayModeSelect.disabled = !hostTools;
  ctx.ui.overlayLoad.disabled = !hostTools;

  ctx.ui.overlayClassSelect.innerHTML = ctx
    .getClassOptions()
    .map((item) => `<option value="${item.id}">${item.name} · ${item.role}</option>`)
    .join('');
  ctx.ui.overlayClassSelect.value = ctx.selectedClassId;

  ctx.ui.overlayModeSelect.innerHTML = ctx
    .getBattleModeOptions()
    .map((item) => `<option value="${item.id}">${item.name}</option>`)
    .join('');
  ctx.ui.overlayModeSelect.value = ctx.battleMode;

  const teamOptions = ctx.getTeamOptions();
  ctx.ui.overlayTeamSelect.innerHTML = teamOptions
    .map(
      (item) =>
        `<option value="${item.id}" ${item.available ? '' : 'disabled'}>${item.name}${item.available ? '' : '（已满）'}</option>`
    )
    .join('');
  const fallbackTeam = teamOptions.find((item) => item.available)?.id ?? 'red';
  ctx.ui.overlayTeamSelect.value = teamOptions.some(
    (item) => item.id === ctx.preferredTeam && item.available
  )
    ? ctx.preferredTeam
    : fallbackTeam;
  ctx.ui.overlayTeamSelect.disabled = ctx.battleMode !== 'duo';
  ctx.ui.overlayTeamTip.textContent =
    ctx.battleMode === 'duo'
      ? `队伍容量：${teamOptions.map((item) => item.name).join(' · ')}（每队最多 ${TEAM_CAPACITY} 人）`
      : '乱斗模式下不分队。';
}

export function copyInviteLinkFromPause(ctx: IOverlayContext): void {
  const link = ctx.exportInviteLink();
  navigator.clipboard
    .writeText(link)
    .then(() => {
      ctx.showBanner('邀请链接已复制，快发给队友。', 1600);
    })
    .catch(() => {
      window.prompt('复制以下链接并分享给好友：', link);
    });
}
