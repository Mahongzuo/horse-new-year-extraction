import type { ClassVisualStyle, PlayerClassId } from '../types';

export const CLASS_VISUAL_STYLES: Record<PlayerClassId, ClassVisualStyle> = {
  marksman: { body: '#f7e4ad', robe: '#8a1f16', trim: '#f9be4b', mane: '#ffe79d', emblem: '#ffd88c' },
  stormlancer: { body: '#f4d9ad', robe: '#7a2f1f', trim: '#ff8f63', mane: '#ffcf9d', emblem: '#ffb987' },
  blazeguard: { body: '#d8cbc1', robe: '#5f1f1b', trim: '#ff7f5d', mane: '#ffae84', emblem: '#ff9168' },
  mystic: { body: '#d8e3ff', robe: '#2e3672', trim: '#7ab0ff', mane: '#bfd2ff', emblem: '#9bc3ff' },
  warden: { body: '#d3d7dd', robe: '#33404d', trim: '#8aa0b2', mane: '#d9e5f2', emblem: '#c8d9ed' },
  saboteur: { body: '#f2dcc3', robe: '#5c3322', trim: '#f08f4e', mane: '#f4bf8a', emblem: '#f5bf7f' },
  assassin: { body: '#e2caec', robe: '#4b1f62', trim: '#c87fff', mane: '#e6b6ff', emblem: '#df9eff' },
  support: { body: '#d9f0df', robe: '#1f5a4a', trim: '#57d4a5', mane: '#b8ffd7', emblem: '#8cf3c4' }
};
