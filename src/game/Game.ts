import * as THREE from 'three';
import { EVENT_MEMES, LEVELS, MEME_LINES, LevelConfig } from './data';

type GameState = 'menu' | 'running' | 'levelComplete' | 'gameOver' | 'campaignComplete';
type EventMemeKey = keyof typeof EVENT_MEMES;

interface PlayerState {
  mesh: THREE.Group;
  hp: number;
  maxHp: number;
  shield: number;
  qi: number;
  speed: number;
  velocity: THREE.Vector3;
  invulnerability: number;
  shootCooldown: number;
  dashCooldown: number;
  lanternCooldown: number;
  shieldCooldown: number;
}

interface EnemyState {
  mesh: THREE.Group;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  attackRange: number;
  attackCooldown: number;
  attackTimer: number;
  isBoss: boolean;
}

interface BulletState {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  damage: number;
}

interface LootState {
  mesh: THREE.Group;
  value: number;
  collected: boolean;
}

interface RuneState {
  mesh: THREE.Mesh;
  activated: boolean;
}

interface ObstacleState {
  mesh: THREE.Mesh;
  radius: number;
}

interface ExtractionZone {
  group: THREE.Group;
  ring: THREE.Mesh;
  beacon: THREE.Mesh;
  position: THREE.Vector3;
}

interface LanternField {
  mesh: THREE.Mesh | null;
  position: THREE.Vector3;
  radius: number;
  life: number;
}

interface UIRefs {
  level: HTMLElement;
  health: HTMLElement;
  shield: HTMLElement;
  qi: HTMLElement;
  score: HTMLElement;
  objective: HTMLElement;
  greed: HTMLElement;
  alert: HTMLElement;
  window: HTMLElement;
  loot: HTMLElement;
  kills: HTMLElement;
  timer: HTMLElement;
  extractBanner: HTMLElement;
  memeToast: HTMLElement;
  overlay: HTMLDivElement;
  overlayKicker: HTMLElement;
  overlayTitle: HTMLElement;
  overlayBody: HTMLElement;
  overlayAction: HTMLButtonElement;
}

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
const pickRandom = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)] as T;

const formatTime = (seconds: number): string => {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

export class HorseFestivalExtractionGame {
  private readonly canvas: HTMLCanvasElement;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly clock = new THREE.Clock();

  private readonly ambientLight: THREE.AmbientLight;
  private readonly directionalLight: THREE.DirectionalLight;

  private readonly raycaster = new THREE.Raycaster();
  private readonly mouseNdc = new THREE.Vector2();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly cameraOffset = new THREE.Vector3(0, 27, 24);
  private readonly tempA = new THREE.Vector3();
  private readonly tempB = new THREE.Vector3();

  private state: GameState = 'menu';
  private currentLevelIndex = -1;
  private currentLevel: LevelConfig | null = null;

  private readonly player: PlayerState;

  private envObjects: THREE.Object3D[] = [];
  private obstacles: ObstacleState[] = [];
  private enemies: EnemyState[] = [];
  private bullets: BulletState[] = [];
  private lootCrates: LootState[] = [];
  private runes: RuneState[] = [];
  private extractionZones: ExtractionZone[] = [];
  private lantern: LanternField = {
    mesh: null,
    position: new THREE.Vector3(),
    radius: 6,
    life: 0
  };

  private timer = 0;
  private spawnTimer = 0;
  private gambleTimer = 0;

  private lootCollected = 0;
  private kills = 0;
  private greed = 0;
  private alert = 0;

  private score = 0;
  private campaignKills = 0;
  private campaignLoot = 0;
  private campaignMaxGreed = 0;

  private extractionUnlocked = false;
  private extractionProgress = 0;
  private activeExtraction = -1;
  private windowsUsed = 0;
  private windowTimer = 0;
  private frenzy = false;

  private runesActivated = 0;
  private bossSpawned = false;
  private bossDefeated = false;

  private elapsed = 0;
  private pointerDown = false;

  private readonly keys = new Set<string>();
  private readonly justPressed = new Set<string>();

  private readonly ui: UIRefs;
  private overlayActionHandler: (() => void) | null = null;
  private lastMemeAt = -99;
  private memeHideTimer: number | null = null;
  private bannerHideTimer: number | null = null;

  public constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#1a0f09');
    this.scene.fog = new THREE.FogExp2('#1a0f09', 0.018);

    this.camera = new THREE.PerspectiveCamera(57, 1, 0.1, 300);
    this.camera.position.copy(this.cameraOffset);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.ambientLight = new THREE.AmbientLight('#ffd8ae', 0.75);
    this.directionalLight = new THREE.DirectionalLight('#ffe8c2', 1.08);
    this.directionalLight.position.set(16, 34, 12);
    this.directionalLight.castShadow = true;
    this.directionalLight.shadow.mapSize.set(2048, 2048);
    this.directionalLight.shadow.camera.near = 0.5;
    this.directionalLight.shadow.camera.far = 160;
    this.directionalLight.shadow.camera.left = -50;
    this.directionalLight.shadow.camera.right = 50;
    this.directionalLight.shadow.camera.top = 50;
    this.directionalLight.shadow.camera.bottom = -50;

    this.scene.add(this.ambientLight, this.directionalLight);

    this.player = {
      mesh: this.createPlayerModel(),
      hp: 100,
      maxHp: 100,
      shield: 0,
      qi: 100,
      speed: 10,
      velocity: new THREE.Vector3(),
      invulnerability: 0,
      shootCooldown: 0,
      dashCooldown: 0,
      lanternCooldown: 0,
      shieldCooldown: 0
    };
    this.scene.add(this.player.mesh);

    this.ui = {
      level: this.getUI('#hud-level'),
      health: this.getUI('#hud-health'),
      shield: this.getUI('#hud-shield'),
      qi: this.getUI('#hud-qi'),
      score: this.getUI('#hud-score'),
      objective: this.getUI('#hud-objective'),
      greed: this.getUI('#hud-greed'),
      alert: this.getUI('#hud-alert'),
      window: this.getUI('#hud-window'),
      loot: this.getUI('#hud-loot'),
      kills: this.getUI('#hud-kills'),
      timer: this.getUI('#hud-timer'),
      extractBanner: this.getUI('#extract-banner'),
      memeToast: this.getUI('#meme-toast'),
      overlay: this.getUI<HTMLDivElement>('#screen-overlay'),
      overlayKicker: this.getUI('#overlay-kicker'),
      overlayTitle: this.getUI('#overlay-title'),
      overlayBody: this.getUI('#overlay-body'),
      overlayAction: this.getUI<HTMLButtonElement>('#overlay-action')
    };

    this.ui.overlayAction.addEventListener('click', () => {
      if (this.overlayActionHandler) {
        this.overlayActionHandler();
      }
    });

    this.onResize();
    this.updateHud();
  }

  public boot(): void {
    this.bindEvents();
    this.showIntroOverlay();
    this.clock.start();
    this.animate();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    this.canvas.addEventListener('mouseup', this.onMouseUp);
    this.canvas.addEventListener('mouseleave', this.onMouseUp);
  }

  private readonly onResize = (): void => {
    const width = Math.max(1, this.canvas.clientWidth);
    const height = Math.max(1, this.canvas.clientHeight);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.keys.has(event.code)) {
      this.justPressed.add(event.code);
    }
    this.keys.add(event.code);
    if (event.code === 'Space') {
      event.preventDefault();
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    this.mouseNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  };

  private readonly onMouseDown = (event: MouseEvent): void => {
    if (event.button !== 0) {
      return;
    }
    this.pointerDown = true;
    this.tryShoot();
  };

  private readonly onMouseUp = (): void => {
    this.pointerDown = false;
  };

  private animate = (): void => {
    requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    if (this.state === 'running') {
      this.updateRunning(dt);
    }

    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
    this.justPressed.clear();
  };

  private updateRunning(dt: number): void {
    const level = this.currentLevel;
    if (!level) {
      return;
    }

    this.timer = Math.max(0, this.timer - dt);
    this.player.invulnerability = Math.max(0, this.player.invulnerability - dt);
    this.player.shootCooldown = Math.max(0, this.player.shootCooldown - dt);
    this.player.dashCooldown = Math.max(0, this.player.dashCooldown - dt);
    this.player.lanternCooldown = Math.max(0, this.player.lanternCooldown - dt);
    this.player.shieldCooldown = Math.max(0, this.player.shieldCooldown - dt);

    this.player.qi = clamp(this.player.qi + dt * (this.frenzy ? 5.5 : 7.2), 0, 100);
    this.alert = Math.max(0, this.alert - dt * 1.6);

    this.updateMovementAndSkills(dt);
    if (this.pointerDown) {
      this.tryShoot();
    }

    if (this.consumeKey('KeyE')) {
      this.handleInteract();
    }

    this.updateLantern(dt);
    this.updateBullets(dt);
    this.updateEnemies(dt);
    this.updateSpawner(dt);
    this.updateSpecialRules(dt);
    this.updateExtraction(dt);

    if (this.timer <= 0) {
      this.failLevel('倒计时归零，撤离失败。');
      return;
    }

    if (this.player.hp <= 0) {
      this.failLevel('生命值清零，行动中断。');
      return;
    }

    if (this.elapsed - this.lastMemeAt > 8) {
      this.emitMeme();
    }

    this.updateHud();
  }

  private updateMovementAndSkills(dt: number): void {
    const x = Number(this.keys.has('KeyD')) - Number(this.keys.has('KeyA'));
    const z = Number(this.keys.has('KeyS')) - Number(this.keys.has('KeyW'));

    const input = this.tempA.set(x, 0, z);
    if (input.lengthSq() > 1) {
      input.normalize();
    }

    const slippery = this.currentLevel?.specialRule === 'slippery';
    const desired = this.tempB.copy(input).multiplyScalar(this.player.speed);
    const moveLerp = clamp((slippery ? 2.4 : 10) * dt, 0, 1);
    this.player.velocity.lerp(desired, moveLerp);
    this.player.mesh.position.addScaledVector(this.player.velocity, dt);

    const arenaHalf = (this.currentLevel?.mapSize ?? 48) / 2 - 1.2;
    this.player.mesh.position.x = clamp(this.player.mesh.position.x, -arenaHalf, arenaHalf);
    this.player.mesh.position.z = clamp(this.player.mesh.position.z, -arenaHalf, arenaHalf);

    for (const obstacle of this.obstacles) {
      const dist = this.player.mesh.position.distanceTo(obstacle.mesh.position);
      const minDist = obstacle.radius + 0.8;
      if (dist > 0 && dist < minDist) {
        this.tempA.copy(this.player.mesh.position).sub(obstacle.mesh.position).setY(0).normalize();
        this.player.mesh.position.copy(obstacle.mesh.position).addScaledVector(this.tempA, minDist).setY(0.86);
      }
    }

    if (this.consumeAny(['ShiftLeft', 'ShiftRight']) && this.player.dashCooldown <= 0 && this.player.qi >= 18) {
      const dir = input.lengthSq() > 0 ? input.clone() : this.getAimDirection();
      this.player.mesh.position.addScaledVector(dir, 4.4);
      this.player.qi -= 18;
      this.player.dashCooldown = 2.9;
      this.player.invulnerability = 0.24;
      this.alert = clamp(this.alert + 8, 0, 100);
      this.emitMeme();
    }

    if (this.consumeKey('KeyQ') && this.player.lanternCooldown <= 0 && this.player.qi >= 24) {
      this.createLanternField();
      this.player.qi -= 24;
      this.player.lanternCooldown = 8;
      this.emitMeme('extract');
    }

    if (this.consumeKey('KeyF') && this.player.shieldCooldown <= 0 && this.player.qi >= 20) {
      this.player.shield = Math.min(70, this.player.shield + 40);
      this.player.qi -= 20;
      this.player.shieldCooldown = 9;
      this.emitMeme();
    }

    const aim = this.getAimDirection();
    this.player.mesh.rotation.y = Math.atan2(aim.x, aim.z);
  }

  private tryShoot(): void {
    if (this.state !== 'running' || this.player.shootCooldown > 0 || this.player.qi < 5) {
      return;
    }

    const direction = this.getAimDirection();
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      new THREE.MeshStandardMaterial({ color: '#ffd386', emissive: '#ff9140', emissiveIntensity: 1.7 })
    );
    mesh.castShadow = true;
    mesh.position.copy(this.player.mesh.position).setY(1.12).addScaledVector(direction, 1.08);
    this.scene.add(mesh);

    this.bullets.push({
      mesh,
      velocity: direction.multiplyScalar(29),
      life: 1.45,
      damage: 26
    });

    this.player.shootCooldown = 0.16;
    this.player.qi -= 5;
    this.alert = clamp(this.alert + 2.8, 0, 100);
  }

  private updateBullets(dt: number): void {
    for (let i = this.bullets.length - 1; i >= 0; i -= 1) {
      const bullet = this.bullets[i];
      bullet.life -= dt;
      bullet.mesh.position.addScaledVector(bullet.velocity, dt);

      let remove = bullet.life <= 0;
      if (Math.abs(bullet.mesh.position.x) > 100 || Math.abs(bullet.mesh.position.z) > 100) {
        remove = true;
      }

      for (let j = this.enemies.length - 1; j >= 0 && !remove; j -= 1) {
        const enemy = this.enemies[j];
        const hitDistance = enemy.radius + 0.3;
        if (bullet.mesh.position.distanceTo(enemy.mesh.position) < hitDistance) {
          enemy.hp -= bullet.damage;
          remove = true;
          if (enemy.hp <= 0) {
            this.removeEnemy(j);
          }
        }
      }

      if (remove) {
        this.scene.remove(bullet.mesh);
        this.bullets.splice(i, 1);
      }
    }
  }

  private updateEnemies(dt: number): void {
    const playerPos = this.player.mesh.position;

    for (const enemy of this.enemies) {
      enemy.attackTimer = Math.max(0, enemy.attackTimer - dt);

      this.tempA.copy(playerPos).sub(enemy.mesh.position).setY(0);
      const dist = this.tempA.length();
      if (dist > 0) {
        this.tempA.normalize();
      }

      const slowed = this.lantern.life > 0 && enemy.mesh.position.distanceTo(this.lantern.position) < this.lantern.radius;
      const speed = enemy.speed * (slowed ? 0.42 : 1);

      if (dist > enemy.attackRange) {
        enemy.mesh.position.addScaledVector(this.tempA, speed * dt);
      }

      enemy.mesh.lookAt(playerPos.x, enemy.mesh.position.y, playerPos.z);

      if (dist < enemy.attackRange && enemy.attackTimer <= 0) {
        this.damagePlayer(enemy.damage);
        enemy.attackTimer = enemy.attackCooldown;
      }

      if (dist > 100) {
        enemy.mesh.position.copy(this.randomSpawnPosition());
      }
    }
  }

  private updateSpawner(dt: number): void {
    const level = this.currentLevel;
    if (!level) {
      return;
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer > 0 || this.enemies.length >= level.maxEnemies) {
      return;
    }

    this.spawnEnemy(false);
    if (this.frenzy && Math.random() < 0.35 && this.enemies.length < level.maxEnemies) {
      this.spawnEnemy(false);
    }

    const speedUp = clamp(1 - this.greed * 0.0035 - this.alert * 0.0025 - (this.frenzy ? 0.2 : 0), 0.35, 1.2);
    this.spawnTimer = clamp(level.spawnEvery * speedUp, 1.4, 10);
  }

  private updateSpecialRules(dt: number): void {
    const level = this.currentLevel;
    if (!level) {
      return;
    }

    if (level.specialRule === 'gamble') {
      this.gambleTimer -= dt;
      if (this.gambleTimer <= 0) {
        this.gambleTimer = 18 + Math.random() * 7;
        this.triggerGambleEvent();
      }
    }

    if (level.specialRule === 'boss' && this.lootCollected >= level.targetLoot && !this.bossSpawned) {
      this.spawnBoss();
    }
  }

  private updateExtraction(dt: number): void {
    const level = this.currentLevel;
    if (!level || !this.extractionUnlocked || this.extractionZones.length === 0) {
      return;
    }

    if (!this.frenzy) {
      this.windowTimer -= dt;
      if (this.windowTimer <= 0) {
        if (this.windowsUsed < level.extractionWindowCount) {
          this.activeExtraction = (this.activeExtraction + 1) % this.extractionZones.length;
          this.windowsUsed += 1;
          this.windowTimer = level.extractionWindowDuration;
          this.setActiveExtraction(this.activeExtraction);
          this.showBanner('撤离窗口切换，立即转点！');
        } else {
          this.frenzy = true;
          this.showBanner('窗口耗尽，暴走阶段开启！');
          this.emitMeme();
        }
      }
    }

    const zone = this.extractionZones[this.activeExtraction];
    if (!zone) {
      return;
    }

    zone.ring.rotation.z += dt * 1.8;
    zone.beacon.position.y = 1.35 + Math.sin(this.elapsed * 2.8) * 0.3;

    const near = this.player.mesh.position.distanceTo(zone.position) < 3.2;
    const enemyNear = this.enemies.some((enemy) => enemy.mesh.position.distanceTo(this.player.mesh.position) < 4.8);

    if (near && this.isExtractionReady()) {
      this.extractionProgress = clamp(this.extractionProgress + dt * (enemyNear ? 0.62 : 1.02), 0, 3.8);
      if (this.extractionProgress >= 3.6) {
        this.finishLevel();
      }
    } else {
      this.extractionProgress = Math.max(0, this.extractionProgress - dt * 1.5);
    }
  }

  private handleInteract(): void {
    const playerPos = this.player.mesh.position;

    for (const loot of this.lootCrates) {
      if (loot.collected) {
        continue;
      }
      if (loot.mesh.position.distanceTo(playerPos) < 2.2) {
        loot.collected = true;
        loot.mesh.visible = false;
        this.lootCollected += 1;
        this.campaignLoot += 1;
        this.greed = clamp(this.greed + 8, 0, 100);
        this.alert = clamp(this.alert + 3, 0, 100);
        this.score += loot.value;
        this.emitMeme('loot');
        this.checkObjectiveAfterInteract();
        return;
      }
    }

    if (this.currentLevel?.specialRule === 'rune') {
      for (const rune of this.runes) {
        if (rune.activated) {
          continue;
        }
        if (rune.mesh.position.distanceTo(playerPos) < 2.4) {
          rune.activated = true;
          this.runesActivated += 1;
          const mat = rune.mesh.material as THREE.MeshStandardMaterial;
          mat.color.set('#84ffc5');
          mat.emissive.set('#48c48c');
          this.score += 80;
          this.emitMeme();

          if (this.runesActivated >= 3 && this.lootCollected >= (this.currentLevel?.targetLoot ?? 0)) {
            this.unlockExtraction();
          }
          return;
        }
      }
    }
  }

  private checkObjectiveAfterInteract(): void {
    const level = this.currentLevel;
    if (!level || this.lootCollected < level.targetLoot) {
      return;
    }

    if (level.specialRule === 'boss') {
      if (!this.bossSpawned) {
        this.spawnBoss();
      } else if (this.bossDefeated) {
        this.unlockExtraction();
      }
      return;
    }

    if (level.specialRule === 'rune') {
      if (this.runesActivated >= 3) {
        this.unlockExtraction();
      }
      return;
    }

    this.unlockExtraction();
  }

  private unlockExtraction(): void {
    if (this.extractionUnlocked) {
      return;
    }

    this.extractionUnlocked = true;
    this.activeExtraction = 0;
    this.windowsUsed = 1;
    this.windowTimer = this.currentLevel?.extractionWindowDuration ?? 25;
    this.setActiveExtraction(this.activeExtraction);
    this.showBanner('撤离点已开放，立刻突围！');
    this.emitMeme('extract');
  }

  private isExtractionReady(): boolean {
    const level = this.currentLevel;
    if (!level) {
      return false;
    }

    if (this.lootCollected < level.targetLoot) {
      return false;
    }

    if (level.specialRule === 'rune' && this.runesActivated < 3) {
      return false;
    }

    if (level.specialRule === 'boss' && !this.bossDefeated) {
      return false;
    }

    return true;
  }

  private updateLantern(dt: number): void {
    if (!this.lantern.mesh) {
      return;
    }

    this.lantern.life -= dt;
    this.lantern.mesh.rotation.y += dt * 0.8;
    const material = this.lantern.mesh.material as THREE.MeshStandardMaterial;
    material.opacity = clamp(this.lantern.life / 4, 0, 0.55);

    if (this.lantern.life <= 0) {
      this.scene.remove(this.lantern.mesh);
      this.lantern.mesh = null;
    }
  }

  private createLanternField(): void {
    if (this.lantern.mesh) {
      this.scene.remove(this.lantern.mesh);
    }

    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(5.8, 5.8, 0.12, 42),
      new THREE.MeshStandardMaterial({
        color: '#ffca7f',
        emissive: '#ff8f45',
        emissiveIntensity: 1.3,
        transparent: true,
        opacity: 0.52
      })
    );
    mesh.position.copy(this.player.mesh.position).setY(0.08);
    this.scene.add(mesh);

    this.lantern.mesh = mesh;
    this.lantern.position.copy(mesh.position);
    this.lantern.life = 4;
  }

  private damagePlayer(amount: number): void {
    if (this.player.invulnerability > 0) {
      return;
    }

    let remaining = amount;
    if (this.player.shield > 0) {
      const absorbed = Math.min(this.player.shield, remaining);
      this.player.shield -= absorbed;
      remaining -= absorbed;
    }

    if (remaining > 0) {
      this.player.hp = Math.max(0, this.player.hp - remaining);
    }

    this.player.invulnerability = 0.2;
    this.emitMeme('hurt');
  }

  private triggerGambleEvent(): void {
    const roll = Math.random();

    if (roll < 0.33) {
      this.score += 180;
      this.player.qi = clamp(this.player.qi + 20, 0, 100);
      this.showBanner('赌坊事件：鸿运加持，分数暴涨！');
      return;
    }

    if (roll < 0.66) {
      this.spawnEnemy(false);
      this.spawnEnemy(false);
      this.greed = clamp(this.greed + 12, 0, 100);
      this.alert = clamp(this.alert + 10, 0, 100);
      this.showBanner('赌坊事件：风声走漏，敌潮压境！');
      return;
    }

    this.player.hp = clamp(this.player.hp + 16, 0, this.player.maxHp);
    this.score += 90;
    this.showBanner('赌坊事件：小赚一笔并回复生命。');
  }

  private finishLevel(): void {
    const level = this.currentLevel;
    if (!level || this.state !== 'running') {
      return;
    }

    const timeBonus = Math.floor(this.timer * 4);
    const killBonus = this.kills * 36;
    const extractionBonus = this.frenzy ? 340 : 260;
    const riskBonus = Math.floor(this.greed * 4 + this.alert * 2);
    const totalBonus = timeBonus + killBonus + extractionBonus + riskBonus;

    this.score += totalBonus;
    this.campaignKills += this.kills;
    this.campaignMaxGreed = Math.max(this.campaignMaxGreed, this.greed);

    const next = this.currentLevelIndex + 1;
    const hasNext = next < LEVELS.length;

    this.state = 'levelComplete';
    this.showOverlay(
      '关卡突破',
      `第 ${level.id} 关完成：${level.name}`,
      `本关计分：\n生存奖励 ${timeBonus}\n击败奖励 ${killBonus}\n撤离奖励 ${extractionBonus}\n风险加成 ${riskBonus}\n\n总加成 ${totalBonus}\n当前总分 ${this.score}`,
      hasNext ? '进入下一关' : '查看总评',
      () => {
        if (hasNext) {
          this.startLevel(next);
        } else {
          this.finishCampaign();
        }
      }
    );
  }

  private failLevel(reason: string): void {
    if (this.state !== 'running') {
      return;
    }

    this.state = 'gameOver';
    this.showOverlay('行动失败', `第 ${this.currentLevel?.id ?? '-'} 关失守`, `${reason}\n\n当前总分：${this.score}`, '重试本关', () => {
      this.startLevel(this.currentLevelIndex);
    });
  }

  private finishCampaign(): void {
    const rank =
      this.score >= 9000 ? '赤焰天马' : this.score >= 7000 ? '金鬃统领' : this.score >= 5200 ? '灯市猎手' : '庙会新兵';

    this.state = 'campaignComplete';
    this.showOverlay(
      '新春战报',
      `五关通关 · 评级 ${rank}`,
      `最终计分：${this.score}\n总击败：${this.campaignKills}\n总战利品：${this.campaignLoot}\n最高贪婪值：${Math.round(this.campaignMaxGreed)}`,
      '再来一局',
      () => this.startCampaign()
    );
  }

  private startCampaign(): void {
    this.score = 0;
    this.campaignKills = 0;
    this.campaignLoot = 0;
    this.campaignMaxGreed = 0;
    this.startLevel(0);
  }

  private startLevel(index: number): void {
    if (index < 0 || index >= LEVELS.length) {
      this.finishCampaign();
      return;
    }

    this.clearLevel();

    this.currentLevelIndex = index;
    this.currentLevel = LEVELS[index];

    const level = this.currentLevel;
    this.applyPalette(level);
    this.buildArena(level);
    this.spawnLoot(level);
    if (level.specialRule === 'rune') {
      this.spawnRunes(level);
    }
    this.createExtractionZones(level);
    this.spawnEnemies(level.initialEnemies);

    this.player.mesh.position.set(0, 0.86, 0);
    this.player.velocity.set(0, 0, 0);
    this.player.hp = this.player.maxHp;
    this.player.shield = 0;
    this.player.qi = 100;
    this.player.invulnerability = 0;
    this.player.shootCooldown = 0;
    this.player.dashCooldown = 0;
    this.player.lanternCooldown = 0;
    this.player.shieldCooldown = 0;

    this.timer = level.timeLimit;
    this.spawnTimer = 2;
    this.gambleTimer = 14;

    this.lootCollected = 0;
    this.kills = 0;
    this.greed = 0;
    this.alert = 0;

    this.extractionUnlocked = false;
    this.extractionProgress = 0;
    this.activeExtraction = -1;
    this.windowsUsed = 0;
    this.windowTimer = 0;
    this.frenzy = false;

    this.runesActivated = 0;
    this.bossSpawned = false;
    this.bossDefeated = false;

    this.state = 'running';
    this.hideOverlay();
    this.showBanner(`第 ${level.id} 关：${level.name} · ${level.subtitle}`, 2500);
    this.emitMeme();
    this.updateHud();
  }

  private applyPalette(level: LevelConfig): void {
    this.scene.background = new THREE.Color(level.palette.fog);
    this.scene.fog = new THREE.FogExp2(level.palette.fog, 0.017);
    this.ambientLight.color.set(level.palette.ambient);
    this.directionalLight.color.set(level.palette.directional);
  }

  private buildArena(level: LevelConfig): void {
    const half = level.mapSize / 2;

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(level.mapSize, level.mapSize),
      new THREE.MeshStandardMaterial({ color: level.palette.ground, roughness: 0.92, metalness: 0.06 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
    this.envObjects.push(ground);

    const wallMaterial = new THREE.MeshStandardMaterial({ color: '#502014', roughness: 0.84, metalness: 0.12 });
    const wallDefs: Array<[number, number, number, number, number, number]> = [
      [level.mapSize + 2, 3.5, 1.2, 0, 1.75, half + 0.6],
      [level.mapSize + 2, 3.5, 1.2, 0, 1.75, -half - 0.6],
      [1.2, 3.5, level.mapSize + 2, half + 0.6, 1.75, 0],
      [1.2, 3.5, level.mapSize + 2, -half - 0.6, 1.75, 0]
    ];

    for (const [sx, sy, sz, px, py, pz] of wallDefs) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), wallMaterial);
      wall.position.set(px, py, pz);
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.scene.add(wall);
      this.envObjects.push(wall);
    }

    const obstacleMaterial = new THREE.MeshStandardMaterial({ color: '#6e2915', roughness: 0.8, metalness: 0.14 });
    for (let i = 0; i < level.obstacleCount; i += 1) {
      const radius = 0.8 + Math.random() * 0.9;
      const obstacle = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.2, 1.75, 10), obstacleMaterial);
      obstacle.position.copy(this.randomPosition(level.mapSize, 4)).setY(0.88);
      obstacle.castShadow = true;
      obstacle.receiveShadow = true;
      this.scene.add(obstacle);
      this.envObjects.push(obstacle);
      this.obstacles.push({ mesh: obstacle, radius: radius + 0.35 });
    }

    for (let i = 0; i < 4; i += 1) {
      const angle = (Math.PI * 2 * i) / 4;
      const statue = this.createHorseStatue(level.palette.accent);
      statue.position.set(Math.cos(angle) * (half - 3), 0, Math.sin(angle) * (half - 3));
      statue.rotation.y = -angle;
      this.scene.add(statue);
      this.envObjects.push(statue);
    }
  }

  private spawnLoot(level: LevelConfig): void {
    const total = level.targetLoot + 2;
    for (let i = 0; i < total; i += 1) {
      const crate = this.createLootCrate();
      crate.position.copy(this.randomPosition(level.mapSize, 4.5)).setY(0.64);
      this.scene.add(crate);
      this.lootCrates.push({
        mesh: crate,
        value: 120 + Math.floor(Math.random() * 130),
        collected: false
      });
    }
  }

  private spawnRunes(level: LevelConfig): void {
    for (let i = 0; i < 3; i += 1) {
      const angle = (Math.PI * 2 * i) / 3;
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.65, 2.3, 6),
        new THREE.MeshStandardMaterial({ color: '#d9af67', emissive: '#7a5a2c', emissiveIntensity: 0.7 })
      );
      mesh.position.set(Math.cos(angle) * (level.mapSize * 0.22), 1.2, Math.sin(angle) * (level.mapSize * 0.22));
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.runes.push({ mesh, activated: false });
    }
  }

  private createExtractionZones(level: LevelConfig): void {
    const half = level.mapSize / 2 - 4.5;
    const points = [
      new THREE.Vector3(half, 0, half),
      new THREE.Vector3(-half, 0, half),
      new THREE.Vector3(half, 0, -half)
    ];

    for (const point of points) {
      const group = new THREE.Group();
      group.position.copy(point);
      group.visible = false;

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.7, 0.14, 12, 40),
        new THREE.MeshStandardMaterial({ color: '#856952', emissive: '#654734', emissiveIntensity: 0.6 })
      );
      ring.rotation.x = Math.PI / 2;

      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 2.4, 10),
        new THREE.MeshStandardMaterial({
          color: '#ffd89e',
          emissive: '#ff9e4d',
          emissiveIntensity: 1.6,
          transparent: true,
          opacity: 0.7
        })
      );
      beacon.position.y = 1.35;

      group.add(ring, beacon);
      this.scene.add(group);
      this.extractionZones.push({ group, ring, beacon, position: point.clone() });
    }
  }

  private setActiveExtraction(index: number): void {
    for (let i = 0; i < this.extractionZones.length; i += 1) {
      const zone = this.extractionZones[i];
      zone.group.visible = this.extractionUnlocked;
      const mat = zone.ring.material as THREE.MeshStandardMaterial;
      if (i === index) {
        mat.color.set('#f8d58d');
        mat.emissive.set('#f29f4d');
      } else {
        mat.color.set('#856952');
        mat.emissive.set('#654734');
      }
    }
  }

  private spawnEnemies(count: number): void {
    for (let i = 0; i < count; i += 1) {
      this.spawnEnemy(false);
    }
  }

  private spawnEnemy(isBoss: boolean): void {
    const level = this.currentLevel;
    if (!level) {
      return;
    }

    const mesh = this.createEnemyModel(isBoss);
    mesh.position.copy(this.randomSpawnPosition()).setY(isBoss ? 1.42 : 0.94);
    this.scene.add(mesh);

    const hp = (isBoss ? 860 : 88) * level.enemyHpScale;
    const speed = (isBoss ? 4.1 : 3.2) + level.id * 0.22;
    const damage = (isBoss ? 22 : 11) * level.enemyDamageScale;

    this.enemies.push({
      mesh,
      hp,
      speed,
      damage,
      radius: isBoss ? 1.35 : 0.74,
      attackRange: isBoss ? 2.1 : 1.35,
      attackCooldown: isBoss ? 0.72 : 1.05,
      attackTimer: 0,
      isBoss
    });
  }

  private spawnBoss(): void {
    if (this.bossSpawned) {
      return;
    }
    this.bossSpawned = true;
    this.spawnEnemy(true);
    this.showBanner('赤霄年兽·马相 登场！');
    this.emitMeme('boss');
  }

  private removeEnemy(index: number): void {
    const enemy = this.enemies[index];
    if (!enemy) {
      return;
    }

    this.scene.remove(enemy.mesh);
    this.enemies.splice(index, 1);

    this.kills += 1;
    this.score += enemy.isBoss ? 900 : 60;
    this.emitMeme('kill');

    if (enemy.isBoss) {
      this.bossDefeated = true;
      this.showBanner('Boss 已击溃，撤离权限开放！');
      if (this.lootCollected >= (this.currentLevel?.targetLoot ?? 0)) {
        this.unlockExtraction();
      }
    }
  }

  private clearLevel(): void {
    for (const object of this.envObjects) {
      this.scene.remove(object);
    }
    this.envObjects = [];
    this.obstacles = [];

    for (const enemy of this.enemies) {
      this.scene.remove(enemy.mesh);
    }
    this.enemies = [];

    for (const bullet of this.bullets) {
      this.scene.remove(bullet.mesh);
    }
    this.bullets = [];

    for (const loot of this.lootCrates) {
      this.scene.remove(loot.mesh);
    }
    this.lootCrates = [];

    for (const rune of this.runes) {
      this.scene.remove(rune.mesh);
    }
    this.runes = [];

    for (const zone of this.extractionZones) {
      this.scene.remove(zone.group);
    }
    this.extractionZones = [];

    if (this.lantern.mesh) {
      this.scene.remove(this.lantern.mesh);
      this.lantern.mesh = null;
    }
    this.lantern.life = 0;
  }

  private updateCamera(dt: number): void {
    const desired = this.tempA.copy(this.player.mesh.position).add(this.cameraOffset);
    const lerp = 1 - Math.exp(-dt * 5);
    this.camera.position.lerp(desired, lerp);
    this.camera.lookAt(this.player.mesh.position.x, 0.8, this.player.mesh.position.z);
  }

  private emitMeme(key?: EventMemeKey): void {
    if (this.elapsed - this.lastMemeAt < 1.1) {
      return;
    }

    const pool = key ? EVENT_MEMES[key] : MEME_LINES;
    this.ui.memeToast.textContent = pickRandom(pool);
    this.ui.memeToast.classList.add('show');

    if (this.memeHideTimer !== null) {
      window.clearTimeout(this.memeHideTimer);
    }
    this.memeHideTimer = window.setTimeout(() => {
      this.ui.memeToast.classList.remove('show');
    }, 2200);

    this.lastMemeAt = this.elapsed;
  }

  private showBanner(text: string, duration = 1900): void {
    this.ui.extractBanner.textContent = text;
    this.ui.extractBanner.classList.add('visible');

    if (this.bannerHideTimer !== null) {
      window.clearTimeout(this.bannerHideTimer);
    }
    this.bannerHideTimer = window.setTimeout(() => {
      this.ui.extractBanner.classList.remove('visible');
    }, duration);
  }

  private getAimDirection(): THREE.Vector3 {
    this.raycaster.setFromCamera(this.mouseNdc, this.camera);
    const point = new THREE.Vector3();

    if (this.raycaster.ray.intersectPlane(this.groundPlane, point)) {
      point.sub(this.player.mesh.position).setY(0);
      if (point.lengthSq() < 0.0001) {
        return new THREE.Vector3(0, 0, -1);
      }
      return point.normalize();
    }

    return new THREE.Vector3(0, 0, -1);
  }

  private updateHud(): void {
    const level = this.currentLevel;
    this.ui.level.textContent = level ? `${level.id} / ${LEVELS.length}` : '-';
    this.ui.health.textContent = `${Math.round(this.player.hp)} / ${this.player.maxHp}`;
    this.ui.shield.textContent = `${Math.round(this.player.shield)}`;
    this.ui.qi.textContent = `${Math.round(this.player.qi)}`;
    this.ui.score.textContent = `${Math.round(this.score)}`;

    this.ui.greed.textContent = `${Math.round(this.greed)}`;
    this.ui.alert.textContent = `${Math.round(this.alert)}`;
    this.ui.window.textContent = this.extractionUnlocked
      ? this.frenzy
        ? '暴走阶段'
        : `${this.windowsUsed} / ${level?.extractionWindowCount ?? '-'}`
      : '未开启';

    this.ui.loot.textContent = `${this.lootCollected} / ${level?.targetLoot ?? 0}`;
    this.ui.kills.textContent = `${this.kills}`;
    this.ui.timer.textContent = formatTime(this.timer);
    this.ui.objective.textContent = this.currentObjectiveText();
  }

  private currentObjectiveText(): string {
    const level = this.currentLevel;
    if (!level) {
      return '等待行动...';
    }

    if (!this.extractionUnlocked) {
      if (this.lootCollected < level.targetLoot) {
        return `搜集战利品：${this.lootCollected}/${level.targetLoot}`;
      }
      if (level.specialRule === 'rune' && this.runesActivated < 3) {
        return `激活春联符柱：${this.runesActivated}/3`;
      }
      if (level.specialRule === 'boss' && !this.bossDefeated) {
        return this.bossSpawned ? '击败赤霄年兽·马相' : '继续搜刮，准备触发 Boss';
      }
      return '等待撤离点激活';
    }

    return `前往撤离点读条：${this.extractionProgress.toFixed(1)} / 3.6`;
  }

  private showIntroOverlay(): void {
    this.showOverlay(
      '新春特别行动',
      '赤焰马年：新春搜打撤',
      'WASD 移动，鼠标左键射击，Shift 冲刺，Q 灯阵，F 福盾，E 搜刮。\n\n完成五关搜打撤，冲击最终高分！',
      '开始行动',
      () => this.startCampaign()
    );
  }

  private showOverlay(kicker: string, title: string, body: string, actionText: string, onAction: () => void): void {
    this.ui.overlay.style.display = 'grid';
    this.ui.overlayKicker.textContent = kicker;
    this.ui.overlayTitle.textContent = title;
    this.ui.overlayBody.textContent = body;
    this.ui.overlayAction.textContent = actionText;
    this.overlayActionHandler = onAction;
  }

  private hideOverlay(): void {
    this.ui.overlay.style.display = 'none';
  }

  private createPlayerModel(): THREE.Group {
    const group = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.52, 0.8, 5, 10),
      new THREE.MeshStandardMaterial({ color: '#f4ca82', roughness: 0.35, metalness: 0.25 })
    );
    body.castShadow = true;

    const robe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.68, 1.18, 12),
      new THREE.MeshStandardMaterial({ color: '#7b1810', roughness: 0.58, metalness: 0.1 })
    );
    robe.position.y = -0.33;
    robe.castShadow = true;

    const crest = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.56, 8),
      new THREE.MeshStandardMaterial({ color: '#ff8f49', emissive: '#ff6f3f', emissiveIntensity: 0.9 })
    );
    crest.position.set(0, 0.92, 0.22);
    crest.rotation.x = Math.PI / 2;

    group.add(body, robe, crest);
    group.position.set(0, 0.86, 0);
    return group;
  }

  private createEnemyModel(isBoss: boolean): THREE.Group {
    const group = new THREE.Group();
    const size = isBoss ? 1.18 : 0.64;

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(size * 1.2, size * 1.3, size * 1.1),
      new THREE.MeshStandardMaterial({ color: isBoss ? '#6d1916' : '#57221a', roughness: 0.66, metalness: 0.2 })
    );
    body.castShadow = true;
    body.receiveShadow = true;

    const horn = new THREE.Mesh(
      new THREE.ConeGeometry(size * 0.25, size * 0.72, 6),
      new THREE.MeshStandardMaterial({ color: '#f6b76c', emissive: '#d37f43', emissiveIntensity: isBoss ? 1.2 : 0.7 })
    );
    horn.position.set(0, size * 0.95, 0.2);
    horn.rotation.x = Math.PI / 2;

    group.add(body, horn);
    return group;
  }

  private createLootCrate(): THREE.Group {
    const group = new THREE.Group();

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.5, 0.84),
      new THREE.MeshStandardMaterial({ color: '#a1381f', roughness: 0.64, metalness: 0.24 })
    );
    box.castShadow = true;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.06, 8, 24),
      new THREE.MeshStandardMaterial({ color: '#f2ce86', emissive: '#9a652f', emissiveIntensity: 0.72 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.28;

    group.add(box, ring);
    return group;
  }

  private createHorseStatue(accentColor: string): THREE.Group {
    const group = new THREE.Group();

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.2, 0.75, 10),
      new THREE.MeshStandardMaterial({ color: '#4d2317', roughness: 0.82, metalness: 0.15 })
    );
    base.position.y = 0.36;
    base.castShadow = true;

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.8, 0.58),
      new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.45, metalness: 0.35 })
    );
    body.position.y = 1.02;
    body.castShadow = true;

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.48, 0.48),
      new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.45, metalness: 0.35 })
    );
    head.position.set(0.66, 1.3, 0);
    head.castShadow = true;

    group.add(base, body, head);
    return group;
  }

  private randomSpawnPosition(): THREE.Vector3 {
    const size = this.currentLevel?.mapSize ?? 50;
    const half = size / 2 - 2;
    const side = Math.floor(Math.random() * 4);

    if (side === 0) {
      return new THREE.Vector3(-half, 0, (Math.random() - 0.5) * size * 0.86);
    }
    if (side === 1) {
      return new THREE.Vector3(half, 0, (Math.random() - 0.5) * size * 0.86);
    }
    if (side === 2) {
      return new THREE.Vector3((Math.random() - 0.5) * size * 0.86, 0, -half);
    }
    return new THREE.Vector3((Math.random() - 0.5) * size * 0.86, 0, half);
  }

  private randomPosition(mapSize: number, margin: number): THREE.Vector3 {
    const half = mapSize / 2 - margin;
    return new THREE.Vector3((Math.random() * 2 - 1) * half, 0, (Math.random() * 2 - 1) * half);
  }

  private consumeKey(code: string): boolean {
    if (!this.justPressed.has(code)) {
      return false;
    }
    this.justPressed.delete(code);
    return true;
  }

  private consumeAny(codes: string[]): boolean {
    for (const code of codes) {
      if (this.consumeKey(code)) {
        return true;
      }
    }
    return false;
  }

  private getUI<T extends HTMLElement = HTMLElement>(selector: string): T {
    const node = document.querySelector<T>(selector);
    if (!node) {
      throw new Error(`Missing required UI node: ${selector}`);
    }
    return node;
  }
}
