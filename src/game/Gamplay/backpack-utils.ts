import type { BackpackItemState, BackpackRarity, PowerEffect } from './types';

export function getBackpackRarityLabel(rarity: BackpackRarity): string {
  switch (rarity) {
    case 'common':
      return '普通';
    case 'rare':
      return '稀有';
    case 'epic':
      return '史诗';
    default:
      return '普通';
  }
}

const EFFECT_LABELS: Record<PowerEffect, string> = {
  heal: '生命恢复',
  shield: '护盾',
  qi: '真气',
  damage: '伤害',
  speed: '移速'
};

export function getBackpackEffectSummary(item: BackpackItemState): string {
  const effectLabel = EFFECT_LABELS[item.effect] ?? item.effect;
  const rarityLabel = getBackpackRarityLabel(item.rarity);
  let desc = `${effectLabel}+${item.potency}`;
  if (item.rarity !== 'common') {
    desc += `（${rarityLabel}）`;
  }
  return desc;
}
