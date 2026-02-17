export type SpecialRule = 'tutorial' | 'slippery' | 'rune' | 'gamble' | 'boss';

export interface LevelPalette {
  ground: string;
  fog: string;
  ambient: string;
  directional: string;
  accent: string;
}

export interface LevelConfig {
  id: number;
  name: string;
  subtitle: string;
  mapSize: number;
  timeLimit: number;
  targetLoot: number;
  initialEnemies: number;
  maxEnemies: number;
  spawnEvery: number;
  enemyHpScale: number;
  enemyDamageScale: number;
  extractionWindowCount: number;
  extractionWindowDuration: number;
  obstacleCount: number;
  specialRule: SpecialRule;
  palette: LevelPalette;
}

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: '灯市初乱',
    subtitle: '在年灯市里完成第一场搜打撤。',
    mapSize: 74,
    timeLimit: 270,
    targetLoot: 5,
    initialEnemies: 6,
    maxEnemies: 13,
    spawnEvery: 7.6,
    enemyHpScale: 1,
    enemyDamageScale: 1,
    extractionWindowCount: 3,
    extractionWindowDuration: 34,
    obstacleCount: 18,
    specialRule: 'tutorial',
    palette: {
      ground: '#8b0000',
      fog: '#420d09',
      ambient: '#fff8dc',
      directional: '#ffd700',
      accent: '#fcc201'
    }
  },
  {
    id: 2,
    name: '雪桥追缉',
    subtitle: '冰桥滑移会放大你的每一次失误。',
    mapSize: 86,
    timeLimit: 290,
    targetLoot: 6,
    initialEnemies: 8,
    maxEnemies: 16,
    spawnEvery: 7.1,
    enemyHpScale: 1.2,
    enemyDamageScale: 1.12,
    extractionWindowCount: 3,
    extractionWindowDuration: 30,
    obstacleCount: 24,
    specialRule: 'slippery',
    palette: {
      ground: '#1e3d4d',
      fog: '#0a1d26',
      ambient: '#e0f7ff',
      directional: '#ffffff',
      accent: '#ffd700'
    }
  },
  {
    id: 3,
    name: '春台迷阵',
    subtitle: '先激活三座春联符柱，撤离信标才会响应。',
    mapSize: 98,
    timeLimit: 310,
    targetLoot: 7,
    initialEnemies: 9,
    maxEnemies: 18,
    spawnEvery: 6.5,
    enemyHpScale: 1.35,
    enemyDamageScale: 1.2,
    extractionWindowCount: 3,
    extractionWindowDuration: 28,
    obstacleCount: 30,
    specialRule: 'rune',
    palette: {
      ground: '#5c4033',
      fog: '#2a1b12',
      ambient: '#fff5e6',
      directional: '#ffe0b2',
      accent: '#ffd700'
    }
  },
  {
    id: 4,
    name: '年兽赌坊',
    subtitle: '每隔片刻都会触发一次随机赌局事件。',
    mapSize: 110,
    timeLimit: 325,
    targetLoot: 8,
    initialEnemies: 11,
    maxEnemies: 21,
    spawnEvery: 5.9,
    enemyHpScale: 1.5,
    enemyDamageScale: 1.26,
    extractionWindowCount: 3,
    extractionWindowDuration: 25,
    obstacleCount: 36,
    specialRule: 'gamble',
    palette: {
      ground: '#7b1113',
      fog: '#3d0a0b',
      ambient: '#ffedcc',
      directional: '#ffcc80',
      accent: '#ffd700'
    }
  },
  {
    id: 5,
    name: '天马城门',
    subtitle: '击败赤霄年兽·马相，带核心突围。',
    mapSize: 120,
    timeLimit: 340,
    targetLoot: 9,
    initialEnemies: 12,
    maxEnemies: 24,
    spawnEvery: 5.4,
    enemyHpScale: 1.7,
    enemyDamageScale: 1.34,
    extractionWindowCount: 3,
    extractionWindowDuration: 22,
    obstacleCount: 42,
    specialRule: 'boss',
    palette: {
      ground: '#b30000',
      fog: '#4d0000',
      ambient: '#fff0e6',
      directional: '#ffaa80',
      accent: '#ffd700'
    }
  }
];

export const MEME_LINES: string[] = [
  '开局就喊一句：我踏马射击，先礼后兵！',
  '马蹄一响，福气登场，今天这局有说法。',
  '你这走位像舞龙灯，敌人根本摸不到边。',
  '别贪箱子贪到过年，撤离窗可不等人。',
  '弹幕一致评价：这匹马，跑得比梗还快。',
  '年气见底还敢冲，属于马上加班型选手。',
  '你这一枪，像给年兽发了压岁钱警告。',
  '庙会播报：今日最会整活的人类已出现。',
  '红温警报：再不撤就要被年兽包饺子。',
  '马上有分、马上有盾、马上有节目效果。',
  '马年限定提醒：稳住不慌，福运自来。',
  '这波节奏拿捏住了，属于天马行空指挥官。',
  '你把战场打成了春晚分会场。',
  '别问，问就是：我踏马又赢麻了。',
  '爆竹一响黄金万两，敌人一响原地投降。',
  '你的操作，够写进马年兵法了。'
];

export const EVENT_MEMES = {
  loot: [
    '福袋到手，马上有财！',
    '这一箱开得像开盲盒：全是惊喜。',
    '你这搜刮速度，财神都得给你点赞。',
    '战利品到账，马年运势 +88。'
  ],
  kill: [
    '年兽爪牙已清场，马上转点！',
    '我踏马射击命中，节目效果拉满。',
    '一枪封喉，这马蹄声真有压迫感。',
    '干净利落，像提前彩排过春晚。'
  ],
  hurt: [
    '血线危险，先别硬踏，稳住节奏。',
    '被年兽反咬一口，建议立刻拉扯。',
    '这波有点上头，先马上有盾。',
    '红温警报：活着过年，比输出重要。'
  ],
  extract: [
    '撤离读条中：稳住，这波马上回家过年。',
    '门开了，脚别停，马不停蹄冲出去！',
    '全城围观：这次能不能满载拜年？',
    '就差几秒，守住就是压岁钱自由。'
  ],
  boss: [
    '赤霄马魇震场，终局硬仗来了。',
    'Boss 血条亮相：马年总决赛开始！',
    '城门火起，别怂，正面踏过去。',
    '压轴大戏开打，稳住就是封神。'
  ]
};
