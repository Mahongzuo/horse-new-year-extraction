import type { BattleModeConfig, BattleMode } from '../types';

export const BATTLE_MODE_OPTIONS: BattleModeConfig[] = [
  {
    id: 'brawl',
    name: '乱斗模式（FFA）',
    description: '4 人自由混战，所有人互为目标。'
  },
  {
    id: 'duo',
    name: '2v2 模式',
    description: '红/蓝两队对抗，同队无法互伤。'
  }
];
