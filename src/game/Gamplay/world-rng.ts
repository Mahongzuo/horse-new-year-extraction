/**
 * 线性同余随机数生成器，用于关卡内可复现的随机
 */
export function createWorldRng(seed: number): {
  state: number;
  random: () => number;
  range: (min: number, max: number) => number;
  int: (maxExclusive: number) => number;
} {
  let state = (Math.floor(seed) >>> 0) || 1;

  const random = (): number => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };

  const range = (min: number, max: number): number => {
    return min + (max - min) * random();
  };

  const int = (maxExclusive: number): number => {
    if (maxExclusive <= 1) return 0;
    return Math.floor(random() * maxExclusive);
  };

  return { state, random, range, int };
}

export type WorldRng = ReturnType<typeof createWorldRng>;
