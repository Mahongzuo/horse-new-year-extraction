import { TACTICAL_KEYS } from './constants';
import type { TacticalSlotState } from './types';

export { DEFAULT_PLAYER_CLASS_ID, PLAYER_CLASS_CONFIGS, BATTLE_MODE_OPTIONS, CLASS_COMBAT_STYLES, CLASS_VISUAL_STYLES } from './configs';

export const TEAM_CAPACITY = 2;
export const PLAYER_MAX_LIVES = 5;
export const RED_PACKET_VALUES = [88, 888, 8888, 88888] as const;
export const RED_PACKET_DROP_INTERVAL = 2;
export const RED_PACKET_DROP_BATCH = 30;
export const RED_PACKET_LIFETIME = 16;

export const INITIAL_TACTICAL_SLOTS: TacticalSlotState[] = TACTICAL_KEYS.map((key) => ({
  key,
  skill: null,
  cooldown: 0
}));
