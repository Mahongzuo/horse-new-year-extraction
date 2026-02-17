import { clamp } from '../math-utils';

export interface IUpdateSpawnerContext {
  spawnTimer: number;
  enemiesCount: number;
  greed: number;
  alert: number;
  frenzy: boolean;
  enemyThreat: number;
  worldRandom: () => number;
  spawnEnemy: (isBoss: boolean) => void;
}

export function updateSpawner(
  ctx: IUpdateSpawnerContext,
  dt: number,
  level: { maxEnemies: number; spawnEvery: number }
): { spawnTimer: number } {
  let spawnTimer = ctx.spawnTimer - dt;
  if (spawnTimer > 0 || ctx.enemiesCount >= level.maxEnemies) {
    return { spawnTimer };
  }

  ctx.spawnEnemy(false);
  if (ctx.frenzy && ctx.worldRandom() < 0.35 && ctx.enemiesCount < level.maxEnemies) {
    ctx.spawnEnemy(false);
  }

  const factor = clamp(1 - ctx.greed * 0.0035 - ctx.alert * 0.0025 - (ctx.frenzy ? 0.2 : 0), 0.35, 1.2);
  const threatSpawnFactor = clamp(1 - (ctx.enemyThreat - 1) * 0.22, 0.52, 1);
  spawnTimer = clamp(level.spawnEvery * factor * threatSpawnFactor, 1.1, 10);
  return { spawnTimer };
}
