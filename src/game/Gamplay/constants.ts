import type { EnemyBehavior } from '../runtime-config';

export type TacticalSkillId = 'summon' | 'bomb' | 'volley' | 'pulse';
export type TacticalKey = 'Digit4' | 'Digit5' | 'Digit6' | 'Digit7';

export interface LootQuality {
  tier: number;
  name: string;
  scoreMultiplier: number;
  cultivationBonus: number;
  color: string;
  emissive: string;
}

export const CAMPAIGN_SAVE_STORAGE_KEY = 'horse-festival-campaign-save-v1';

export const TACTICAL_KEYS: TacticalKey[] = ['Digit4', 'Digit5', 'Digit6', 'Digit7'];

export const TACTICAL_SKILLS: Record<
  TacticalSkillId,
  {
    name: string;
    description: string;
    cooldown: number;
  }
> = {
  summon: {
    name: '纸马护卫',
    description: '召唤纸马灵卫自动追击附近敌人。',
    cooldown: 16
  },
  bomb: {
    name: '爆竹地雷',
    description: '放置地雷，2 秒后爆炸清场。',
    cooldown: 10
  },
  volley: {
    name: '万马齐喑',
    description: '短时间追加射弹数量。',
    cooldown: 20
  },
  pulse: {
    name: '回春踏云',
    description: '回血并震退近身敌人。',
    cooldown: 14
  }
};

export const CULTIVATION_STAGES = [
  { rank: '凡人', expToNext: 120, damageBonus: 0, shotBonus: 0 },
  { rank: '炼气', expToNext: 260, damageBonus: 4, shotBonus: 0 },
  { rank: '筑基', expToNext: 460, damageBonus: 9, shotBonus: 1 },
  { rank: '结丹', expToNext: 760, damageBonus: 15, shotBonus: 1 },
  { rank: '元婴', expToNext: 1200, damageBonus: 22, shotBonus: 2 },
  { rank: '化神', expToNext: Number.POSITIVE_INFINITY, damageBonus: 30, shotBonus: 2 }
] as const;

export const ENEMY_NAME_POOL: Record<EnemyBehavior, string[]> = {
  raider: ['爆竹马匪', '灯街蹄兵', '年画突骑'],
  lancer: ['赤鬃冲锋手', '踏焰骑猎', '疾蹄突刺者'],
  chanter: ['锣鼓咒师', '灯谜术士', '烟花驭灵者'],
  warden: ['城门执铎', '灯塔卫将', '金锣都尉'],
  bombardier: ['火树投爆手', '焰丸掷弹兵', '爆竹弩炮骑'],
  boss: ['赤霄马魇·年将']
};

export const LOOT_QUALITIES: LootQuality[] = [
  { tier: 1, name: '粗陶旧匣', scoreMultiplier: 0.72, cultivationBonus: 2, color: '#8f7d6f', emissive: '#5e4d42' },
  { tier: 2, name: '麻纹福袋', scoreMultiplier: 0.86, cultivationBonus: 3, color: '#9f8f7b', emissive: '#65564a' },
  { tier: 3, name: '铜纹锦囊', scoreMultiplier: 1, cultivationBonus: 4, color: '#b29470', emissive: '#7a5c3f' },
  { tier: 4, name: '鎏彩宝匣', scoreMultiplier: 1.16, cultivationBonus: 6, color: '#c9a46f', emissive: '#946b3f' },
  { tier: 5, name: '银纹福箱', scoreMultiplier: 1.34, cultivationBonus: 8, color: '#d1c4b2', emissive: '#948578' },
  { tier: 6, name: '金纹福箱', scoreMultiplier: 1.56, cultivationBonus: 10, color: '#f0d27d', emissive: '#c29144' },
  { tier: 7, name: '玄纹秘匣', scoreMultiplier: 1.9, cultivationBonus: 13, color: '#8e79c7', emissive: '#4a397a' },
  { tier: 8, name: '龙纹珍藏', scoreMultiplier: 2.26, cultivationBonus: 16, color: '#66c1ff', emissive: '#2d6491' },
  { tier: 9, name: '天工圣匣', scoreMultiplier: 2.7, cultivationBonus: 22, color: '#9df7d0', emissive: '#2b916f' },
  { tier: 10, name: '传说·马魂核心', scoreMultiplier: 3.25, cultivationBonus: 30, color: '#ffd9a1', emissive: '#ff8f45' }
];

export const LEVEL_REGION_THEMES: Array<[string, string, string, string, string]> = [
  ['东灯市集', '北鼓巷', '西火工坊', '南守备台', '天灯禁苑'],
  ['冰桥东渡', '雪狮营地', '寒铁长街', '雾灯码头', '霜纹圣坛'],
  ['春台东苑', '谜墙书坊', '符灯古井', '木傩战坪', '玄符中枢'],
  ['金筹东廊', '红骰北坊', '焰马戏台', '暗注密仓', '庄家禁库'],
  ['城关东门', '巡骑北垒', '焚烽西堑', '铁旗南岗', '赤霄王庭']
];
