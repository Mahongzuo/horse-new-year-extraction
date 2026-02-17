import './style.css';
import { HorseFestivalExtractionGame } from './game/PlayGame';
import { loadRuntimeConfig, RUNTIME_CONFIG_STORAGE_KEY } from './game/runtime-config';

const app = document.querySelector<HTMLDivElement>('#app');

if (!app) {
  throw new Error('Failed to mount game: #app not found.');
}

app.innerHTML = `
  <div class="game-shell">
    <canvas id="game-canvas" aria-label="Three.js Game Canvas"></canvas>
    <div class="screen-healthbars" id="screen-healthbars"></div>

    <div class="hud hud-timer-hero">
      <span>战场倒计时</span>
      <strong id="hud-timer">--:--</strong>
    </div>

    <button id="admin-launch" class="admin-launch">管理后台（弹窗）</button>

    <header class="hud hud-top">
      <div class="hud-chip"><span>关卡</span><strong id="hud-level">-</strong></div>
      <div class="hud-chip"><span>生命</span><strong id="hud-health">100 / 100</strong></div>
      <div class="hud-chip"><span>护盾</span><strong id="hud-shield">0</strong></div>
      <div class="hud-chip"><span>年气</span><strong id="hud-qi">100</strong></div>
      <div class="hud-chip"><span>分数</span><strong id="hud-score">0</strong></div>
      <div class="hud-chip hud-chip-control">
        <span>亮度</span>
        <strong id="hud-brightness-value">120%</strong>
        <input id="hud-brightness-slider" type="range" min="70" max="190" step="1" value="120" aria-label="场景亮度" />
      </div>
    </header>

    <aside class="hud hud-left">
      <div class="panel campaign-controls">
        <h3>战役管理</h3>
        <div class="campaign-controls-grid">
          <button id="campaign-save-btn" class="ghost" type="button">保存进度</button>
          <button id="campaign-load-btn" class="ghost" type="button">读取存档</button>
        </div>
        <div class="campaign-controls-grid">
          <select id="campaign-level-select" aria-label="选择关卡"></select>
          <button id="campaign-start-level-btn" class="ghost" type="button">从该关开始</button>
        </div>
        <button id="share-link-btn" class="ghost" type="button">生成局域网邀请链接</button>
        <div class="campaign-controls-grid">
          <button id="campaign-pause-btn" class="ghost" type="button">暂停（ESC）</button>
          <button id="campaign-exit-btn" class="ghost" type="button">退出主菜单</button>
        </div>
      </div>
      <div class="panel prematch-controls">
        <h3>开局职业与模式</h3>
        <div class="prematch-grid">
          <label class="overlay-inline-field" for="class-select">
            职业
            <select id="class-select" aria-label="选择职业"></select>
          </label>
          <label class="overlay-inline-field" for="mode-select">
            模式
            <select id="mode-select" aria-label="选择模式"></select>
          </label>
          <label class="overlay-inline-field" for="team-select">
            队伍（2v2）
            <select id="team-select" aria-label="选择队伍"></select>
          </label>
        </div>
        <p class="prematch-tip" id="class-counter-tip">选择职业后将显示克制关系。</p>
      </div>
      <div class="panel">
        <h3>目标</h3>
        <p id="hud-objective">准备迎战...</p>
      </div>
      <div class="panel">
        <h3>风险</h3>
        <p>贪婪值：<strong id="hud-greed">0</strong></p>
        <p>惊扰值：<strong id="hud-alert">0</strong></p>
        <p>撤离窗口：<strong id="hud-window">1 / 3</strong></p>
      </div>
      <div class="panel">
        <h3>战局</h3>
        <p>战利品：<strong id="hud-loot">0 / 0</strong></p>
        <p>红包金额：<strong id="hud-redpacket">0</strong></p>
        <p>区域：<strong id="hud-region">待命区</strong></p>
        <p>品质：<strong id="hud-loot-quality">未拾取</strong></p>
        <p>击败敌人：<strong id="hud-kills">0</strong></p>
        <p>倒计时：<strong>见左上高亮计时</strong></p>
      </div>
      <div class="panel">
        <h3>武装</h3>
        <p>武器：<strong id="hud-weapon">Lv.1 · 伤害 26</strong></p>
        <p>战力：<strong id="hud-power">战力层数 0 · 伤害加成 0</strong></p>
      </div>
      <div class="panel">
        <h3>修行</h3>
        <p>境界：<strong id="hud-cultivation-rank">凡人</strong></p>
        <p>修行值：<strong id="hud-cultivation-xp">0 / 120</strong></p>
        <p>加成：<strong id="hud-cultivation-bonus">伤害 +0 · 额外弹道 +0</strong></p>
      </div>
      <div class="panel">
        <h3>敌军态势</h3>
        <p>威胁系数：<strong id="hud-enemy-threat">1.00x</strong></p>
      </div>
    </aside>

    <aside class="hud hud-right">
      <div class="panel room-lobby-panel">
        <h3>联机大厅</h3>
        <p id="room-lobby-meta">尚未创建房间，点击下方即可开房并复制邀请链接。</p>
        <button id="room-create-btn" class="ghost" type="button">创建房间并复制链接</button>
        <div id="room-lobby-slots" class="room-lobby-slots"></div>
      </div>
    </aside>

    <section class="hud hud-bottom">
      <div class="skill-chip"><span>鼠标左键</span><strong>我踏马射击</strong></div>
      <div class="skill-chip skill-chip-dyn"><span id="skill-1-key">1</span><strong id="skill-1-name">踏火马闪</strong><em id="skill-1-cd">就绪</em></div>
      <div class="skill-chip skill-chip-dyn"><span id="skill-2-key">2</span><strong id="skill-2-name">灯马困阵</strong><em id="skill-2-cd">就绪</em></div>
      <div class="skill-chip skill-chip-dyn"><span id="skill-3-key">3</span><strong id="skill-3-name">马上有盾</strong><em id="skill-3-cd">就绪</em></div>
      <div class="skill-chip skill-chip-dyn"><span>4</span><strong id="tactical-4-name">未拾取</strong><em id="tactical-4-cd">-</em></div>
      <div class="skill-chip skill-chip-dyn"><span>5</span><strong id="tactical-5-name">未拾取</strong><em id="tactical-5-cd">-</em></div>
      <div class="skill-chip skill-chip-dyn"><span>6</span><strong id="tactical-6-name">未拾取</strong><em id="tactical-6-cd">-</em></div>
      <div class="skill-chip skill-chip-dyn"><span>7</span><strong id="tactical-7-name">未拾取</strong><em id="tactical-7-cd">-</em></div>
      <div class="skill-chip skill-chip-dyn"><span>R</span><strong>策马断阵</strong><em id="counter-cd">就绪</em></div>
      <div class="skill-chip"><span>B</span><strong>战备背包</strong></div>
    </section>

    <div class="extract-banner" id="extract-banner">撤离点已激活，立刻突围！</div>
    <div class="meme-toast" id="meme-toast"></div>
    <div class="redpacket-fx-layer" id="redpacket-fx-layer"></div>

    <div id="touch-zone" class="touch-zone">
      <div id="touch-stick" class="touch-stick"></div>
    </div>

    <div class="backpack-overlay" id="backpack-overlay" style="display:none">
      <div class="backpack-card">
        <div class="backpack-head">
          <p class="backpack-kicker">战场背包</p>
          <h2>消耗品与战备道具</h2>
        </div>
        <p class="backpack-status" id="backpack-status">下一个庇护区预计 60s 后出现</p>
        <div class="backpack-grid">
          <div class="backpack-list" id="backpack-list"></div>
          <div class="backpack-detail">
            <h3 id="backpack-detail-title">未选择道具</h3>
            <p id="backpack-detail-body">拾取战力道具后会自动存入背包，按 B 打开并查看详情。</p>
            <div class="backpack-actions">
              <button id="backpack-use-btn" class="overlay-action" type="button" disabled>在庇护区内使用</button>
              <button id="backpack-close-btn" class="overlay-action ghost" type="button">关闭（B）</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="screen-overlay" id="screen-overlay">
      <div class="overlay-card">
        <p class="overlay-kicker" id="overlay-kicker">新春特别行动</p>
        <h1 id="overlay-title">赤焰马年，新春欢乐斗</h1>
        <p id="overlay-body">
          灯市风起，年兽暗动。我踏马射击，在撤离窗口关闭前突围！
        </p>
        <div class="overlay-pause-tools" id="overlay-pause-tools" style="display:none">
          <label class="overlay-inline-field" for="overlay-level-select">
            关卡选择
            <select id="overlay-level-select" aria-label="暂停菜单关卡选择"></select>
          </label>
          <div class="overlay-grid-three">
            <label class="overlay-inline-field" for="overlay-class-select">
              职业
              <select id="overlay-class-select" aria-label="暂停菜单职业选择"></select>
            </label>
            <label class="overlay-inline-field" for="overlay-mode-select">
              模式
              <select id="overlay-mode-select" aria-label="暂停菜单模式选择"></select>
            </label>
            <label class="overlay-inline-field" for="overlay-team-select">
              队伍
              <select id="overlay-team-select" aria-label="暂停菜单队伍选择"></select>
            </label>
          </div>
          <p class="overlay-team-tip" id="overlay-team-tip">2v2 下每队最多 2 人，满员后无法加入。</p>
          <div class="overlay-mini-actions">
            <button id="overlay-save-btn" class="overlay-action ghost" type="button">保存进度</button>
            <button id="overlay-load-btn" class="overlay-action ghost" type="button">读取存档</button>
          </div>
        </div>
        <div class="overlay-actions">
          <button id="overlay-action" class="overlay-action">开始行动</button>
          <button id="overlay-secondary" class="overlay-action ghost" style="display:none">继续存档</button>
          <button id="overlay-tertiary" class="overlay-action ghost" style="display:none">退出主菜单</button>
        </div>
      </div>
    </div>
  </div>
`;

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
if (!canvas) {
  throw new Error('Failed to mount game: #game-canvas not found.');
}

const runtimeConfig = loadRuntimeConfig();
const game = new HorseFestivalExtractionGame(canvas, runtimeConfig);
game.boot();
game.tryJoinFromUrl();

const brightnessSlider = document.querySelector<HTMLInputElement>('#hud-brightness-slider');
const brightnessValue = document.querySelector<HTMLElement>('#hud-brightness-value');
if (brightnessSlider && brightnessValue) {
  const initial = Math.round(game.getBrightness() * 100);
  brightnessSlider.value = String(initial);
  brightnessValue.textContent = `${initial}%`;
  brightnessSlider.addEventListener('input', () => {
    const percent = Math.max(70, Math.min(190, Number(brightnessSlider.value) || 120));
    brightnessValue.textContent = `${percent}%`;
    game.setBrightness(percent / 100);
  });
}

const levelSelect = document.querySelector<HTMLSelectElement>('#campaign-level-select');
const saveButton = document.querySelector<HTMLButtonElement>('#campaign-save-btn');
const loadButton = document.querySelector<HTMLButtonElement>('#campaign-load-btn');
const startLevelButton = document.querySelector<HTMLButtonElement>('#campaign-start-level-btn');
const shareButton = document.querySelector<HTMLButtonElement>('#share-link-btn');
const pauseButton = document.querySelector<HTMLButtonElement>('#campaign-pause-btn');
const exitButton = document.querySelector<HTMLButtonElement>('#campaign-exit-btn');
const classSelect = document.querySelector<HTMLSelectElement>('#class-select');
const modeSelect = document.querySelector<HTMLSelectElement>('#mode-select');
const teamSelect = document.querySelector<HTMLSelectElement>('#team-select');
const classCounterTip = document.querySelector<HTMLElement>('#class-counter-tip');
const overlayClassSelect = document.querySelector<HTMLSelectElement>('#overlay-class-select');
const overlayModeSelect = document.querySelector<HTMLSelectElement>('#overlay-mode-select');
const overlayTeamSelect = document.querySelector<HTMLSelectElement>('#overlay-team-select');
const overlayTeamTip = document.querySelector<HTMLElement>('#overlay-team-tip');
const roomCreateButton = document.querySelector<HTMLButtonElement>('#room-create-btn');
const roomLobbyMeta = document.querySelector<HTMLElement>('#room-lobby-meta');
const roomLobbySlots = document.querySelector<HTMLElement>('#room-lobby-slots');

const refreshLevelOptions = (): void => {
  if (!levelSelect) {
    return;
  }
  const options = game.getLevelOptions();
  levelSelect.innerHTML = options
    .map((item) => `<option value="${item.index}">第 ${item.index + 1} 关 · ${item.name}</option>`)
    .join('');
};

refreshLevelOptions();

const classSelects = [classSelect, overlayClassSelect].filter((node): node is HTMLSelectElement => Boolean(node));
const modeSelects = [modeSelect, overlayModeSelect].filter((node): node is HTMLSelectElement => Boolean(node));
const teamSelects = [teamSelect, overlayTeamSelect].filter((node): node is HTMLSelectElement => Boolean(node));
type LobbySlot = ReturnType<HorseFestivalExtractionGame['getLobbyViewModel']>['slots'][number];

const classOptions = game.getClassOptions();
for (const select of classSelects) {
  select.innerHTML = classOptions
    .map((item) => `<option value="${item.id}">${item.name} · ${item.role}</option>`)
    .join('');
}

const modeOptions = game.getBattleModeOptions();
for (const select of modeSelects) {
  select.innerHTML = modeOptions
    .map((item) => `<option value="${item.id}">${item.name}</option>`)
    .join('');
}

const updateCounterTip = (): void => {
  const selectedClassId = game.getSelectedClassId();
  const battleMode = game.getBattleMode();
  const preferredTeam = game.getPreferredTeam();

  for (const select of classSelects) {
    select.value = selectedClassId;
  }
  for (const select of modeSelects) {
    select.value = battleMode;
    select.disabled = !game.canEditBattleMode();
  }

  const teamOptions = game.getTeamOptions();
  for (const select of teamSelects) {
    const currentValue = select.value || preferredTeam;
    select.innerHTML = teamOptions
      .map((item) => {
        const fullSuffix = item.available ? '' : '（已满）';
        return `<option value="${item.id}" ${item.available ? '' : 'disabled'}>${item.name}${fullSuffix}</option>`;
      })
      .join('');
    const firstAvailable = teamOptions.find((item) => item.available)?.id ?? 'red';
    const fallback = teamOptions.find((item) => item.id === preferredTeam && item.available)?.id ?? firstAvailable;
    const preferred = teamOptions.find((item) => item.id === currentValue && item.available)?.id ?? fallback;
    select.value = preferred;
    select.disabled = battleMode !== 'duo';
  }

  if (classCounterTip) {
    classCounterTip.textContent = game.getClassCounterHint(selectedClassId);
  }
  if (overlayTeamTip) {
    const teamStatus = teamOptions.map((item) => item.name).join(' · ');
    overlayTeamTip.textContent = battleMode === 'duo'
      ? `队伍容量：${teamStatus}（每队最多 2 人）`
      : '乱斗模式下不分队。';
  }
};

const renderRoomLobby = (): void => {
  if (!roomLobbyMeta || !roomLobbySlots) {
    return;
  }

  const lobby = game.getLobbyViewModel();
  if (roomCreateButton) {
    roomCreateButton.textContent = lobby.inRoom ? '复制房间邀请链接' : '创建房间并复制链接';
  }

  if (!lobby.inRoom) {
    roomLobbyMeta.textContent = '尚未创建房间，点击按钮即可开房并复制邀请链接。';
  } else {
    roomLobbyMeta.textContent = `房间 ${lobby.roomId} · ${lobby.isHost ? '你是房主' : '等待房主'} · 已准备 ${lobby.readyCount}/${lobby.playerCount}`;
  }

  roomLobbySlots.innerHTML = lobby.slots
    .map((slot: LobbySlot, index: number) => {
      const occupied = Boolean(slot.playerId);
      const roleLine = occupied
        ? `${slot.className} · ${slot.ready ? '已准备' : '未准备'}`
        : lobby.mode === 'duo'
          ? `空位（${slot.teamId === 'blue' ? '青岚队' : '赤焰队'}）`
          : '空位（点击创建邀请后等待加入）';
      const titleLine = occupied ? `${slot.name}${slot.isSelf ? '（你）' : ''}` : `空位 ${index + 1}`;
      const hostTag = slot.isHost ? '<em class="room-slot-host">HOST</em>' : '';
      return `<button type="button" class="room-slot ${occupied ? 'occupied' : 'empty'} team-${slot.teamId}" data-team="${slot.teamId}" data-empty="${occupied ? '0' : '1'}">
        <span class="room-slot-index">${index + 1}</span>
        <strong>${titleLine}</strong>
        <span>${roleLine}</span>
        ${hostTag}
      </button>`;
    })
    .join('');
};

updateCounterTip();
renderRoomLobby();

for (const select of classSelects) {
  select.addEventListener('change', () => {
    game.setSelectedClass(select.value);
    updateCounterTip();
  });
}

for (const select of modeSelects) {
  select.addEventListener('change', () => {
    game.setBattleMode(select.value);
    updateCounterTip();
  });
}

for (const select of teamSelects) {
  select.addEventListener('change', () => {
    game.setPreferredTeam(select.value);
    updateCounterTip();
  });
}

const updateCampaignControlsVisibility = (): void => {
  if (saveButton) {
    saveButton.style.display = game.shouldShowSaveButton() ? '' : 'none';
  }
};

window.addEventListener('horse-game-config-change', () => {
  updateCounterTip();
  renderRoomLobby();
  updateCampaignControlsVisibility();
});

window.addEventListener('horse-game-overlay-update', () => {
  updateCampaignControlsVisibility();
});

updateCampaignControlsVisibility();

roomLobbySlots?.addEventListener('click', (event) => {
  const target = event.target as HTMLElement;
  const button = target.closest<HTMLButtonElement>('.room-slot');
  if (!button || button.dataset.empty !== '1') {
    return;
  }

  if (game.getBattleMode() !== 'duo') {
    return;
  }

  const teamId = button.dataset.team;
  if (teamId === 'blue' || teamId === 'red') {
    game.setPreferredTeam(teamId);
    renderRoomLobby();
  }
});

saveButton?.addEventListener('click', () => {
  game.saveProgressManual();
});

loadButton?.addEventListener('click', () => {
  game.loadProgressManual();
});

startLevelButton?.addEventListener('click', () => {
  const levelIndex = Number(levelSelect?.value ?? 0);
  game.startFromLevel(levelIndex);
});

shareButton?.addEventListener('click', async () => {
  await game.createRoomAndCopyInviteLink();
  renderRoomLobby();
});

roomCreateButton?.addEventListener('click', async () => {
  await game.createRoomAndCopyInviteLink();
  renderRoomLobby();
});

pauseButton?.addEventListener('click', () => {
  game.togglePauseMenu();
});

exitButton?.addEventListener('click', () => {
  game.exitToMenu();
});

window.addEventListener('horse-game-pause-change', (event) => {
  if (!pauseButton) {
    return;
  }
  const detail = (event as CustomEvent<{ paused?: boolean; state?: string }>).detail;
  const isRunning = detail?.state === 'running';
  const paused = Boolean(detail?.paused);
  pauseButton.textContent = isRunning && paused ? '继续（ESC）' : '暂停（ESC）';
});

let adminWindow: Window | null = null;
const launchButton = document.querySelector<HTMLButtonElement>('#admin-launch');

launchButton?.addEventListener('click', () => {
  if (adminWindow && !adminWindow.closed) {
    adminWindow.focus();
    return;
  }

  adminWindow = window.open('/admin.html', 'horse-festival-admin', 'popup=yes,width=1220,height=880');
  if (!adminWindow) {
    window.alert('弹窗被浏览器拦截了，请允许本站弹窗后重试。');
  }
});

window.addEventListener('storage', (event) => {
  if (event.key !== RUNTIME_CONFIG_STORAGE_KEY) {
    return;
  }
  game.setRuntimeConfig(loadRuntimeConfig(), true);
  refreshLevelOptions();
});

// 1. 移动端摇杆实现
const touchZone = document.querySelector<HTMLElement>('#touch-zone');
const touchStick = document.querySelector<HTMLElement>('#touch-stick');
if (touchZone && touchStick) {
  let active = false;
  let startX = 0;
  let startY = 0;
  const maxRadius = 60;

  const handleTouch = (e: TouchEvent | MouseEvent) => {
    if (!active) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    let dx = clientX - startX;
    let dy = clientY - startY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > maxRadius) {
      dx *= maxRadius / dist;
      dy *= maxRadius / dist;
    }

    touchStick.style.transform = `translate(${dx}px, ${dy}px)`;
    game.setTouchMovement(dx / maxRadius, dy / maxRadius);
  };

  const start = (e: TouchEvent | MouseEvent) => {
    active = true;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    startX = clientX;
    startY = clientY;
    e.preventDefault();
  };

  const end = () => {
    active = false;
    touchStick.style.transform = '';
    game.setTouchMovement(0, 0);
  };

  touchZone.addEventListener('touchstart', start, { passive: false });
  touchZone.addEventListener('touchmove', handleTouch, { passive: false });
  touchZone.addEventListener('touchend', end);
}

// 2. 技能按钮点击实现
const skillChips = document.querySelectorAll<HTMLElement>('.skill-chip');
skillChips.forEach(chip => {
  chip.addEventListener('click', () => {
    const keySpan = chip.querySelector('span');
    if (!keySpan) return;
    const keyText = keySpan.textContent?.trim();
    let keyMapping: string | null = null;

    if (keyText === '鼠标左键') game.triggerPrimaryAttack(true);
    else if (keyText === '1') keyMapping = 'Digit1';
    else if (keyText === '2') keyMapping = 'Digit2';
    else if (keyText === '3') keyMapping = 'Digit3';
    else if (keyText === 'R') keyMapping = 'KeyR';
    else if (keyText === 'B') keyMapping = 'KeyB';
    else if (['4', '5', '6', '7'].includes(keyText || '')) keyMapping = `Digit${keyText}`;

    if (keyMapping) {
      game.triggerSkill(keyMapping);
    }
  });
});

// 3. 房主权限与大厅可见性维护
const updateUIState = () => {
  const isHost = game.isRoomHost();
  const campaignControls = document.querySelector('.campaign-controls') as HTMLElement;
  if (campaignControls) {
    campaignControls.style.display = isHost ? 'block' : 'none';
  }

  // 确保大厅层级在配置时是高的
  const rightHud = document.querySelector('.hud-right') as HTMLElement;
  if (rightHud) {
    // 如果在菜单状态，层级调高
    rightHud.style.zIndex = '25';
  }
};

window.addEventListener('horse-game-config-change', updateUIState);
updateUIState();
