import { LevelConfig, SpecialRule } from '../game/data';
import {
  EnemyBehavior,
  EnemyTypeConfig,
  RuntimeConfig,
  normalizeRuntimeConfig,
  resetRuntimeConfig,
  saveRuntimeConfig
} from '../game/runtime-config';

type ModelKey = 'playerModelDataUrl' | 'enemyModelDataUrl' | 'bossModelDataUrl';

interface AdminPanelOptions {
  initialConfig: RuntimeConfig;
  onApply: (config: RuntimeConfig) => void;
  onPauseToggle: (paused: boolean) => void;
}

const SPECIAL_RULES: SpecialRule[] = ['tutorial', 'slippery', 'rune', 'gamble', 'boss'];
const ENEMY_BEHAVIORS: EnemyBehavior[] = ['raider', 'lancer', 'chanter', 'warden', 'bombardier', 'boss'];

const deepClone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const toNumber = (value: string, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export class AdminPanel {
  private readonly root: HTMLElement;
  private readonly panel: HTMLElement;
  private readonly toggleButton: HTMLButtonElement;
  private readonly closeButton: HTMLButtonElement;
  private readonly applyButton: HTMLButtonElement;
  private readonly resetButton: HTMLButtonElement;
  private readonly exportButton: HTMLButtonElement;
  private readonly importButton: HTMLButtonElement;
  private readonly importInput: HTMLInputElement;
  private readonly addLevelButton: HTMLButtonElement;
  private readonly addEnemyTypeButton: HTMLButtonElement;

  private readonly modelInputs: Record<ModelKey, HTMLInputElement>;
  private readonly modelBadges: Record<ModelKey, HTMLElement>;

  private readonly skillRoot: HTMLElement;
  private readonly enemyTypeList: HTMLElement;
  private readonly levelList: HTMLElement;

  private config: RuntimeConfig;

  private readonly onApply: (config: RuntimeConfig) => void;
  private readonly onPauseToggle: (paused: boolean) => void;

  public constructor(options: AdminPanelOptions) {
    this.config = normalizeRuntimeConfig(deepClone(options.initialConfig));
    this.onApply = options.onApply;
    this.onPauseToggle = options.onPauseToggle;

    this.root = this.getNode<HTMLElement>('#admin-shell');
    this.panel = this.getNode<HTMLElement>('#admin-panel');
    this.toggleButton = this.getNode<HTMLButtonElement>('#admin-toggle');
    this.closeButton = this.getNode<HTMLButtonElement>('#admin-close');
    this.applyButton = this.getNode<HTMLButtonElement>('#admin-apply');
    this.resetButton = this.getNode<HTMLButtonElement>('#admin-reset');
    this.exportButton = this.getNode<HTMLButtonElement>('#admin-export');
    this.importButton = this.getNode<HTMLButtonElement>('#admin-import');
    this.importInput = this.getNode<HTMLInputElement>('#admin-import-input');
    this.addEnemyTypeButton = this.getNode<HTMLButtonElement>('#enemy-type-add');
    this.addLevelButton = this.getNode<HTMLButtonElement>('#level-add');

    this.modelInputs = {
      playerModelDataUrl: this.getNode<HTMLInputElement>('#model-player'),
      enemyModelDataUrl: this.getNode<HTMLInputElement>('#model-enemy'),
      bossModelDataUrl: this.getNode<HTMLInputElement>('#model-boss')
    };

    this.modelBadges = {
      playerModelDataUrl: this.getNode('#model-player-status'),
      enemyModelDataUrl: this.getNode('#model-enemy-status'),
      bossModelDataUrl: this.getNode('#model-boss-status')
    };

    this.skillRoot = this.getNode('#skill-editor-list');
    this.enemyTypeList = this.getNode('#enemy-type-editor-list');
    this.levelList = this.getNode('#level-editor-list');

    this.bindEvents();
    this.renderAll();
  }

  public updateConfig(config: RuntimeConfig): void {
    this.config = normalizeRuntimeConfig(deepClone(config));
    this.renderAll();
  }

  private bindEvents(): void {
    this.toggleButton.addEventListener('click', () => {
      const opening = !this.root.classList.contains('open');
      this.root.classList.toggle('open', opening);
      this.onPauseToggle(opening);
    });

    this.closeButton.addEventListener('click', () => {
      this.root.classList.remove('open');
      this.onPauseToggle(false);
    });

    this.applyButton.addEventListener('click', () => {
      this.applyChanges();
    });

    this.resetButton.addEventListener('click', () => {
      const defaults = resetRuntimeConfig();
      this.config = defaults;
      this.renderAll();
      this.onApply(defaults);
    });

    this.exportButton.addEventListener('click', () => {
      this.exportConfig();
    });

    this.importButton.addEventListener('click', () => {
      this.importInput.click();
    });

    this.importInput.addEventListener('change', () => {
      const file = this.importInput.files?.[0];
      if (!file) {
        return;
      }
      this.importConfig(file);
      this.importInput.value = '';
    });

    this.addLevelButton.addEventListener('click', () => {
      const base = this.config.levels[this.config.levels.length - 1];
      const newLevel: LevelConfig = {
        ...deepClone(base),
        id: this.config.levels.length + 1,
        name: `新关卡 ${this.config.levels.length + 1}`,
        subtitle: '通过后台编辑器定义新机制。'
      };
      this.config.levels.push(newLevel);
      this.renderLevels();
    });

    this.addEnemyTypeButton.addEventListener('click', () => {
      const index = this.config.enemyTypes.length + 1;
      const newEnemyType: EnemyTypeConfig = {
        id: `enemy-${index}`,
        name: `新敌人 ${index}`,
        behavior: 'raider',
        hp: 96,
        speed: 3.1,
        damage: 12,
        attackRange: 1.5,
        attackCooldown: 1.1,
        skillCooldown: 6,
        scoreReward: 70,
        cultivationReward: 16,
        spawnWeights: [0.08, 0.12, 0.16, 0.18, 0.2]
      };
      this.config.enemyTypes.push(newEnemyType);
      this.renderEnemyTypes();
    });

    this.bindModelInputs();
  }

  private bindModelInputs(): void {
    const entries = Object.entries(this.modelInputs) as Array<[ModelKey, HTMLInputElement]>;
    for (const [key, input] of entries) {
      input.addEventListener('change', () => {
        const file = input.files?.[0];
        if (!file) {
          return;
        }
        this.readFileAsDataUrl(file).then((dataUrl) => {
          this.config.models[key] = dataUrl;
          this.updateModelStatus();
        });
      });
    }

    this.getNode<HTMLButtonElement>('#model-player-clear').addEventListener('click', () => {
      this.clearModel('playerModelDataUrl');
    });
    this.getNode<HTMLButtonElement>('#model-enemy-clear').addEventListener('click', () => {
      this.clearModel('enemyModelDataUrl');
    });
    this.getNode<HTMLButtonElement>('#model-boss-clear').addEventListener('click', () => {
      this.clearModel('bossModelDataUrl');
    });
  }

  private renderEnemyTypes(): void {
    this.enemyTypeList.innerHTML = this.config.enemyTypes
      .map((enemyType, index) => {
        const behaviorOptions = ENEMY_BEHAVIORS.map(
          (behavior) =>
            `<option value="${behavior}" ${enemyType.behavior === behavior ? 'selected' : ''}>${this.behaviorLabel(behavior)}</option>`
        ).join('');

        const spawnWeightInputs = enemyType.spawnWeights
          .map(
            (weight, levelIndex) =>
              `<label>L${levelIndex + 1}<input data-field="spawnWeight-${levelIndex}" type="number" min="0" step="0.01" value="${weight}" /></label>`
          )
          .join('');

        const modelStatus = enemyType.modelDataUrl ? '已上传专属模型' : '使用通用敌人模型';
        const modelStatusClass = enemyType.modelDataUrl ? 'enemy-model-status ok' : 'enemy-model-status';

        return `
          <div class="admin-enemy-card" data-enemy-index="${index}">
            <div class="admin-level-head">
              <h4>敌人 ${index + 1}</h4>
              <button class="danger" data-remove-enemy="${index}" ${this.config.enemyTypes.length <= 2 ? 'disabled' : ''}>删除</button>
            </div>

            <div class="admin-grid-2">
              <label>ID <input data-field="id" type="text" value="${enemyType.id}" /></label>
              <label>名称 <input data-field="name" type="text" value="${enemyType.name}" /></label>
            </div>

            <label>行为
              <select data-field="behavior">
                ${behaviorOptions}
              </select>
            </label>

            <div class="admin-grid-3">
              <label>血量 <input data-field="hp" type="number" min="1" value="${enemyType.hp}" /></label>
              <label>速度 <input data-field="speed" type="number" min="0.1" step="0.1" value="${enemyType.speed}" /></label>
              <label>伤害 <input data-field="damage" type="number" min="1" value="${enemyType.damage}" /></label>
              <label>攻击距离 <input data-field="attackRange" type="number" min="0.1" step="0.1" value="${enemyType.attackRange}" /></label>
              <label>普攻冷却(s) <input data-field="attackCooldown" type="number" min="0.1" step="0.1" value="${enemyType.attackCooldown}" /></label>
              <label>技能冷却(s) <input data-field="skillCooldown" type="number" min="0.1" step="0.1" value="${enemyType.skillCooldown}" /></label>
              <label>击杀得分 <input data-field="scoreReward" type="number" min="1" step="1" value="${enemyType.scoreReward}" /></label>
              <label>修行奖励 <input data-field="cultivationReward" type="number" min="0" step="1" value="${enemyType.cultivationReward}" /></label>
            </div>

            <p class="admin-hint">各关刷出权重（0 表示该关不刷）</p>
            <div class="admin-grid-5">
              ${spawnWeightInputs}
            </div>

            <div class="admin-model-row admin-model-row-inline">
              <label>专属模型<input data-model-upload-index="${index}" type="file" accept=".glb,.gltf" /></label>
              <span class="${modelStatusClass}" data-model-status-index="${index}">${modelStatus}</span>
              <button data-model-clear-index="${index}" class="ghost" type="button">清空</button>
            </div>
          </div>
        `;
      })
      .join('');

    const removeButtons = this.enemyTypeList.querySelectorAll<HTMLButtonElement>('button[data-remove-enemy]');
    removeButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const index = Number(button.dataset.removeEnemy);
        if (!Number.isFinite(index)) {
          return;
        }

        this.config.enemyTypes.splice(index, 1);
        this.renderEnemyTypes();
      });
    });

    const modelInputs = this.enemyTypeList.querySelectorAll<HTMLInputElement>('input[data-model-upload-index]');
    modelInputs.forEach((input) => {
      input.addEventListener('change', () => {
        const index = Number(input.dataset.modelUploadIndex);
        const file = input.files?.[0];
        if (!Number.isFinite(index) || !file || !this.config.enemyTypes[index]) {
          return;
        }

        this.readFileAsDataUrl(file).then((dataUrl) => {
          this.config.enemyTypes[index].modelDataUrl = dataUrl;
          const status = this.enemyTypeList.querySelector<HTMLElement>(`[data-model-status-index="${index}"]`);
          if (status) {
            status.textContent = '已上传专属模型';
            status.classList.add('ok');
          }
        });
      });
    });

    const clearButtons = this.enemyTypeList.querySelectorAll<HTMLButtonElement>('button[data-model-clear-index]');
    clearButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const index = Number(button.dataset.modelClearIndex);
        if (!Number.isFinite(index) || !this.config.enemyTypes[index]) {
          return;
        }

        delete this.config.enemyTypes[index].modelDataUrl;
        const status = this.enemyTypeList.querySelector<HTMLElement>(`[data-model-status-index="${index}"]`);
        if (status) {
          status.textContent = '使用通用敌人模型';
          status.classList.remove('ok');
        }
      });
    });
  }

  private clearModel(key: ModelKey): void {
    delete this.config.models[key];
    this.modelInputs[key].value = '';
    this.updateModelStatus();
  }

  private renderAll(): void {
    this.renderSkills();
    this.renderEnemyTypes();
    this.renderLevels();
    this.updateModelStatus();
  }

  private renderSkills(): void {
    this.skillRoot.innerHTML = this.config.skills
      .map(
        (skill, index) => `
          <div class="admin-skill-card" data-skill-index="${index}">
            <h4>技能 ${index + 1}（按键 ${skill.key.replace('Digit', '')}）</h4>
            <label>名称 <input data-field="name" type="text" value="${skill.name}" /></label>
            <label>描述 <input data-field="description" type="text" value="${skill.description}" /></label>
            <label>类型
              <select data-field="type">
                <option value="dash" ${skill.type === 'dash' ? 'selected' : ''}>突进</option>
                <option value="lantern" ${skill.type === 'lantern' ? 'selected' : ''}>灯阵</option>
                <option value="shield" ${skill.type === 'shield' ? 'selected' : ''}>护盾</option>
                <option value="nova" ${skill.type === 'nova' ? 'selected' : ''}>爆发</option>
              </select>
            </label>
            <div class="admin-grid-2">
              <label>冷却(s) <input data-field="cooldown" type="number" step="0.1" value="${skill.cooldown}" /></label>
              <label>年气消耗 <input data-field="qiCost" type="number" step="1" value="${skill.qiCost}" /></label>
              <label>强度 <input data-field="power" type="number" step="0.1" value="${skill.power}" /></label>
              <label>持续(s) <input data-field="duration" type="number" step="0.1" value="${skill.duration}" /></label>
            </div>
          </div>
        `
      )
      .join('');
  }

  private renderLevels(): void {
    this.levelList.innerHTML = this.config.levels
      .map(
        (level, index) => `
          <div class="admin-level-card" data-level-index="${index}">
            <div class="admin-level-head">
              <h4>关卡 ${index + 1}</h4>
              <button class="danger" data-remove-level="${index}" ${this.config.levels.length <= 1 ? 'disabled' : ''}>删除</button>
            </div>

            <label>名称 <input data-field="name" type="text" value="${level.name}" /></label>
            <label>副标题 <input data-field="subtitle" type="text" value="${level.subtitle}" /></label>

            <div class="admin-grid-3">
              <label>地图尺寸 <input data-field="mapSize" type="number" value="${level.mapSize}" /></label>
              <label>时间限制 <input data-field="timeLimit" type="number" value="${level.timeLimit}" /></label>
              <label>目标战利品 <input data-field="targetLoot" type="number" value="${level.targetLoot}" /></label>
              <label>初始敌人 <input data-field="initialEnemies" type="number" value="${level.initialEnemies}" /></label>
              <label>最大敌人 <input data-field="maxEnemies" type="number" value="${level.maxEnemies}" /></label>
              <label>刷怪间隔 <input data-field="spawnEvery" type="number" step="0.1" value="${level.spawnEvery}" /></label>
              <label>敌人血量倍率 <input data-field="enemyHpScale" type="number" step="0.1" value="${level.enemyHpScale}" /></label>
              <label>敌人伤害倍率 <input data-field="enemyDamageScale" type="number" step="0.1" value="${level.enemyDamageScale}" /></label>
              <label>障碍数量 <input data-field="obstacleCount" type="number" value="${level.obstacleCount}" /></label>
              <label>撤离窗口数 <input data-field="extractionWindowCount" type="number" value="${level.extractionWindowCount}" /></label>
              <label>窗口时长 <input data-field="extractionWindowDuration" type="number" step="0.1" value="${level.extractionWindowDuration}" /></label>
              <label>规则
                <select data-field="specialRule">
                  <option value="tutorial" ${level.specialRule === 'tutorial' ? 'selected' : ''}>教学</option>
                  <option value="slippery" ${level.specialRule === 'slippery' ? 'selected' : ''}>滑移</option>
                  <option value="rune" ${level.specialRule === 'rune' ? 'selected' : ''}>符柱</option>
                  <option value="gamble" ${level.specialRule === 'gamble' ? 'selected' : ''}>赌坊</option>
                  <option value="boss" ${level.specialRule === 'boss' ? 'selected' : ''}>Boss</option>
                </select>
              </label>
            </div>
          </div>
        `
      )
      .join('');

    const removeButtons = this.levelList.querySelectorAll<HTMLButtonElement>('button[data-remove-level]');
    removeButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const index = Number(button.dataset.removeLevel);
        if (!Number.isFinite(index)) {
          return;
        }

        this.config.levels.splice(index, 1);
        this.config.levels = this.config.levels.map((level, levelIndex) => ({
          ...level,
          id: levelIndex + 1
        }));
        this.renderLevels();
      });
    });
  }

  private updateModelStatus(): void {
    const entries = Object.entries(this.modelBadges) as Array<[ModelKey, HTMLElement]>;
    for (const [key, node] of entries) {
      const hasModel = typeof this.config.models[key] === 'string' && this.config.models[key]?.length;
      node.textContent = hasModel ? '已上传' : '未设置';
      node.classList.toggle('ok', Boolean(hasModel));
    }
  }

  private applyChanges(): void {
    const nextConfig = normalizeRuntimeConfig({
      ...this.config,
      skills: this.collectSkills(),
      levels: this.collectLevels(),
      enemyTypes: this.collectEnemyTypes()
    });

    this.config = nextConfig;
    saveRuntimeConfig(nextConfig);
    this.renderAll();
    this.onApply(nextConfig);
  }

  private collectSkills() {
    const cards = this.skillRoot.querySelectorAll<HTMLElement>('[data-skill-index]');
    return Array.from(cards).map((card, index) => {
      const fallback = this.config.skills[index];
      const getText = (name: string): string =>
        card.querySelector<HTMLInputElement>(`[data-field="${name}"]`)?.value.trim() || '';
      const getNum = (name: string): number =>
        toNumber(card.querySelector<HTMLInputElement>(`[data-field="${name}"]`)?.value ?? '', 0);
      const getType = card.querySelector<HTMLSelectElement>('[data-field="type"]')?.value;

      return {
        ...fallback,
        name: getText('name') || fallback.name,
        description: getText('description') || fallback.description,
        type: getType === 'dash' || getType === 'lantern' || getType === 'shield' || getType === 'nova' ? getType : fallback.type,
        cooldown: getNum('cooldown') || fallback.cooldown,
        qiCost: getNum('qiCost') || fallback.qiCost,
        power: getNum('power') || fallback.power,
        duration: getNum('duration') || fallback.duration
      };
    });
  }

  private collectLevels(): LevelConfig[] {
    const cards = this.levelList.querySelectorAll<HTMLElement>('[data-level-index]');

    return Array.from(cards).map((card, index) => {
      const fallback = this.config.levels[index];
      const getText = (field: string): string =>
        card.querySelector<HTMLInputElement>(`[data-field="${field}"]`)?.value.trim() || '';
      const getNum = (field: string): number =>
        toNumber(card.querySelector<HTMLInputElement>(`[data-field="${field}"]`)?.value ?? '', 0);
      const rule = card.querySelector<HTMLSelectElement>('[data-field="specialRule"]')?.value;

      return {
        ...fallback,
        id: index + 1,
        name: getText('name') || fallback.name,
        subtitle: getText('subtitle') || fallback.subtitle,
        mapSize: getNum('mapSize') || fallback.mapSize,
        timeLimit: getNum('timeLimit') || fallback.timeLimit,
        targetLoot: getNum('targetLoot') || fallback.targetLoot,
        initialEnemies: getNum('initialEnemies') || fallback.initialEnemies,
        maxEnemies: getNum('maxEnemies') || fallback.maxEnemies,
        spawnEvery: getNum('spawnEvery') || fallback.spawnEvery,
        enemyHpScale: getNum('enemyHpScale') || fallback.enemyHpScale,
        enemyDamageScale: getNum('enemyDamageScale') || fallback.enemyDamageScale,
        extractionWindowCount: getNum('extractionWindowCount') || fallback.extractionWindowCount,
        extractionWindowDuration: getNum('extractionWindowDuration') || fallback.extractionWindowDuration,
        obstacleCount: getNum('obstacleCount') || fallback.obstacleCount,
        specialRule: SPECIAL_RULES.includes(rule as SpecialRule) ? (rule as SpecialRule) : fallback.specialRule
      };
    });
  }

  private collectEnemyTypes(): EnemyTypeConfig[] {
    const cards = this.enemyTypeList.querySelectorAll<HTMLElement>('[data-enemy-index]');

    return Array.from(cards).map((card, index) => {
      const fallback = this.config.enemyTypes[index];
      const getText = (field: string): string =>
        card.querySelector<HTMLInputElement>(`[data-field="${field}"]`)?.value.trim() || '';
      const getNum = (field: string): number =>
        toNumber(card.querySelector<HTMLInputElement>(`[data-field="${field}"]`)?.value ?? '', 0);
      const behavior = card.querySelector<HTMLSelectElement>('[data-field="behavior"]')?.value;

      const spawnWeights: [number, number, number, number, number] = [0, 0, 0, 0, 0];
      for (let i = 0; i < 5; i += 1) {
        spawnWeights[i] = Math.max(0, getNum(`spawnWeight-${i}`));
      }

      return {
        ...fallback,
        id: getText('id') || fallback.id,
        name: getText('name') || fallback.name,
        behavior: ENEMY_BEHAVIORS.includes(behavior as EnemyBehavior) ? (behavior as EnemyBehavior) : fallback.behavior,
        hp: getNum('hp') || fallback.hp,
        speed: getNum('speed') || fallback.speed,
        damage: getNum('damage') || fallback.damage,
        attackRange: getNum('attackRange') || fallback.attackRange,
        attackCooldown: getNum('attackCooldown') || fallback.attackCooldown,
        skillCooldown: getNum('skillCooldown') || fallback.skillCooldown,
        scoreReward: getNum('scoreReward') || fallback.scoreReward,
        cultivationReward: getNum('cultivationReward') || fallback.cultivationReward,
        spawnWeights,
        modelDataUrl: fallback.modelDataUrl
      };
    });
  }

  private behaviorLabel(behavior: EnemyBehavior): string {
    switch (behavior) {
      case 'raider':
        return '近战突进 (raider)';
      case 'lancer':
        return '冲锋骑士 (lancer)';
      case 'chanter':
        return '远程术士 (chanter)';
      case 'warden':
        return '护卫压制 (warden)';
      case 'bombardier':
        return '抛射轰炸 (bombardier)';
      case 'boss':
        return 'Boss 终局 (boss)';
      default:
        return behavior;
    }
  }

  private exportConfig(): void {
    const payload = JSON.stringify(this.config, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'horse-festival-runtime-config.json';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private importConfig(file: File): void {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const content = String(reader.result ?? '{}');
        const parsed = JSON.parse(content) as Partial<RuntimeConfig>;
        const normalized = normalizeRuntimeConfig(parsed);
        this.config = normalized;
        saveRuntimeConfig(normalized);
        this.renderAll();
        this.onApply(normalized);
      } catch {
        window.alert('导入失败：JSON 格式不正确。');
      }
    };
    reader.readAsText(file);
  }

  private readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  private getNode<T extends HTMLElement>(selector: string): T {
    const node = document.querySelector<T>(selector);
    if (!node) {
      throw new Error(`Missing admin node: ${selector}`);
    }
    return node;
  }
}
