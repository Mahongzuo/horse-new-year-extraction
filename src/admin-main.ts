import './style.css';
import { AdminPanel } from './admin/AdminPanel';
import { loadRuntimeConfig } from './game/runtime-config';

const app = document.querySelector<HTMLDivElement>('#app');

if (!app) {
  throw new Error('Failed to mount admin: #app not found.');
}

document.body.classList.add('admin-standalone');

app.innerHTML = `
  <div class="admin-shell open" id="admin-shell">
    <button class="admin-toggle" id="admin-toggle">管理后台</button>

    <aside class="admin-panel" id="admin-panel">
      <header class="admin-head">
        <h2>马年春节 · 关卡、敌人与模型后台</h2>
        <button id="admin-close" class="ghost">关闭窗口</button>
      </header>

      <section class="admin-section">
        <h3>模型上传（推荐 .glb）</h3>
        <div class="admin-model-row">
          <label>角色模型<input id="model-player" type="file" accept=".glb,.gltf" /></label>
          <span id="model-player-status">未设置</span>
          <button id="model-player-clear" class="ghost">清空</button>
        </div>
        <div class="admin-model-row">
          <label>敌人模型<input id="model-enemy" type="file" accept=".glb,.gltf" /></label>
          <span id="model-enemy-status">未设置</span>
          <button id="model-enemy-clear" class="ghost">清空</button>
        </div>
        <div class="admin-model-row">
          <label>Boss模型<input id="model-boss" type="file" accept=".glb,.gltf" /></label>
          <span id="model-boss-status">未设置</span>
          <button id="model-boss-clear" class="ghost">清空</button>
        </div>
      </section>

      <section class="admin-section">
        <h3>技能编辑（按键 1/2/3）</h3>
        <div id="skill-editor-list" class="admin-list"></div>
      </section>

      <section class="admin-section">
        <div class="admin-section-head">
          <h3>敌人类型编辑器</h3>
          <button id="enemy-type-add" class="ghost">+ 新增敌人类型</button>
        </div>
        <p class="admin-hint">可新增敌人、调整属性与各关卡刷出权重，也可为单个敌人上传专属模型。</p>
        <div id="enemy-type-editor-list" class="admin-list"></div>
      </section>

      <section class="admin-section">
        <div class="admin-section-head">
          <h3>关卡编辑器</h3>
          <button id="level-add" class="ghost">+ 新增关卡</button>
        </div>
        <div id="level-editor-list" class="admin-list"></div>
      </section>

      <footer class="admin-foot">
        <button id="admin-apply" class="primary">应用并同步到游戏</button>
        <button id="admin-reset" class="ghost">恢复默认</button>
        <button id="admin-export" class="ghost">导出配置</button>
        <button id="admin-import" class="ghost">导入配置</button>
        <input id="admin-import-input" type="file" accept="application/json,.json" hidden />
      </footer>
    </aside>
  </div>
`;

const panel = new AdminPanel({
  initialConfig: loadRuntimeConfig(),
  onApply: () => {
    // The game window listens to localStorage changes and auto-reloads config.
  },
  onPauseToggle: () => {
    // Standalone admin page does not control pause state.
  }
});

void panel;

document.querySelector<HTMLButtonElement>('#admin-close')?.addEventListener('click', () => {
  window.close();
});
