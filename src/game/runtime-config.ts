import { LEVELS, LevelConfig, SpecialRule } from './data';

export type SkillType = 'dash' | 'lantern' | 'shield' | 'nova';
export type EnemyBehavior = 'raider' | 'lancer' | 'chanter' | 'warden' | 'bombardier' | 'boss';

export interface SkillConfig {
  id: 'skill-1' | 'skill-2' | 'skill-3';
  key: 'Digit1' | 'Digit2' | 'Digit3';
  name: string;
  description: string;
  type: SkillType;
  cooldown: number;
  qiCost: number;
  power: number;
  duration: number;
}

export interface ModelConfig {
  playerModelDataUrl?: string;
  enemyModelDataUrl?: string;
  bossModelDataUrl?: string;
}

export interface EnemyTypeConfig {
  id: string;
  name: string;
  behavior: EnemyBehavior;
  hp: number;
  speed: number;
  damage: number;
  attackRange: number;
  attackCooldown: number;
  skillCooldown: number;
  scoreReward: number;
  cultivationReward: number;
  spawnWeights: [number, number, number, number, number];
  modelDataUrl?: string;
}

export interface RuntimeConfig {
  levels: LevelConfig[];
  skills: SkillConfig[];
  models: ModelConfig;
  enemyTypes: EnemyTypeConfig[];
}

export const RUNTIME_CONFIG_STORAGE_KEY = 'horse-festival-runtime-config-v2';

const SPECIAL_RULES: SpecialRule[] = ['tutorial', 'slippery', 'rune', 'gamble', 'boss'];
const ENEMY_BEHAVIORS: EnemyBehavior[] = ['raider', 'lancer', 'chanter', 'warden', 'bombardier', 'boss'];

const DEFAULT_SKILLS: SkillConfig[] = [
  {
    id: 'skill-1',
    key: 'Digit1',
    name: '踏火马闪',
    description: '向目标方向踏马突进，短时间免伤。',
    type: 'dash',
    cooldown: 2.8,
    qiCost: 18,
    power: 4.6,
    duration: 0.25
  },
  {
    id: 'skill-2',
    key: 'Digit2',
    name: '灯马困阵',
    description: '脚下展开年灯法阵，减速冲锋年兽。',
    type: 'lantern',
    cooldown: 8,
    qiCost: 24,
    power: 6,
    duration: 4
  },
  {
    id: 'skill-3',
    key: 'Digit3',
    name: '马上有盾',
    description: '获得护盾并触发短暂反制窗口。',
    type: 'shield',
    cooldown: 9,
    qiCost: 20,
    power: 40,
    duration: 2.5
  }
];

const DEFAULT_ENEMY_TYPES: EnemyTypeConfig[] = [
  {
    id: 'raider',
    name: '爆竹马匪',
    behavior: 'raider',
    hp: 88,
    speed: 3.2,
    damage: 11,
    attackRange: 1.35,
    attackCooldown: 1.05,
    skillCooldown: 10,
    scoreReward: 60,
    cultivationReward: 14,
    spawnWeights: [0.8, 0.56, 0.42, 0.34, 0.24]
  },
  {
    id: 'lancer',
    name: '赤鬃冲锋手',
    behavior: 'lancer',
    hp: 96,
    speed: 3.9,
    damage: 13,
    attackRange: 1.55,
    attackCooldown: 0.95,
    skillCooldown: 6.2,
    scoreReward: 64,
    cultivationReward: 15,
    spawnWeights: [0.2, 0.28, 0.28, 0.24, 0.22]
  },
  {
    id: 'chanter',
    name: '锣鼓咒师',
    behavior: 'chanter',
    hp: 82,
    speed: 2.8,
    damage: 10,
    attackRange: 3.6,
    attackCooldown: 1.75,
    skillCooldown: 5.4,
    scoreReward: 62,
    cultivationReward: 14,
    spawnWeights: [0, 0.16, 0.18, 0.18, 0.2]
  },
  {
    id: 'warden',
    name: '灯塔卫将',
    behavior: 'warden',
    hp: 124,
    speed: 2.45,
    damage: 14,
    attackRange: 1.85,
    attackCooldown: 1.45,
    skillCooldown: 6.4,
    scoreReward: 70,
    cultivationReward: 20,
    spawnWeights: [0, 0, 0.12, 0.16, 0.18]
  },
  {
    id: 'bombardier',
    name: '火树投爆手',
    behavior: 'bombardier',
    hp: 86,
    speed: 2.9,
    damage: 11,
    attackRange: 3.8,
    attackCooldown: 1.65,
    skillCooldown: 4.9,
    scoreReward: 70,
    cultivationReward: 20,
    spawnWeights: [0, 0, 0, 0.08, 0.16]
  },
  {
    id: 'boss',
    name: '赤霄马魇·年将',
    behavior: 'boss',
    hp: 900,
    speed: 4.2,
    damage: 22,
    attackRange: 2.1,
    attackCooldown: 0.72,
    skillCooldown: 4.8,
    scoreReward: 1000,
    cultivationReward: 110,
    spawnWeights: [0, 0, 0, 0, 0]
  }
];

export const cloneLevel = (level: LevelConfig): LevelConfig => ({
  ...level,
  palette: { ...level.palette }
});

const cloneSkill = (skill: SkillConfig): SkillConfig => ({ ...skill });
const cloneEnemyType = (enemyType: EnemyTypeConfig): EnemyTypeConfig => ({
  ...enemyType,
  spawnWeights: [...enemyType.spawnWeights] as [number, number, number, number, number]
});

export const getDefaultRuntimeConfig = (): RuntimeConfig => ({
  levels: LEVELS.map(cloneLevel),
  skills: DEFAULT_SKILLS.map(cloneSkill),
  models: {},
  enemyTypes: DEFAULT_ENEMY_TYPES.map(cloneEnemyType)
});

const toNumber = (value: unknown, fallback: number, min: number, max: number): number => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, numeric));
};

const toString = (value: unknown, fallback: string): string => {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  return fallback;
};

const toSpecialRule = (value: unknown, fallback: SpecialRule): SpecialRule => {
  if (typeof value === 'string' && SPECIAL_RULES.includes(value as SpecialRule)) {
    return value as SpecialRule;
  }
  return fallback;
};

const toEnemyBehavior = (value: unknown, fallback: EnemyBehavior): EnemyBehavior => {
  if (typeof value === 'string' && ENEMY_BEHAVIORS.includes(value as EnemyBehavior)) {
    return value as EnemyBehavior;
  }
  return fallback;
};

const normalizeLevel = (raw: Partial<LevelConfig>, fallback: LevelConfig, index: number): LevelConfig => {
  return {
    id: index + 1,
    name: toString(raw.name, fallback.name),
    subtitle: toString(raw.subtitle, fallback.subtitle),
    mapSize: toNumber(raw.mapSize, fallback.mapSize, 36, 120),
    timeLimit: toNumber(raw.timeLimit, fallback.timeLimit, 90, 600),
    targetLoot: Math.round(toNumber(raw.targetLoot, fallback.targetLoot, 1, 30)),
    initialEnemies: Math.round(toNumber(raw.initialEnemies, fallback.initialEnemies, 1, 40)),
    maxEnemies: Math.round(toNumber(raw.maxEnemies, fallback.maxEnemies, 3, 80)),
    spawnEvery: toNumber(raw.spawnEvery, fallback.spawnEvery, 1.2, 20),
    enemyHpScale: toNumber(raw.enemyHpScale, fallback.enemyHpScale, 0.4, 8),
    enemyDamageScale: toNumber(raw.enemyDamageScale, fallback.enemyDamageScale, 0.4, 8),
    extractionWindowCount: Math.round(toNumber(raw.extractionWindowCount, fallback.extractionWindowCount, 1, 8)),
    extractionWindowDuration: toNumber(raw.extractionWindowDuration, fallback.extractionWindowDuration, 8, 120),
    obstacleCount: Math.round(toNumber(raw.obstacleCount, fallback.obstacleCount, 0, 80)),
    specialRule: toSpecialRule(raw.specialRule, fallback.specialRule),
    palette: {
      ground: toString(raw.palette?.ground, fallback.palette.ground),
      fog: toString(raw.palette?.fog, fallback.palette.fog),
      ambient: toString(raw.palette?.ambient, fallback.palette.ambient),
      directional: toString(raw.palette?.directional, fallback.palette.directional),
      accent: toString(raw.palette?.accent, fallback.palette.accent)
    }
  };
};

const normalizeSkill = (raw: Partial<SkillConfig>, fallback: SkillConfig): SkillConfig => {
  const type = raw.type;
  const normalizedType: SkillType =
    type === 'dash' || type === 'lantern' || type === 'shield' || type === 'nova' ? type : fallback.type;

  return {
    id: fallback.id,
    key: fallback.key,
    name: toString(raw.name, fallback.name),
    description: toString(raw.description, fallback.description),
    type: normalizedType,
    cooldown: toNumber(raw.cooldown, fallback.cooldown, 0.5, 60),
    qiCost: toNumber(raw.qiCost, fallback.qiCost, 0, 100),
    power: toNumber(raw.power, fallback.power, 0, 500),
    duration: toNumber(raw.duration, fallback.duration, 0, 60)
  };
};

const normalizeSpawnWeights = (
  raw: unknown,
  fallback: [number, number, number, number, number]
): [number, number, number, number, number] => {
  const arr = Array.isArray(raw) ? raw : fallback;
  return [
    toNumber(arr[0], fallback[0], 0, 10),
    toNumber(arr[1], fallback[1], 0, 10),
    toNumber(arr[2], fallback[2], 0, 10),
    toNumber(arr[3], fallback[3], 0, 10),
    toNumber(arr[4], fallback[4], 0, 10)
  ];
};

const normalizeEnemyType = (raw: Partial<EnemyTypeConfig>, fallback: EnemyTypeConfig, index: number): EnemyTypeConfig => {
  const normalizedId = toString(raw.id, fallback.id || `enemy-${index + 1}`)
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-_]/g, '');

  return {
    id: normalizedId.length > 0 ? normalizedId : fallback.id,
    name: toString(raw.name, fallback.name),
    behavior: toEnemyBehavior(raw.behavior, fallback.behavior),
    hp: toNumber(raw.hp, fallback.hp, 10, 5000),
    speed: toNumber(raw.speed, fallback.speed, 0.2, 20),
    damage: toNumber(raw.damage, fallback.damage, 1, 500),
    attackRange: toNumber(raw.attackRange, fallback.attackRange, 0.4, 20),
    attackCooldown: toNumber(raw.attackCooldown, fallback.attackCooldown, 0.2, 20),
    skillCooldown: toNumber(raw.skillCooldown, fallback.skillCooldown, 0.2, 40),
    scoreReward: Math.round(toNumber(raw.scoreReward, fallback.scoreReward, 1, 5000)),
    cultivationReward: Math.round(toNumber(raw.cultivationReward, fallback.cultivationReward, 0, 1000)),
    spawnWeights: normalizeSpawnWeights(raw.spawnWeights, fallback.spawnWeights),
    modelDataUrl: typeof raw.modelDataUrl === 'string' && raw.modelDataUrl.length > 0 ? raw.modelDataUrl : undefined
  };
};

export const normalizeRuntimeConfig = (raw: Partial<RuntimeConfig>): RuntimeConfig => {
  const defaults = getDefaultRuntimeConfig();

  const rawLevels = Array.isArray(raw.levels) && raw.levels.length > 0 ? raw.levels : defaults.levels;
  const levels = rawLevels.map((level, index) => {
    const fallback = defaults.levels[index] ?? defaults.levels[defaults.levels.length - 1];
    return normalizeLevel(level, fallback, index);
  });

  const rawSkills = Array.isArray(raw.skills) ? raw.skills : [];
  const skills = defaults.skills.map((skill, index) => normalizeSkill(rawSkills[index] ?? {}, skill));

  const models = {
    playerModelDataUrl: typeof raw.models?.playerModelDataUrl === 'string' ? raw.models.playerModelDataUrl : undefined,
    enemyModelDataUrl: typeof raw.models?.enemyModelDataUrl === 'string' ? raw.models.enemyModelDataUrl : undefined,
    bossModelDataUrl: typeof raw.models?.bossModelDataUrl === 'string' ? raw.models.bossModelDataUrl : undefined
  };

  const rawEnemyTypes = Array.isArray(raw.enemyTypes) && raw.enemyTypes.length > 0 ? raw.enemyTypes : defaults.enemyTypes;
  const usedIds = new Set<string>();
  const enemyTypes = rawEnemyTypes.map((enemyType, index) => {
    const fallback = defaults.enemyTypes[index] ?? defaults.enemyTypes[defaults.enemyTypes.length - 1];
    const normalized = normalizeEnemyType(enemyType, fallback, index);

    let uniqueId = normalized.id;
    if (!uniqueId) {
      uniqueId = `enemy-${index + 1}`;
    }
    if (usedIds.has(uniqueId)) {
      uniqueId = `${uniqueId}-${index + 1}`;
    }
    usedIds.add(uniqueId);
    normalized.id = uniqueId;

    return normalized;
  });

  if (!enemyTypes.some((item) => item.behavior === 'boss')) {
    const fallbackBoss = defaults.enemyTypes.find((item) => item.behavior === 'boss');
    if (fallbackBoss) {
      enemyTypes.push(cloneEnemyType(fallbackBoss));
    }
  }

  if (!enemyTypes.some((item) => item.behavior !== 'boss')) {
    const fallbackEnemy = defaults.enemyTypes.find((item) => item.behavior !== 'boss');
    if (fallbackEnemy) {
      const cloned = cloneEnemyType(fallbackEnemy);
      cloned.id = `${cloned.id}-alt`;
      enemyTypes.push(cloned);
    }
  }

  return { levels, skills, models, enemyTypes };
};

export const loadRuntimeConfig = (): RuntimeConfig => {
  const fallback = getDefaultRuntimeConfig();

  try {
    const rawText = localStorage.getItem(RUNTIME_CONFIG_STORAGE_KEY);
    if (!rawText) {
      return fallback;
    }

    const parsed = JSON.parse(rawText) as Partial<RuntimeConfig>;
    return normalizeRuntimeConfig(parsed);
  } catch {
    return fallback;
  }
};

export const saveRuntimeConfig = (config: RuntimeConfig): void => {
  const normalized = normalizeRuntimeConfig(config);
  localStorage.setItem(RUNTIME_CONFIG_STORAGE_KEY, JSON.stringify(normalized));
};

export const resetRuntimeConfig = (): RuntimeConfig => {
  const defaults = getDefaultRuntimeConfig();
  localStorage.setItem(RUNTIME_CONFIG_STORAGE_KEY, JSON.stringify(defaults));
  return defaults;
};
