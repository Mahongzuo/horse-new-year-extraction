# 视觉资源精灵图化迁移指南

目前游戏已回退到 3D 模型渲染，但代码结构已预留了 2D 精灵图的支持。本指南介绍了如何在未来图片资源准备好后重新开启该功能。

## 1. 准备图片资源
将以下高质量图片放置在 `public/assets/` 目录下：
- `horse_marksman.png` - 踏马射手
- `horse_stormlancer.png` - 急雷枪驹
- `horse_blazeguard.png` - 烈焰盾马
- `horse_mystic.png` - 灵羽马圣
- `nian_monster.png` - 普通年兽
- `nian_boss.png` - 年兽之王
- `red_envelope.png` - 红包图标

## 2. 修改 PlayGame.ts
定位到 `createPlayerModel`、`createEnemyModel` 和 `createRedPacketModel` 方法。

### 角色模型 (createPlayerModel)
取消以下代码的注释或重新应用逻辑：
```typescript
const texturePath = `/assets/horse_${classId}.png`;
const texture = this.getTexture(texturePath);
const group = new THREE.Group();
const spriteMaterial = new THREE.SpriteMaterial({ map: texture, transparent: true });
const sprite = new THREE.Sprite(spriteMaterial);
sprite.scale.set(1.8, 1.8, 1);
sprite.position.y = 0.9;
group.add(sprite);
```

### 怪物模型 (createEnemyModel)
类似地：
```typescript
const texturePath = isBoss ? '/assets/nian_boss.png' : `/assets/nian_monster.png`;
const texture = this.getTexture(texturePath);
// ... 创建精灵图并添加到 group
```

## 3. 注意事项
- **透明度**：确保图片具有透明背景。
- **朝向**：精灵图（THREE.Sprite）默认始终面向相机。如果需要侧向朝向，请考虑使用 `THREE.PlaneGeometry` 配合 `billboard` 逻辑或特定旋转。
- **阴影**：`THREE.Sprite` 默认不投射 3D 阴影。如需阴影，可以使用一个半透明的椭圆 Mesh 放在脚下作为假阴影。
