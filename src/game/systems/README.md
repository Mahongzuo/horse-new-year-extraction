# 游戏系统架构 (方案 A)

按领域拆分的子系统，便于独立扩展和维护。

## 结构

```
GameController (薄协调层)
├── CombatSystem      → bullets, enemyProjectiles, 射击/技能
├── EnemySystem       → enemies, spawnEnemy, removeEnemy
├── LevelSystem       → currentLevel, obstacles, 关卡流程
├── PlayerSystem      → player, 移动, 伤害, 复活
├── UISystem          → HUD, overlay, 背包
└── MultiplayerSystem → roomSync, remotePlayers
```

## 通信方式

- **GameState**：集中式状态，各 System 通过读写 `IGameState` 通信
- **Deps**：GameController 向各 System 注入回调（如 `removeEnemy`、`damagePlayer`）
- **无直接依赖**：System 之间不直接引用，通过 GameState 和回调解耦

## 扩展方式

1. **新增 System**：在 `GameController` 中创建并加入 `updatePlayer` 调用链
2. **修改 System**：只改对应 System 文件，不影响其他模块
3. **独立测试**：可构造 `IGameState` mock 单独测试各 System

## 迁移完成

逻辑已从 PlayGame 迁移到各 System，legacy 路径已移除。
`GameController.updatePlayer(dt)` 按顺序调用各 System 完成每帧更新。
