# 🐎 赤焰马年：新春搜打撤 (Horse New Year Extraction Game)

基于 **Three.js + TypeScript + Vite** 开发的 3D 浏览器游戏，以马年为主题，融合了搜索、战斗、撤离核心玩法的“搜打撤”体验。

## 🎮 游戏特性

- **5 个独特关卡** - 挑战性逐渐提升的环境。
- **马年主题** - 深度融合中国传统新年元素与象征。
- **搜打撤玩法** - 寻找宝藏、收集物品，并在限定时间内从撤离点安全离开。
- **2025 网络热梗** - 融入了大量轻松有趣的高频互联网流行梗。
- **沉浸式 3D 画面** - 使用 Three.js 构建的精美视觉方案。
- **响应式控制** - 支持第一人称与第三人称视角的流畅操作。
- **联机对战** - 支持 1~4 名玩家在同一房间同步进行游戏（含玩家互伤与击杀）。

## 👥 多人模式 (1~4 人)

### 使用方式
1. 房主点击页面上的「生成局域网邀请链接」。
2. 将生成的链接发送给其他玩家。
3. 玩家通过该链接进入，即可自动加入同一房间。

### 核心规则
- **房间上限**：最多 4 名玩家（房主 + 3 名访客）。
- **随机出生**：每位玩家进入关卡时会随机分布在地图的不同位置。
- **同步机制**：房主负责切换关卡与状态同步，玩家之间可互相造成伤害。

## 🚀 快速开始

### 前置要求
- Node.js (建议 16.x 或更高版本)
- npm 或 yarn

### 安装并运行
```bash
# 克隆仓库
git clone https://github.com/Mahongzuo/horse-new-year-extraction.git
cd horse-new-year-extraction

# 安装项目依赖
npm install

# 启动开发服务器
npm run dev
```

### 构建与预览
```bash
# 构建生产版本
npm run build

# 预览构建结果
npm run preview
```

## 🎯 核心玩法

- **搜寻 (Search)**：在地图中探索隐藏的红包、符文和各种战利品。
- **强化 (Loot)**：收集可以强化属性的物品，平衡撤离风险与收益。
- **撤离 (Extract)**：在倒计时结束前寻找地图上的撤离点。
- **修行 (Score)**：通过获得的宝藏提升修行等级，挑战更高的结算积分。

## 🛠️ 技术栈与架构

- **核心引擎**：Three.js (3D 渲染与物理反馈)
- **开发语言**：TypeScript (类型安全与工程化)
- **构建工具**：Vite (极速热更新与打包)
- **实时同步**：使用 `BroadcastChannel` 实现同源多端数据的实时交互。

### 核心模块 (src/game/Gamplay/)
- `constants.ts`：定义玩法常量、技能参数、掉落品质与区域主题。
- `math-utils.ts`：封装了通用的数学计算、随机算法与 ID 生成。
- `multiplayer.ts`：多人房间的同步协议、客户端逻辑与消息处理。

## 📁 项目结构与配置

```
src/
├── game/           # 核心游戏逻辑与系统
│   ├── data.ts     # 关卡静态配置与数据库
│   ├── PlayGame.ts # 游戏主逻辑入口点
│   └── runtime-config.ts # 运行时全局配置
├── main.ts         # 程序主入口
└── style.css       # 样式与 UI 布局
public/             # 静态资源 (纹理、模型、音效)
dist/               # 生产模式构建输出
```

## ⌨️ 操作说明

- **移动 (Move)**：`W`, `A`, `S`, `D`
- **射击/攻击 (Shoot)**：鼠标左键
- **主动技能 (Skills)**：`1`, `2`, `3`
- **战术道具 (Tactics)**：`4`, `5`, `6`, `7`
- **防御/反制 (Counter)**：`R`
- **交互 (Interact)**：靠近物品即可**自动拾取**，无需按键。
- **暂停 (Pause)**：`ESC`

## 📅 最近更新 (2026-02-17)

- **自动拾取**：移除了手动按 E 拾取的机制，靠近物品即可收集。
- **UI 界面升级**：优化了统计面板，数字展示更加醒目且具有冲击力。
- **技能手感调整**：
  - “踏火马闪”改为高速冲刺。
  - “纸马护卫”的灯笼光环现在会时刻跟随玩家。
- **多人稳定性**：修复了斩杀线判定 Bug，优化了联机心跳机制与玩家出生点算法。
- **战争迷雾**：引入迷雾系统，未探索区域的敌人和宝箱将暂时处于不可见状态。

## 🤝 参与贡献

1. Fork 本项目。
2. 创建您的特性分支 (`git checkout -b feature/AmazingFeature`)。
3. 提交您的更改 (`git commit -m 'Add some AmazingFeature'`)。
4. 将分支推送到 GitHub (`git push origin feature/AmazingFeature`)。
5. 开启一个 Pull Request。

## 📄 开源项目

本项目遵循 [MIT License](LICENSE) 许可。

## 🎮 立即试玩

[点击进入赤焰马年游戏界面](https://mahongzuo.github.io/horse-new-year-extraction/)

---

# 🐎 Horse New Year Extraction Game

A Three.js-powered 3D browser game featuring New Year themes with "Search-Loot-Extract" gameplay, inspired by the Year of the Horse.

## 🎮 Features

- **5 Unique Levels** - Increasingly challenging environments.
- **Year of the Horse Themes** - Deep integration of traditional Chinese New Year motifs.
- **Search-Loot-Extract** - Find treasures, collect power-ups, and extract safely before time runs out.
- **2025 Internet Memes** - Light-hearted, high-frequency meme integration for a fun experience.
- **Immersive 3D Graphics** - Built with Three.js for a premium visual experience.
- **Responsive Controls** - Support for both first-person and third-person perspectives.
- **Multiplayer Mode** - Real-time synchronization for 1~4 players (includes PvP mechanics).

## 👥 Multiplayer (1~4 Players)

### How to Use
1. The host clicks "Generate LAN Invitation Link" on the UI.
2. Send the generated link to your friends.
3. Players will automatically join the same session upon opening the link.

### Core Rules
- **Player Limit**: Up to 4 players (Host + 3 guests).
- **Random Spawns**: All players spawn at different random locations upon entering a level.
- **Sync Logic**: The host acts as the authority for level transitions; players can damage and eliminate each other.

## 🚀 Quick Start

### Prerequisites
- Node.js (Version 16 or higher recommended)
- npm or yarn

### Installation
```bash
# Clone the repository
git clone https://github.com/Mahongzuo/horse-new-year-extraction.git
cd horse-new-year-extraction

# Install dependencies
npm install

# Start development server
npm run dev
```

### Build for Production
```bash
# Create a production build
npm run build

# Preview the production build
npm run preview
```

## 🎯 Gameplay

- **Search** - Explore each level to find hidden red envelopes, runes, and treasures.
- **Loot** - Collect valuable objects to power up, balancing greed with survival risk.
- **Extract** - Reach the extraction point before the level timer reaches zero.
- **Score** - Accumulate points based on treasures found and survival time to climb the ranks.

## 🛠️ Technologies & Architecture

- **Core Engine**: Three.js (3D graphics and physics interactions)
- **Language**: TypeScript (Type-safe and robust development)
- **Tooling**: Vite (Fast HMR and optimized builds)
- **Real-time Sync**: Implemented using `BroadcastChannel` for low-latency multi-tab updates.

### Core Modules (src/game/Gamplay/)
- `constants.ts`: Defines gameplay constants, skill stats, drop qualities, and area themes.
- `math-utils.ts`: Utility functions for math, randomization, and unique ID generation.
- `multiplayer.ts`: Room sync protocols, client logic, and message handling.

## 📁 Project Structure

```
src/
├── game/           # Core game logic and systems
│   ├── data.ts     # Static level configurations
│   ├── PlayGame.ts # Main gameplay entry point
│   └── runtime-config.ts # Runtime state management
├── main.ts         # Application entry point
└── style.css       # Global styling and UI layout
public/             # Static assets (textures, models, audio)
dist/               # Production build output
```

## ⌨️ Controls

- **Move**: `W`, `A`, `S`, `D`
- **Shoot/Attack**: Left Mouse Click
- **Active Skills**: `1`, `2`, `3`
- **Tactical Items**: `4`, `5`, `6`, `7`
- **Counter/Defense**: `R`
- **Interaction**: Items are **Auto-picked** when moving close to them.
- **Pause**: `ESC`

## 📅 Recent Updates (2026-02-17)

- **Auto-pickup**: Removed manual 'E' key requirement. Items are now collected automatically when nearby.
- **UI Refresh**: Redesigned statistics panel with larger, more impactful typography.
- **Skill Adjustments**:
  - "Fire Horse Dash" now scales with speed instead of teleportation.
  - "Paper Horse Guard" lanterns now dynamically follow the player's movement.
- **Multiplayer Stability**: Fixed low-health kill issues and optimized heartbeat/spawn algorithms.
- **Fog of War**: Introduced a legacy fog system that hides enemies and loot in unexplored zones.

## 🤝 Contributing

1. Fork the repository.
2. Create your feature branch (`git checkout -b feature/AmazingFeature`).
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`).
4. Push to the branch (`git push origin feature/AmazingFeature`).
5. Open a Pull Request.

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 🎮 Play Now

[Play Horse New Year Extraction in Browser](https://mahongzuo.github.io/horse-new-year-extraction/)

---

*Made with ❤️ for the Year of the Horse*
