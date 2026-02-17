# PlayGame 功能说明

> 本文档描述 `src/game/PlayGame.ts` 中 `HorseFestivalExtractionGame` 类的完整功能结构，便于 Agent 与开发者快速理解与维护。

**文件路径**：`src/game/PlayGame.ts`  
**类名**：`HorseFestivalExtractionGame`  
**约行数**：3400 行

---

## 1. 概述

`PlayGame` 是游戏的主控制器，负责：

- 初始化 Three.js 场景、相机、渲染器、光照
- 管理游戏状态（菜单、运行、关卡完成、失败、战役完成）
- 协调各子系统（通过 `GameController` 与各 `get*Context`）
- 处理输入、多人同步、存档、UI 反馈

**设计模式**：通过 `get*Context()` 向子模块注入依赖，子模块以纯函数形式实现逻辑。

---

## 2. 已拆分的子模块（委托给外部）

| 模块 | 路径 | 职责 |
|------|------|------|
| class-config | Gamplay/class-config | 职业配置、克制、PvP 伤害计算、applyClassLoadout |
| lobby-config | Gamplay/lobby-config | 队伍统计、大厅视图、准备校验、状态文本 |
| interaction | Gamplay/interaction | 红包/拾取/战利品/符文交互、目标检查、撤离就绪 |
| level-bootstrap | Gamplay/level-bootstrap | 关卡启动、场景构建、玩家出生、状态重置 |
| level-flow | Gamplay/level-flow | 关卡完成/失败、战役结算、多人结算、复活 |
| multiplayer-logic | Gamplay/multiplayer-logic | 房间连接、状态广播、远程玩家、伤害/淘汰同步 |
| overlay | Gamplay/overlay | 各类覆盖层（初始、模式选择、介绍、暂停等） |
| enemy-spawn | Gamplay/enemy-spawn | 敌人生成、Boss 生成 |
| vfx, collision, health-bar, fog | Gamplay/* | 特效、碰撞、血条、迷雾 |
| level | Gamplay/level | 构建竞技场、区域配置、撤离区、符文 |
| sanctuary, lantern, player-vfx | Gamplay/* | 庇护所、灯笼、护盾特效 |
| combat | Gamplay/combat | 召唤、炸弹、脉冲战术 |
| cultivation, red-packet, loot, pickups | Gamplay/* | 修行、红包、战利品箱、拾取物 |
| spawner, extraction | Gamplay/* | 敌人生成器、撤离逻辑 |
| projectiles, enemies | Gamplay/* | 子弹、敌人弹幕、敌人 AI |
| combat/shooting | Gamplay/combat/shooting | 射击、技能、反制 |
| game-hud | Gamplay/game-hud | HUD 更新 |
| backpack-logic | Gamplay/backpack-logic | 背包开关、刷新、使用道具 |
| campaign-save | Gamplay/campaign-save | 战役存档、读档、继续 |
| level-rng | Gamplay/level-rng | 关卡世界种子、worldRandom 等 |
| models, model-factory | Gamplay/* | 模型创建 |

---

## 3. 状态变量（按功能分组）

### 3.1 渲染与场景

| 变量 | 类型 | 说明 |
|------|------|------|
| canvas | HTMLCanvasElement | 画布 |
| scene | THREE.Scene | 场景 |
| camera | THREE.PerspectiveCamera | 相机 |
| renderer | THREE.WebGLRenderer | 渲染器 |
| clock | THREE.Clock | 时钟 |
| ambientLight, directionalLight | THREE.Light | 光照 |
| brightness | number | 亮度 (0.7~1.9) |
| fogVisibleRadius, fogFadeRadius | number | 迷雾半径 |

### 3.2 多人 / 大厅

| 变量 | 类型 | 说明 |
|------|------|------|
| localPlayerId, localPlayerName | string | 本地玩家 ID/名称 |
| roomId, roomHostId | string | 房间 ID、房主 ID |
| roomSync | RoomSyncClient \| null | 房间同步客户端 |
| remotePlayers | Map<string, RemotePlayerState> | 远端玩家 |
| roomRoster | Map<string, RoomRosterMember> | 房间花名册 |
| battleMode | BattleMode | 'brawl' \| 'duo' |
| preferredTeam, localTeam | TeamId | 偏好队伍、当前队伍 |
| localReady | boolean | 是否已准备 |
| livesLeft | number | 剩余命数 |
| pvpKills, pvpDeaths, pvpAssists | number | PvP 统计 |
| respawnTimer | number | 复活倒计时 |
| lastDamageFromPlayerId | string \| null | 最后造成伤害的玩家 |
| recentPvpDamageByAttacker | Map | PvP 伤害来源时间戳 |
| matchUsesRoomRules | boolean | 是否使用房间规则 |
| matchParticipantIds | Set<string> | 本局参与者 ID |

### 3.3 关卡与流程

| 变量 | 类型 | 说明 |
|------|------|------|
| state | GameState | 'menu' \| 'running' \| 'levelComplete' \| 'gameOver' \| 'campaignComplete' |
| paused | boolean | 是否暂停 |
| currentLevelIndex | number | 当前关卡索引 |
| currentLevel | LevelConfig \| null | 当前关卡配置 |
| timer | number | 关卡剩余时间 |
| levelElapsed | number | 本关已过时间 |
| levelStartTime | number | 本关开始时间戳（多人同步用） |
| lastMatchElapsed | number | 多人对局已过时间 |

### 3.4 玩家

| 变量 | 类型 | 说明 |
|------|------|------|
| player | PlayerState | 玩家 mesh、血条、护盾、血量、速度等 |
| selectedClassId | PlayerClassId | 当前职业 |
| weaponTier, weaponDamage, shootInterval | number | 武器属性 |
| damageBonus, powerStacks, volleyTimer | number | 伤害加成、道具层数、齐射计时 |
| skillCooldowns | Record<SkillId, number> | 技能冷却 |
| counterCooldown, counterWindow | number | 反制冷却、反制窗口 |
| stealthTimer, stealthBroken | boolean | 隐身剩余时间、是否因攻击破除 |

### 3.5 关卡实体

| 变量 | 类型 | 说明 |
|------|------|------|
| worldObjects, obstacles | Array | 场景物体、障碍物 |
| enemies | EnemyState[] | 敌人 |
| enemyProjectiles | EnemyProjectileState[] | 敌人弹幕 |
| bullets | BulletState[] | 玩家子弹 |
| vfx | VfxState[] | 特效 |
| lootCrates | LootState[] | 战利品箱 |
| pickups | PickupState[] | 拾取物 |
| levelRegions | RegionState[] | 关卡区域 |
| currentRegionId | number | 当前所在区域 ID |
| runes | RuneState[] | 符文 |
| extractionZones | ExtractionZone[] | 撤离区 |
| summons | SummonState[] | 召唤物 |
| bombs | BombState[] | 炸弹 |
| lantern | LanternField | 灯笼 |
| sanctuary | SanctuaryState | 庇护所 |
| redPackets | RedPacketState[] | 红包 |

### 3.6 关卡目标与撤离

| 变量 | 类型 | 说明 |
|------|------|------|
| lootCollected | number | 已拾取战利品数 |
| lastLootQualityName | string | 最后拾取品质名 |
| runesActivated | number | 已激活符文数 |
| bossSpawned, bossDefeated | boolean | Boss 是否生成/击败 |
| extractionUnlocked | boolean | 撤离是否解锁 |
| extractionProgress | number | 撤离进度 |
| activeExtraction | number | 当前激活撤离区索引 |
| windowsUsed, windowTimer | number | 撤离窗口使用数、剩余时间 |
| frenzy | boolean | 是否狂暴模式 |

### 3.7 经济与修行

| 变量 | 类型 | 说明 |
|------|------|------|
| score | number | 本关得分 |
| campaignKills, campaignLoot, campaignMaxGreed | number | 战役累计 |
| greed, alert | number | 贪婪值、警觉值 |
| redPacketAmount | number | 红包累计 |
| cultivationXp, cultivationStage, cultivationStageFloor | number | 修行经验、阶段、阶段下限 |
| cultivationScoreTracked | number | 已计入修行的分数 |

### 3.8 战术与背包

| 变量 | 类型 | 说明 |
|------|------|------|
| tacticalSlots | TacticalSlotState[] | 战术槽位 (4~7 键) |
| tacticalAssignCursor | number | 战术分配游标 |
| backpack | BackpackItemState[] | 背包物品 |
| selectedBackpackItemId | string \| null | 当前选中物品 |
| backpackOpen | boolean | 背包是否打开 |

### 3.9 生成与随机

| 变量 | 类型 | 说明 |
|------|------|------|
| spawnTimer, gambleTimer | number | 敌人生成计时、赌坊计时 |
| enemyThreat | number | 敌人威胁度 |
| enemyTypeRecentHistory | string[] | 近期生成敌人类型 |
| worldRngState | object | 关卡世界 RNG 状态 |
| pendingLevelWorldSeed | number \| null | 待同步关卡种子（多人） |

### 3.10 输入与相机

| 变量 | 类型 | 说明 |
|------|------|------|
| touchX, touchZ | number | 触控移动输入 |
| keys, justPressed | Set<string> | 按下键、本帧新按 |
| pointerDown | boolean | 鼠标/触控是否按下 |
| raycaster, mouseNdc, groundPlane | THREE.* | 射线、鼠标 NDC、地面平面 |
| cameraOffset, cameraFocus, cameraLookOffset | THREE.Vector3 | 相机参数 |
| cameraDashRecovery | number | 冲刺后相机恢复 |
| tempA~D | THREE.Vector3 | 临时向量 |

### 3.11 模型加载

| 变量 | 类型 | 说明 |
|------|------|------|
| gltfLoader | GLTFLoader | GLTF 加载器 |
| modelLoadTicket | number | 加载票据（防过期） |
| playerTemplate, enemyTemplate, bossTemplate | Object3D \| null | 模型模板 |
| enemyTypeTemplates | Map<string, Object3D \| null> | 敌人类型模板 |

### 3.12 UI 与事件

| 变量 | 类型 | 说明 |
|------|------|------|
| ui | UIRefs | 所有 HUD/覆盖层 DOM 引用 |
| healthBarLayer | HTMLDivElement | 血条容器 |
| overlayActionHandler 等 | (() => void) \| null | 覆盖层按钮回调 |
| lastMemeAt, memeHideTimer, bannerHideTimer | number \| null | 梗/横幅计时 |
| elapsed, lastAutoSaveAt | number | 总时间、上次自动存档 |

### 3.13 系统协调

| 变量 | 类型 | 说明 |
|------|------|------|
| gameController | GameController | 主循环中协调各 System 更新 |
| runtimeConfig | RuntimeConfig | 运行时配置（关卡、技能、敌人等） |

---

## 4. 方法索引（按功能分组）

### 4.1 构造与启动

| 方法 | 行号约 | 说明 |
|------|--------|------|
| constructor | 442 | 初始化场景、光照、玩家、UI、事件、GameController |
| boot | 1260 | 绑定事件、显示初始覆盖层、启动动画循环 |

### 4.2 对外 API（供 UI/外部调用）

| 方法 | 说明 |
|------|------|
| getLevelOptions | 关卡选项列表 |
| getClassOptions | 职业选项列表 |
| getBattleModeOptions | 模式选项 |
| getTeamOptions | 队伍选项（委托 lobby-config） |
| getSelectedClassId, getBattleMode, getPreferredTeam | 当前选择 |
| canEditBattleMode | 是否可编辑模式 |
| getLobbyViewModel | 大厅视图（委托 lobby-config） |
| getClassCounterHint | 职业克制提示 |
| setSelectedClass | 切换职业 |
| setBattleMode | 切换模式 |
| setPreferredTeam | 切换队伍 |
| createRoomAndCopyInviteLink | 创建房间并复制邀请链接 |
| saveProgressManual, loadProgressManual | 手动存档/读档 |
| startFromLevel | 从指定关卡开始战役 |
| exportInviteLink | 导出邀请链接 |
| tryJoinFromUrl | 从 URL 尝试加入房间 |
| isRoomHost | 是否房主 |
| setTouchMovement | 设置触控移动 (x,z) |
| triggerPrimaryAttack | 主攻击按下/抬起 |
| triggerSkill | 技能键触发（含反制 R、背包 B、战术 4~7） |
| getBrightness, setBrightness | 亮度 |
| setPaused, isPaused | 暂停状态 |
| isRunning | 是否运行中 |
| togglePauseMenu | 切换暂停菜单 |
| resumeFromPause | 从暂停恢复 |
| exitToMenu | 退出到菜单 |
| shouldShowSaveButton | 是否显示存档按钮 |
| setRuntimeConfig | 更新运行时配置并可选重启战役 |

### 4.3 大厅与多人

| 方法 | 说明 |
|------|------|
| getLobbyConfigContext | 大厅配置上下文 |
| ensurePreferredTeamAvailableForDuo | 2v2 时确保偏好队伍可用 |
| syncLocalTeamByMode | 按模式同步 localTeam |
| emitMatchConfigChange | 派发配置变更事件 |
| getLocalRosterMember | 本地玩家花名册条目 |
| getLiveLobbyMembers | 存活大厅成员（委托 lobby-config） |
| validateRoomStartReadiness | 开局准备校验（委托 lobby-config） |
| setLocalReady | 设置准备状态 |
| buildLobbyStatusText | 大厅状态文本（委托 lobby-config） |
| connectToRoom | 连接房间 |
| createLocalRoomSnapshot | 创建本地房间快照 |
| broadcastLocalRoomState | 广播房间状态 |
| updateRemotePlayers | 更新远端玩家 |
| removeRemotePlayer, clearRemotePlayers | 移除/清空远端玩家 |
| sendEliminationEvent | 发送淘汰事件 |
| sendPlayerDamageToRemote | 向远端发送伤害 |

### 4.4 职业与战斗

| 方法 | 说明 |
|------|------|
| normalizeClassId, normalizeBattleMode, normalizeTeamId | 归一化（委托 class-config） |
| getClassConfig, getClassVisualStyle, getClassCombatStyle | 职业配置（委托 class-config） |
| applyClassLoadout | 应用职业配置（委托 class-config） |
| refreshLocalPlayerModel | 刷新本地玩家模型 |
| getClassCounterMultiplier, computePvpDamage | 克制与 PvP 伤害（委托 class-config） |
| canDamageRemotePlayer | 是否可对远端玩家造成伤害 |
| isHostileTeam | 是否敌对队伍 |
| getPrimaryAttackLabel | 主攻标签（近战剑气/落地术法等） |

### 4.5 关卡种子与 RNG

| 方法 | 说明 |
|------|------|
| resolveLevelWorldSeed | 解析关卡世界种子（含多人同步） |
| resetLevelWorldSeed | 重置关卡 RNG |
| worldRandom, worldRange, worldInt, pickWorldRandom | 世界随机（委托 level-rng） |

### 4.6 修行与 UI 辅助

| 方法 | 说明 |
|------|------|
| getCultivationRankByStage | 修行阶段对应称号 |

### 4.7 覆盖层与暂停

| 方法 | 说明 |
|------|------|
| showInitialOverlay | 显示初始覆盖层 |
| openPauseOverlay | 打开暂停覆盖层 |
| syncPauseTools | 同步暂停工具显示 |
| setPauseToolsVisible | 设置暂停工具可见性 |
| toggleBackpack | 开关背包 |
| refreshIntroOverlayIfVisible | 若在菜单且覆盖层可见则刷新介绍 |

### 4.8 Context 注入（get*Context）

PlayGame 通过大量 `get*Context()` 向子模块提供依赖，子模块以纯函数形式实现逻辑。

| 方法 | 注入对象 | 用途 |
|------|----------|------|
| getExplorationFogContext | 区域、玩家位置、getRegionByPosition | 探索迷雾 |
| getFogVisibilityContext | 玩家、敌人、弹幕、战利品等 | 圆形迷雾可见性 |
| getActorHealthBarsContext | 玩家、敌人、远端、相机等 | 血条更新 |
| getCultivationContext | 修行数据、场景、VFX、showBanner 等 | 修行 |
| getSpawnerContext | 生成计时、敌人数、贪婪/警觉等 | 敌人生成器 |
| getExtractionContext | 撤离区、进度、玩家位置等 | 撤离逻辑 |
| getProjectilesContext | 子弹、弹幕、障碍、玩家等 | 子弹与弹幕 |
| getEnemiesContext | 敌人、玩家、灯笼、隐身等 | 敌人 AI |
| getShootingContext | 玩家、技能、战术、射击等 | 射击与技能 |
| getPickupsContext | 拾取物、玩家、handleInteract 等 | 拾取检测 |
| getOverlayContext | 覆盖层 DOM、state、回调等 | 覆盖层 |
| getLevelFlowContext | 流程相关状态与回调 | 关卡流程 |
| getEnemySpawnContext | 敌人、场景、玩家等 | 敌人生成 |
| getModelFactoryContext | 模板、职业、队伍等 | 模型工厂 |
| getBackpackContext | 背包、选中项、overlay 等 | 背包逻辑 |
| getCampaignSaveContext | 存档相关状态 | 战役存档 |
| getMultiplayerContext | 多人相关状态与回调 | 多人逻辑 |
| getHudContext | HUD 元素与状态 | HUD 更新 |
| getRedPacketsContext | 红包、玩家、场景等 | 红包 |
| getLootCratesContext | 战利品箱、玩家、handleInteract 等 | 战利品 |
| getTacticalContext | 战术、召唤、炸弹等 | 战术技能 |
| getShieldVfxContext | 护盾特效 | 护盾 VFX |
| getLanternContext | 灯笼 | 灯笼 |
| getSanctuaryContext | 庇护所、场景等 | 庇护所 |
| getInteractionContext | 交互相关状态与回调 | 交互/拾取 |
| getLevelBootstrapContext | 关卡启动所需全部回调 | 关卡启动 |

### 4.9 事件与输入

| 方法 | 说明 |
|------|------|
| bindEvents | 绑定 resize、keydown、keyup、mouse 等 |
| onBeforeUnload | 页面关闭时释放 roomSync |
| onResize | 调整渲染器与相机宽高比 |
| onKeyDown | 处理 Escape、B、技能键等 |
| onKeyUp | 释放键 |
| onMouseMove | 更新 mouseNdc |
| onMouseDown, onMouseUp | 主攻击 |
| animate | 主循环：updateRunning、updateCamera、渲染、清 justPressed |

### 4.10 主循环与移动

| 方法 | 说明 |
|------|------|
| updateRunning | 运行中每帧：计时、多人同步、玩家状态、移动、GameController.updatePlayer |
| updateMovementAndSkills | 移动输入、碰撞、技能、战术、交互 |
| resolveObstacleCollision | 障碍物碰撞（委托 collision） |
| isBlockedByObstacle | 是否被障碍阻挡 |
| resolveDynamicCollision | 动态碰撞（玩家-敌人/远端） |
| segmentPointDistanceSq, segmentHitsCircle | 几何工具（委托 collision） |
| tryUseTacticalSlot | 使用战术槽位 |
| getCultivationCombatStage | 修行战斗阶段 |
| getShotCount | 射击次数（齐射用） |
| stepTacticalCooldowns | 战术冷却递减 |
| updateSpecialRules | 特殊规则（赌坊、交互检测等） |

### 4.11 交互与拾取

| 方法 | 说明 |
|------|------|
| collectRedPacket | 拾取红包（委托 interaction） |
| handleInteract | 处理交互（委托 interaction） |
| applyPickup | 应用拾取效果（委托 interaction） |
| checkObjectiveAfterInteract | 交互后检查目标（委托 interaction） |
| unlockExtraction | 解锁撤离 |
| isExtractionReady | 撤离是否就绪（委托 interaction） |

### 4.12 玩家伤害与战斗

| 方法 | 说明 |
|------|------|
| damagePlayer | 玩家受伤：护盾吸收、反制、PvP 来源、VFX、生命为 0 时 handleLocalPlayerLifeLoss |
| triggerGambleEvent | 赌坊事件（三种随机结果） |
| isStealthActive | 是否处于隐身 |
| activateStealth | 激活隐身 |
| breakStealthByAttack | 攻击破除隐身 |
| pruneDamageContributors | 清理过期 PvP 伤害来源 |
| stepRespawn | 复活倒计时（委托 level-flow） |
| handleLocalPlayerLifeLoss | 本地玩家死亡（委托 level-flow） |
| getCurrentMatchParticipants | 本局参与者 |
| allMatchPlayersOutOfLives | 是否全员命尽 |
| finishMultiplayerMatch | 多人对局结束（委托 level-flow） |
| finishLevel, failLevel, finishCampaign | 关卡完成/失败/战役结束（委托 level-flow） |
| healPlayer | 治疗玩家 |
| spawnFloatingText | 生成悬浮文字（治疗等） |

### 4.13 战役与关卡

| 方法 | 说明 |
|------|------|
| startCampaign | 从第 0 关开始战役 |
| startCampaignFromLevel | 从指定关卡开始：重置状态、同步队伍、startLevel |
| startLevel | 启动关卡（委托 level-bootstrap） |
| applyPalette | 应用关卡调色板（背景、雾、光照） |
| updateRegionAwareness | 区域发现检测、修行奖励 |
| getRegionByPosition | 根据位置获取区域 |
| pickSpawnRegion | 按权重选取出生区域 |
| pickLootQualityForRegion | 区域战利品品质 |
| randomPositionInRegion | 区域内随机位置 |
| spawnLoot | 生成战利品箱 |
| spawnPickups | 生成拾取物 |
| spawnEnemies | 生成敌人 |
| spawnEnemy, spawnBoss, removeEnemy | 单个敌人生成/移除 |
| clearLevel | 清空关卡（移除所有实体） |

### 4.14 相机与输入

| 方法 | 说明 |
|------|------|
| updateCamera | 相机跟随、lookAt |
| getMovementInput | 键盘 WASD 输入 |
| getAimDirection | 鼠标瞄准方向 |
| getAimGroundPoint | 鼠标瞄准地面点 |

### 4.15 UI 反馈

| 方法 | 说明 |
|------|------|
| emitMeme | 梗弹幕（EVENT_MEMES / MEME_LINES） |
| showBanner | 横幅提示 |
| showIntroOverlay | 介绍覆盖层 |
| showOverlay | 通用覆盖层 |
| hideOverlay | 隐藏覆盖层 |
| syncSkillHud | 同步技能 HUD |
| syncTacticalHud | 同步战术 HUD |
| assignTacticalSkill | 分配战术技能到槽位 |

### 4.16 技能与冷却

| 方法 | 说明 |
|------|------|
| resetSkillCooldowns | 重置技能冷却 |
| stepSkillCooldowns | 技能冷却递减 |

### 4.17 模型与位置

| 方法 | 说明 |
|------|------|
| reloadModelTemplates | 重新加载玩家/敌人/Boss 模型模板 |
| loadModelTemplate | 加载单个 GLTF 模板 |
| randomSpawnPosition | 随机出生位置（远离玩家） |
| randomPosition | 地图内随机位置 |
| consumeKey | 消费“本帧新按”的键（用于技能触发） |
| getUI | 根据选择器获取 DOM 节点 |

### 4.18 亮度

| 方法 | 说明 |
|------|------|
| applyBrightnessSettings | 应用亮度到渲染器与光照 |

---

## 5. 数据流与生命周期

### 5.1 状态流转

```
menu → (startFromLevel) → running
running → (关卡完成) → levelComplete → (下一关) → running
running → (失败) → gameOver → (重试/退出) → menu / running
running → (战役完成) → campaignComplete
menu ⇄ running (exitToMenu / startFromLevel)
```

### 5.2 主循环

```
animate()
  ├─ if state==='running' && !paused: updateRunning(dt)
  │    ├─ 计时、多人同步、玩家状态更新
  │    ├─ stepRespawn, stepSkillCooldowns, stepTacticalCooldowns
  │    ├─ updateRemotePlayers, updateRegionAwareness, updateSanctuary
  │    ├─ 移动与技能: updateMovementAndSkills
  │    ├─ 持续射击检测 (pointerDown)
  │    └─ gameController.updatePlayer(dt)  // 协调各 System
  ├─ updateCamera(dt)
  ├─ renderer.render(scene, camera)
  └─ justPressed.clear()
```

### 5.3 GameController 协调的更新

在 `gameController.updatePlayer(dt)` 中会依次更新：

- 子弹、敌人弹幕、敌人、召唤与炸弹
- 生成器、撤离、探索迷雾、圆形迷雾
- 血条、VFX、拾取物、红包、战利品箱
- 灯笼、护盾 VFX、修行、HUD
- 特殊规则（赌坊、交互等）
- 多人对局结束、本地玩家死亡、关卡失败等流程

---

## 6. 关键依赖关系

- **level-bootstrap** 依赖：buildArena、configureLevelRegions、spawnLoot、spawnPickups、spawnRunes、createExtractionZones、spawnEnemies、applyPalette、clearLevel 等
- **interaction** 依赖：collectRedPacket、applyPickup、checkObjectiveAfterInteract、handleInteract、isExtractionReady，需 IInteractionContext
- **lobby-config** 依赖：getTeamCounts、canJoinTeam、getLobbyViewModel 等，需 ILobbyConfigContext
- **class-config** 依赖：getClassConfig、applyClassLoadout、computePvpDamage 等

---

## 7. 可进一步模块化的候选

| 候选模块 | 预估行数 | 说明 |
|----------|----------|------|
| level-regions | ~80 | getRegionByPosition、pickSpawnRegion、pickLootQualityForRegion、randomPositionInRegion、updateRegionAwareness |
| level-spawn | ~120 | spawnLoot、spawnPickups、clearLevel |
| player-damage | ~70 | damagePlayer 完整逻辑 |
| campaign-bootstrap | ~90 | startCampaignFromLevel |
| ui-feedback | ~50 | emitMeme、showBanner、spawnFloatingText |
| pvp-utils | ~50 | pruneDamageContributors、canDamageRemotePlayer、isHostileTeam、getCurrentMatchParticipants、allMatchPlayersOutOfLives |
| stealth | ~20 | isStealthActive、activateStealth、breakStealthByAttack |
| gamble-event | ~25 | triggerGambleEvent |

---

## 8. 常用选择器（UI 节点）

- `#screen-healthbars` 血条层
- `#hud-*` 各类 HUD 元素
- `#screen-overlay` 覆盖层
- `#overlay-*` 覆盖层内元素
- `#redpacket-fx-layer` 红包特效层
- `#backpack-*` 背包相关
- `#skill-1-key` 等 技能键/名/冷却
- `#tactical-4-name` 等 战术槽位

---

*文档最后更新：根据 PlayGame.ts 约 3400 行结构整理*
