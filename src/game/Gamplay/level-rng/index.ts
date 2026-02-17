/**
 * 关卡 RNG 模块 - 关卡种子、LCG 随机数（可复现）
 */
export function createLevelWorldSeed(levelIndex: number): number {
  const levelPart = ((levelIndex + 1) * 2654435761) >>> 0;
  const timePart = Date.now() >>> 0;
  const randomPart = Math.floor(Math.random() * 0xffffffff) >>> 0;
  const seed = (levelPart ^ timePart ^ randomPart) >>> 0;
  return seed || 1;
}

export interface ILevelRngState {
  rngState: number;
}

export function worldRandom(state: ILevelRngState): number {
  state.rngState = (1664525 * state.rngState + 1013904223) >>> 0;
  return state.rngState / 4294967296;
}

export function worldRange(state: ILevelRngState, min: number, max: number): number {
  return min + (max - min) * worldRandom(state);
}

export function worldInt(state: ILevelRngState, maxExclusive: number): number {
  if (maxExclusive <= 1) {
    return 0;
  }
  return Math.floor(worldRandom(state) * maxExclusive);
}

export function pickWorldRandom<T>(state: ILevelRngState, items: readonly T[]): T {
  return items[worldInt(state, items.length)] as T;
}

export function resetLevelWorldSeed(state: { levelWorldSeed: number; rngState: number }, seed: number): void {
  const normalized = (Math.floor(seed) >>> 0) || 1;
  state.levelWorldSeed = normalized;
  state.rngState = normalized;
}
