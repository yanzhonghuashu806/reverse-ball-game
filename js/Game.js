/**
 * Game.js - 队员A
 * 游戏主逻辑，协调所有模块
 * 依赖: Ball, World, InputHandler, Gravity, ScoreManager, Renderer, Effects, Audio, CONFIG
 */

class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.state = 'menu';  // 'menu' | 'playing' | 'paused' | 'gameover'
    this.ball = null;
    this.world = null;
    this.inputHandler = null;
    this.scoreManager = null;
    this.renderer = null;
    this.effects = null;
    this.audio = null;
    this.animFrameId = null;
    this.lastTimestamp = 0;
    this.lastLayerIndex = -1;  // 上一次通过的层索引（防止重复触发）
    this.prevWorldRotation = 0;
    this.diskPassEventId = 0;
    this.lastPassedDiskLayerIndex = null;
    this.ui = null;
    this.uiCache = { score: null, layer: null, bestLayer: null, bestScore: null };
    this.chainCount = 0;
    this.chainLastTimeMs = 0;
    this.chainTimerId = null;
    this.selectedSkins = null;
    this.skinOverrides = { disk: null, ball: null, cylinder: null };
    this.diskBreakSoundSrc = null;
    this.diskBreakSoundEnabled = true;
    this.praiseSoundEnabled = true;
  }

  /** 初始化游戏 */
  init() {
    // 创建各子模块实例
    this.ball = new Ball(CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT - 100);
    this.world = new World();
    this.scoreManager = new ScoreManager();
    this.effects = new Effects(this.canvas);
    this.audio = new Audio();
    this.renderer = new Renderer3D(this.canvas);
    this.inputHandler = new InputHandler(this.canvas, (direction) => this.onRotate(direction));
    this.effects.updateGravityTheme(-1);

    // 加载存储数据
    this.scoreManager.loadStoredData();
    this._initUI();
    this._initSkins();
    this._initSoundPanel();
    this._updateUI();

    // 渲染开始菜单
    this.renderer.render(this.getState());
  }

  _initUI() {
    this.ui = {
      scoreValue: document.getElementById('scoreValue'),
      layerValue: document.getElementById('layerValue'),
      bestLayerValue: document.getElementById('bestLayerValue'),
      menuBestLayer: document.getElementById('menuBestLayer'),
      menuBestScore: document.getElementById('menuBestScore'),
      comboIndicator: document.getElementById('comboIndicator'),
      soundBtn: document.getElementById('soundBtn'),
      soundPanel: document.getElementById('soundPanel'),
      soundCloseBtn: document.getElementById('soundCloseBtn'),
      diskBreakSoundToggleBtn: document.getElementById('diskBreakSoundToggleBtn'),
      praiseSoundToggleBtn: document.getElementById('praiseSoundToggleBtn'),
      skinBtn: document.getElementById('skinBtn'),
      skinPanel: document.getElementById('skinPanel'),
      skinCloseBtn: document.getElementById('skinCloseBtn')
    };
    if (this.ui.comboIndicator) {
      this.ui.comboText = this.ui.comboIndicator.querySelector('.multiplier') || this.ui.comboIndicator;
    }
  }

  _initSkins() {
    this.selectedSkins = this._loadSkins();
    this.skinOverrides = this._loadSkinOverrides();
    this._applySkins();
    this._refreshSkinSelectionUI();

    if (this.ui && this.ui.skinBtn) {
      this.ui.skinBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._toggleSkinPanel();
      });
    }
    if (this.ui && this.ui.skinCloseBtn) {
      this.ui.skinCloseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._hideSkinPanel();
      });
    }
    if (this.ui && this.ui.skinPanel) {
      this.ui.skinPanel.addEventListener('click', (e) => e.stopPropagation());
      const options = Array.from(this.ui.skinPanel.querySelectorAll('.skin-option'));
      for (const btn of options) {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const host = btn.closest('.skin-options');
          const category = host && host.dataset ? host.dataset.category : null;
          const value = btn.dataset ? btn.dataset.value : null;
          if (!category || !value) return;
          if (value === 'random') {
            this.selectedSkins = { ...(this.selectedSkins || {}), [category]: value };
            const nextOverrides = { ...(this.skinOverrides || {}) };
            if (category === 'disk') nextOverrides.disk = this._generateRandomDiskSkin();
            if (category === 'ball') nextOverrides.ball = this._generateRandomBallSkin();
            if (category === 'cylinder') nextOverrides.cylinder = this._generateRandomCylinderSkin();
            this.skinOverrides = nextOverrides;
            this._saveSkins(this.selectedSkins);
            this._saveSkinOverrides(this.skinOverrides);
            this._applySkins();
            this._refreshSkinSelectionUI();
            return;
          }
          this.selectedSkins = { ...(this.selectedSkins || {}), [category]: value };
          this._saveSkins(this.selectedSkins);
          this._applySkins();
          this._refreshSkinSelectionUI();
        });
      }
    }

    document.addEventListener('click', () => {
      if (this.ui && this.ui.skinPanel && !this.ui.skinPanel.classList.contains('hidden')) {
        this._hideSkinPanel();
      }
    });
  }

  _initSoundPanel() {
    this.diskBreakSoundSrc = this._loadDiskBreakSound();
    if (this.audio && this.audio.setDiskBreakSoundSource) this.audio.setDiskBreakSoundSource(this.diskBreakSoundSrc);
    this.diskBreakSoundEnabled = this._loadDiskBreakSoundEnabled();
    if (this.audio && this.audio.setDiskBreakSoundEnabled) this.audio.setDiskBreakSoundEnabled(this.diskBreakSoundEnabled);
    this.praiseSoundEnabled = this._loadPraiseSoundEnabled();
    if (this.audio && this.audio.setPraiseSoundEnabled) this.audio.setPraiseSoundEnabled(this.praiseSoundEnabled);
    this._refreshSoundSelectionUI();

    if (this.ui && this.ui.soundBtn) {
      this.ui.soundBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._toggleSoundPanel();
      });
    }
    if (this.ui && this.ui.diskBreakSoundToggleBtn) {
      this.ui.diskBreakSoundToggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.diskBreakSoundEnabled = !this.diskBreakSoundEnabled;
        if (this.audio && this.audio.setDiskBreakSoundEnabled) this.audio.setDiskBreakSoundEnabled(this.diskBreakSoundEnabled);
        this._saveDiskBreakSoundEnabled(this.diskBreakSoundEnabled);
        this._refreshSoundSelectionUI();
      });
    }
    if (this.ui && this.ui.praiseSoundToggleBtn) {
      this.ui.praiseSoundToggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.praiseSoundEnabled = !this.praiseSoundEnabled;
        if (this.audio && this.audio.setPraiseSoundEnabled) this.audio.setPraiseSoundEnabled(this.praiseSoundEnabled);
        this._savePraiseSoundEnabled(this.praiseSoundEnabled);
        this._refreshSoundSelectionUI();
      });
    }
    if (this.ui && this.ui.soundCloseBtn) {
      this.ui.soundCloseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._hideSoundPanel();
      });
    }
    if (this.ui && this.ui.soundPanel) {
      this.ui.soundPanel.addEventListener('click', (e) => e.stopPropagation());
      const options = Array.from(this.ui.soundPanel.querySelectorAll('.sound-option'));
      for (const btn of options) {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const src = btn.dataset ? btn.dataset.src : null;
          if (!src) return;
          this.diskBreakSoundSrc = src;
          this._saveDiskBreakSound(src);
          if (this.audio && this.audio.setDiskBreakSoundSource) this.audio.setDiskBreakSoundSource(src);
          if (this.audio && this.audio.playDiskBreakSound) this.audio.playDiskBreakSound();
          this._refreshSoundSelectionUI();
        });
      }
    }
    document.addEventListener('click', () => {
      if (this.ui && this.ui.soundPanel && !this.ui.soundPanel.classList.contains('hidden')) {
        this._hideSoundPanel();
      }
    });
  }

  _loadDiskBreakSound() {
    const keys = (CONFIG && CONFIG.STORAGE_KEYS) ? CONFIG.STORAGE_KEYS : {};
    const def = 'audio/冰块碎裂.mp3';
    const v = keys.DISK_BREAK_SOUND ? Utils.storageGet(keys.DISK_BREAK_SOUND) : null;
    if (!v) {
      if (keys.DISK_BREAK_SOUND) Utils.storageSet(keys.DISK_BREAK_SOUND, def);
      return def;
    }
    return v;
  }

  _loadDiskBreakSoundEnabled() {
    const keys = (CONFIG && CONFIG.STORAGE_KEYS) ? CONFIG.STORAGE_KEYS : {};
    const v = keys.DISK_BREAK_SOUND_ENABLED ? Utils.storageGet(keys.DISK_BREAK_SOUND_ENABLED) : null;
    if (v === null) {
      if (keys.DISK_BREAK_SOUND_ENABLED) Utils.storageSet(keys.DISK_BREAK_SOUND_ENABLED, 'true');
      return true;
    }
    return v === 'true';
  }

  _saveDiskBreakSound(src) {
    const keys = (CONFIG && CONFIG.STORAGE_KEYS) ? CONFIG.STORAGE_KEYS : {};
    if (!keys.DISK_BREAK_SOUND) return;
    Utils.storageSet(keys.DISK_BREAK_SOUND, src);
  }

  _saveDiskBreakSoundEnabled(enabled) {
    const keys = (CONFIG && CONFIG.STORAGE_KEYS) ? CONFIG.STORAGE_KEYS : {};
    if (!keys.DISK_BREAK_SOUND_ENABLED) return;
    Utils.storageSet(keys.DISK_BREAK_SOUND_ENABLED, String(!!enabled));
  }

  _loadPraiseSoundEnabled() {
    const keys = (CONFIG && CONFIG.STORAGE_KEYS) ? CONFIG.STORAGE_KEYS : {};
    const v = keys.PRAISE_SOUND_ENABLED ? Utils.storageGet(keys.PRAISE_SOUND_ENABLED) : null;
    if (v === null) {
      if (keys.PRAISE_SOUND_ENABLED) Utils.storageSet(keys.PRAISE_SOUND_ENABLED, 'true');
      return true;
    }
    return v === 'true';
  }

  _savePraiseSoundEnabled(enabled) {
    const keys = (CONFIG && CONFIG.STORAGE_KEYS) ? CONFIG.STORAGE_KEYS : {};
    if (!keys.PRAISE_SOUND_ENABLED) return;
    Utils.storageSet(keys.PRAISE_SOUND_ENABLED, String(!!enabled));
  }

  _refreshSoundSelectionUI() {
    if (!this.ui || !this.ui.soundPanel) return;
    if (this.ui.diskBreakSoundToggleBtn) this.ui.diskBreakSoundToggleBtn.textContent = this.diskBreakSoundEnabled ? '🔊' : '🔇';
    if (this.ui.praiseSoundToggleBtn) this.ui.praiseSoundToggleBtn.textContent = this.praiseSoundEnabled ? '🔊' : '🔇';
    const anyEnabled = !!this.diskBreakSoundEnabled || !!this.praiseSoundEnabled;
    if (this.ui.soundBtn) this.ui.soundBtn.textContent = anyEnabled ? '🔊' : '🔇';
    const buttons = Array.from(this.ui.soundPanel.querySelectorAll('.sound-option'));
    for (const btn of buttons) {
      btn.classList.remove('selected');
      if (btn.dataset && btn.dataset.src === this.diskBreakSoundSrc) btn.classList.add('selected');
    }
  }

  _toggleSoundPanel() {
    if (!this.ui || !this.ui.soundPanel) return;
    if (this.ui.soundPanel.classList.contains('hidden')) this.ui.soundPanel.classList.remove('hidden');
    else this.ui.soundPanel.classList.add('hidden');
  }

  _hideSoundPanel() {
    if (!this.ui || !this.ui.soundPanel) return;
    this.ui.soundPanel.classList.add('hidden');
  }

  _loadSkins() {
    const defaultsBase = (CONFIG && CONFIG.DEFAULT_SKINS) ? CONFIG.DEFAULT_SKINS : { disk: 'blue', ball: 'yellow', cylinder: 'gray' };
    const defaults = { ...(defaultsBase || {}), background: 'default' };
    const keys = (CONFIG && CONFIG.STORAGE_KEYS) ? CONFIG.STORAGE_KEYS : {};
    let disk = Utils.storageGet(keys.DISK_SKIN) || defaults.disk;
    const ball = Utils.storageGet(keys.BALL_SKIN) || defaults.ball;
    const cylinder = Utils.storageGet(keys.CYLINDER_SKIN) || defaults.cylinder;
    const background = Utils.storageGet(keys.BG_SKIN) || defaults.background;
    let bg = background;
    if (bg === 'morandi') bg = 'macaron';
    if (disk === 'neonBlue') disk = 'blue';
    if (disk === 'neonGreen') disk = 'green';
    if (disk === 'mono') disk = 'purple';
    return { disk, ball, cylinder, background: bg };
  }

  _loadSkinOverrides() {
    const keys = (CONFIG && CONFIG.STORAGE_KEYS) ? CONFIG.STORAGE_KEYS : {};
    const readJson = (key) => {
      if (!key) return null;
      try {
        const raw = Utils.storageGet(key);
        if (!raw) return null;
        const v = JSON.parse(raw);
        return v && typeof v === 'object' ? v : null;
      } catch (e) {
        return null;
      }
    };
    return {
      disk: readJson(keys.DISK_RANDOM),
      ball: readJson(keys.BALL_RANDOM),
      cylinder: readJson(keys.CYLINDER_RANDOM)
    };
  }

  _saveSkinOverrides(overrides) {
    if (!overrides) return;
    const keys = (CONFIG && CONFIG.STORAGE_KEYS) ? CONFIG.STORAGE_KEYS : {};
    const writeJson = (key, value) => {
      if (!key) return;
      if (!value) {
        Utils.storageRemove(key);
        return;
      }
      Utils.storageSet(key, JSON.stringify(value));
    };
    writeJson(keys.DISK_RANDOM, overrides.disk);
    writeJson(keys.BALL_RANDOM, overrides.ball);
    writeJson(keys.CYLINDER_RANDOM, overrides.cylinder);
  }

  _randInt(min, max) {
    return Math.floor(min + Math.random() * (max - min + 1));
  }

  _hslToHex(h, s, l) {
    const hf = ((h % 360) + 360) % 360;
    const sf = Math.max(0, Math.min(100, s)) / 100;
    const lf = Math.max(0, Math.min(100, l)) / 100;
    const c = (1 - Math.abs(2 * lf - 1)) * sf;
    const x = c * (1 - Math.abs(((hf / 60) % 2) - 1));
    const m = lf - c / 2;
    let r = 0, g = 0, b = 0;
    if (hf < 60) { r = c; g = x; b = 0; }
    else if (hf < 120) { r = x; g = c; b = 0; }
    else if (hf < 180) { r = 0; g = c; b = x; }
    else if (hf < 240) { r = 0; g = x; b = c; }
    else if (hf < 300) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }
    const to255 = (v) => Math.max(0, Math.min(255, Math.round((v + m) * 255)));
    const rr = to255(r);
    const gg = to255(g);
    const bb = to255(b);
    return (rr << 16) | (gg << 8) | bb;
  }

  _generateRandomDiskSkin() {
    const h1 = this._randInt(0, 359);
    const h2 = (h1 + this._randInt(110, 210)) % 360;
    const safeColor = this._hslToHex(h1, this._randInt(78, 96), this._randInt(54, 62));
    const dangerColor = this._hslToHex(h2, this._randInt(78, 96), this._randInt(42, 52));
    return {
      safe: { color: safeColor, emissive: safeColor, emissiveIntensity: 0.76 },
      danger: { color: dangerColor, emissive: dangerColor, emissiveIntensity: 0.4 }
    };
  }

  _generateRandomBallSkin() {
    const h = this._randInt(0, 359);
    const color = this._hslToHex(h, this._randInt(75, 95), this._randInt(50, 62));
    return { color, emissive: color, emissiveIntensity: 0.22, metalness: 0.0, roughness: 0.62 };
  }

  _generateRandomCylinderSkin() {
    const h = this._randInt(0, 359);
    const s = this._randInt(18, 45);
    const l = this._randInt(26, 48);
    const color = this._hslToHex(h, s, l);
    return { color, metalness: 0.16, roughness: 0.38 };
  }

  _saveSkins(skins) {
    if (!skins) return;
    const keys = (CONFIG && CONFIG.STORAGE_KEYS) ? CONFIG.STORAGE_KEYS : {};
    if (keys.DISK_SKIN) Utils.storageSet(keys.DISK_SKIN, skins.disk);
    if (keys.BALL_SKIN) Utils.storageSet(keys.BALL_SKIN, skins.ball);
    if (keys.CYLINDER_SKIN) Utils.storageSet(keys.CYLINDER_SKIN, skins.cylinder);
    if (keys.BG_SKIN) Utils.storageSet(keys.BG_SKIN, skins.background);
  }

  _applySkins() {
    if (!this.renderer || !this.renderer.setSkins) return;
    if (this.renderer.setSkinOverrides) this.renderer.setSkinOverrides(this.skinOverrides);
    this.renderer.setSkins(this.selectedSkins);
  }

  _refreshSkinSelectionUI() {
    if (!this.ui || !this.ui.skinPanel) return;
    const buttons = Array.from(this.ui.skinPanel.querySelectorAll('.skin-option'));
    for (const btn of buttons) btn.classList.remove('selected');
    for (const category of ['disk', 'ball', 'cylinder', 'background']) {
      const v = this.selectedSkins ? this.selectedSkins[category] : null;
      if (!v) continue;
      const el = this.ui.skinPanel.querySelector(`.skin-options[data-category="${category}"] .skin-option[data-value="${v}"]`);
      if (el) el.classList.add('selected');
    }
  }

  _toggleSkinPanel() {
    if (!this.ui || !this.ui.skinPanel) return;
    if (this.ui.skinPanel.classList.contains('hidden')) this.ui.skinPanel.classList.remove('hidden');
    else this.ui.skinPanel.classList.add('hidden');
  }

  _hideSkinPanel() {
    if (!this.ui || !this.ui.skinPanel) return;
    this.ui.skinPanel.classList.add('hidden');
  }

  _showChainToast(text, style = '') {
    if (!this.ui || !this.ui.comboIndicator || !this.ui.comboText) return;
    this.ui.comboText.textContent = text;
    this.ui.comboIndicator.classList.remove('excellent');
    this.ui.comboIndicator.classList.remove('unbelievable');
    if (style) this.ui.comboIndicator.classList.add(style);
    this.ui.comboIndicator.classList.remove('hidden');
    this.ui.comboIndicator.style.animation = 'none';
    void this.ui.comboIndicator.offsetHeight;
    this.ui.comboIndicator.style.animation = '';
    if (this.chainTimerId) clearTimeout(this.chainTimerId);
    this.chainTimerId = setTimeout(() => {
      if (this.ui && this.ui.comboIndicator) {
        this.ui.comboIndicator.classList.add('hidden');
        this.ui.comboIndicator.classList.remove('excellent');
        this.ui.comboIndicator.classList.remove('unbelievable');
      }
      this.chainTimerId = null;
    }, 650);
  }

  _showScoreGain(gained) {
    if (!this.ui || !this.ui.scoreValue) return;
    const host = this.ui.scoreValue.parentElement;
    if (!host) return;
    const el = document.createElement('span');
    el.className = 'score-gain';
    el.textContent = `+${gained}`;
    host.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 700);
  }

  _updateUI() {
    if (!this.ui || !this.scoreManager) return;
    if (!this.ui || !this.scoreManager) return;

    const score = this.scoreManager.getCurrentScore();
    const layer = this.scoreManager.getCurrentLayer();
    const bestLayer = this.scoreManager.getBestLayer();
    const bestScore = this.scoreManager.getBestScore();
    const bestLayerChanged = this.uiCache.bestLayer !== bestLayer;
    const bestScoreChanged = this.uiCache.bestScore !== bestScore;

    if (this.ui.scoreValue && this.uiCache.score !== score) {
      this.ui.scoreValue.textContent = String(score);
      this.uiCache.score = score;
    }
    if (this.ui.layerValue && this.uiCache.layer !== layer) {
      this.ui.layerValue.textContent = String(layer);
      this.uiCache.layer = layer;
    }
    if (this.ui.bestLayerValue && bestLayerChanged) {
      this.ui.bestLayerValue.textContent = String(bestLayer);
    }
    if (this.ui.menuBestLayer && bestLayerChanged) {
      this.ui.menuBestLayer.textContent = String(bestLayer);
    }
    if (this.ui.menuBestScore && bestScoreChanged) {
      this.ui.menuBestScore.textContent = String(bestScore);
    }
    if (bestLayerChanged) this.uiCache.bestLayer = bestLayer;
    if (bestScoreChanged) this.uiCache.bestScore = bestScore;
  }

  /** 开始游戏 */
  start() {
    this.state = 'playing';
    const startY = CONFIG.CANVAS_HEIGHT - 100;
    this.ball.reset(CONFIG.CANVAS_WIDTH / 2, startY);
    this.world.init(this.ball.y);
    if (this.renderer && this.renderer.resetWorldState) this.renderer.resetWorldState();
    this.scoreManager.reset();
    this.effects.clear();
    this.effects.updateGravityTheme(-1);
    this.inputHandler.setEnabled(true);
    this.lastLayerIndex = -1;
    this.lastTimestamp = 0;
    this.prevWorldRotation = this.world.rotationTotal || 0;
    this.diskPassEventId = 0;
    this.lastPassedDiskLayerIndex = null;
    this.chainCount = 0;
    this.chainLastTimeMs = 0;
    if (this.chainTimerId) clearTimeout(this.chainTimerId);
    this.chainTimerId = null;
    if (this.ui && this.ui.comboIndicator) this.ui.comboIndicator.classList.add('hidden');
    if (this.ui && this.ui.skinPanel) this.ui.skinPanel.classList.add('hidden');
    if (this.ui && this.ui.soundPanel) this.ui.soundPanel.classList.add('hidden');
    this._updateUI();

    // 隐藏HTML菜单
    const startMenu = document.getElementById('startMenu');
    if (startMenu) startMenu.classList.add('hidden');
    const gameOverPanel = document.getElementById('gameOverPanel');
    if (gameOverPanel) gameOverPanel.classList.add('hidden');

    // 启动游戏循环
    this.animFrameId = requestAnimationFrame((t) => this.gameLoop(t));
  }

  /**
   * 游戏主循环
   * @param {number} timestamp - requestAnimationFrame 时间戳
   */
  gameLoop(timestamp) {
    // 计算 deltaTime
    if (this.lastTimestamp === 0) this.lastTimestamp = timestamp;
    let deltaTime = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;

    // 限制 deltaTime 最大值（防止切标签后暴增）
    if (deltaTime > 0.1) deltaTime = 0.016;

    if (this.state === 'playing') {
      this.update(deltaTime);
    }

    this.renderer.render(this.getState());
    this._updateUI();
    this.animFrameId = requestAnimationFrame((t) => this.gameLoop(t));
  }

  /**
   * 游戏逻辑更新
   * @param {number} deltaTime
   */
  update(deltaTime) {
    this.ball.update(deltaTime, 1);

    // 更新世界
    const currentLayer = this.ball.getCurrentLayer(this.world.layerHeight);
    const prevLayer = Math.floor(this.ball.prevY / this.world.layerHeight);
    this.world.update(deltaTime, currentLayer, prevLayer);

    // 更新特效
    this.effects.update(deltaTime);

    // 更新拖尾
    this.effects.updateBallTrail(this.ball);

    // 碰撞检测
    this.handleCollision();
    this.prevWorldRotation = this.world.rotationTotal || 0;
  }

  /** 碰撞处理 */
  handleCollision() {
    const diskHalfThickness = (CONFIG.DISK_THICKNESS || 0) * 0.5;
    const contactOffset = diskHalfThickness + this.ball.radius;
    const prevRot = this.prevWorldRotation || 0;
    const currRot = this.world.rotationTotal || 0;
    const didRot = currRot - prevRot;
    const sweepRotationHitsDanger = (disk, r0, r1) => {
      const diff = r1 - r0;
      if (Math.abs(diff) >= 360) return !!(disk.dangerSegments && disk.dangerSegments.length > 0);
      const steps = Math.min(1440, Math.max(1, Math.ceil(Math.abs(diff) / 1)));
      for (let i = 1; i <= steps; i++) {
        const rot = r0 + diff * (i / steps);
        if (this.ball.checkCollision({ ...disk, rotation: rot }) === 'danger') return true;
      }
      return false;
    };

    if (this.ball.motionState === 'resting' && this.ball.restingLayerIndex !== null) {
      const disk = this.world.getDisk(this.ball.restingLayerIndex);
      if (!disk) {
        this.ball.motionState = 'rising';
        this.ball.restingLayerIndex = null;
        return;
      }

      const diskY = disk.yPosition;
      const bottomContactY = diskY + contactOffset;
      if (Math.abs(didRot) > 0.001 && sweepRotationHitsDanger(disk, prevRot, currRot)) {
        this.onGameOver();
        return;
      }

      const region = this.ball.checkCollision({ ...disk, rotation: currRot });
      if (region === 'gap') {
        this.ball.motionState = 'rising';
        this.ball.restingLayerIndex = null;
        return;
      }

      if (region === 'danger') {
        this.onGameOver();
        return;
      }

      this.ball.y = bottomContactY;
      this.ball.prevY = this.ball.y;
      return;
    }

    const layerHeight = this.world.layerHeight;
    const prevY = this.ball.prevY;
    const currY = this.ball.y;
    const rising = this.ball.gravityDir === -1;
    if (!rising) return;

    const denom = prevY - currY;
    if (denom <= 0) return;

    const yMin = Math.min(prevY, currY);
    const yMax = Math.max(prevY, currY);
    const startLayer = Math.floor((yMin - contactOffset) / layerHeight) - 1;
    const endLayer = Math.floor((yMax + contactOffset) / layerHeight) + 1;

    const events = [];
    for (let layer = startLayer; layer <= endLayer; layer++) {
      const disk = this.world.getDisk(layer);
      if (!disk) continue;
      const diskY = disk.yPosition;
      const bottomContactY = diskY + contactOffset;
      const topClearY = diskY - contactOffset;

      if (currY <= bottomContactY && currY >= topClearY) {
        const regionNow = this.ball.checkCollision({ ...disk, rotation: currRot });
        if (regionNow === 'danger') {
          this.onGameOver();
          return;
        }
        if (regionNow === 'safe') {
          this.ball.motionState = 'resting';
          this.ball.restingLayerIndex = disk.layerIndex;
          this.ball.y = bottomContactY;
          this.ball.prevY = this.ball.y;
          return;
        }
      }

      if (prevY > bottomContactY && currY <= bottomContactY) {
        const t = (prevY - bottomContactY) / denom;
        events.push({ t, type: 'bottom', disk, bottomContactY, topClearY });
      }
      if (prevY > topClearY && currY <= topClearY) {
        const t = (prevY - topClearY) / denom;
        events.push({ t, type: 'top', disk, bottomContactY, topClearY });
      }
    }

    if (events.length === 0) return;
    events.sort((a, b) => a.t - b.t);

    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      const disk = ev.disk;
      const rot = prevRot + didRot * ev.t;
      const region = this.ball.checkCollision({ ...disk, rotation: rot });

      if (region === 'danger') {
        this.onGameOver();
        return;
      }

      if (region === 'safe') {
        this.ball.motionState = 'resting';
        this.ball.restingLayerIndex = disk.layerIndex;
        this.ball.y = ev.bottomContactY;
        this.ball.prevY = this.ball.y;
        return;
      }

      if (region === 'gap' && ev.type === 'top') {
        if (this.ball.passedLayers) this.ball.passedLayers.add(disk.layerIndex);
        this.lastLayerIndex = disk.layerIndex;
        this.onLayerPassed(disk.layerIndex);
        this.ball.y = Math.min(this.ball.y, ev.topClearY - 1);
        this.ball.prevY = this.ball.y;
        return;
      }
    }
  }

  /** 通过一层 */
  onLayerPassed(passedDiskLayerIndex = null) {
    if (typeof passedDiskLayerIndex === 'number') {
      this.lastPassedDiskLayerIndex = passedDiskLayerIndex;
      this.diskPassEventId++;
    }

    // 更新层数
    this.scoreManager.updateLayer(1);

    // 更新分数
    const nowMs = performance.now();
    if (this.chainLastTimeMs > 0 && (nowMs - this.chainLastTimeMs) <= 1200) {
      this.chainCount++;
    } else {
      this.chainCount = 1;
    }
    this.chainLastTimeMs = nowMs;
    const gained = this.chainCount >= 10 ? 10 : (this.chainCount >= 6 ? 5 : (this.chainCount >= 3 ? 3 : 1));
    this.scoreManager.addScore(gained);
    this.scoreManager.saveRecords();
    this._updateUI();

    // 播放音效和特效
    this.audio.playDiskBreakSound();
    if (this.chainCount >= 3) {
      const isUnbelievable = this.chainCount >= 10;
      const isExcellent = this.chainCount >= 6 && this.chainCount <= 9;
      const label = isUnbelievable ? 'UNBELIEVABLE' : (isExcellent ? 'EXCELLENT' : 'AMAZING');
      if (this.audio && this.audio.playPraise) this.audio.playPraise(label);
      this._showChainToast(`${label}\u00A0x${this.chainCount}`, isUnbelievable ? 'unbelievable' : (isExcellent ? 'excellent' : ''));
      this._showScoreGain(gained);
    }
    this.effects.playPassEffect(this.ball.x, this.ball.y);
    this.ball.onPassLayer();

    // 更新难度
    this.world.updateDifficulty(this.scoreManager.getCurrentLayer());

    // 更新球速
    const absLayer = Math.abs(this.scoreManager.getCurrentLayer());
    for (const range of CONFIG.BALL_SPEEDS) {
      if (absLayer >= range.minLayer && absLayer <= range.maxLayer) {
        this.ball.baseSpeed = range.speed;
        break;
      }
    }
    if (absLayer <= 10) {
      const t = absLayer / 10;
      this.ball.baseSpeed = this.ball.baseSpeed * Utils.lerp(1.0, 1.18, t);
    }

  }

  /** 游戏结束 */
  onGameOver() {
    this.state = 'gameover';
    this.ball.onFail();
    this.audio.playSound('fail');
    this.effects.playGameOverEffect(this.ball.x, this.ball.y);
    this.scoreManager.saveRecords();
    this.chainCount = 0;
    this.chainLastTimeMs = 0;
    if (this.chainTimerId) clearTimeout(this.chainTimerId);
    this.chainTimerId = null;
    if (this.ui && this.ui.comboIndicator) this.ui.comboIndicator.classList.add('hidden');
    if (this.ui && this.ui.skinPanel) this.ui.skinPanel.classList.add('hidden');
    if (this.ui && this.ui.soundPanel) this.ui.soundPanel.classList.add('hidden');
    this.inputHandler.setEnabled(false);

    // 显示游戏结束面板
    const gameOverPanel = document.getElementById('gameOverPanel');
    if (gameOverPanel) gameOverPanel.classList.remove('hidden');

    // 更新分数显示
    const finalScore = document.getElementById('finalScore');
    if (finalScore) finalScore.textContent = this.scoreManager.getCurrentScore();
    const finalLayer = document.getElementById('finalLayer');
    if (finalLayer) finalLayer.textContent = this.scoreManager.getCurrentLayer();
    this._updateUI();
  }

  /** 暂停/继续 */
  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.lastTimestamp = 0;
      this.animFrameId = requestAnimationFrame((t) => this.gameLoop(t));
    }
  }

  /** 复活 */
  revive() {
    this.state = 'playing';
    this.ball.alive = true;
    this.inputHandler.setEnabled(true);
    this.lastTimestamp = 0;
    this.animFrameId = requestAnimationFrame((t) => this.gameLoop(t));
  }

  /** 重置游戏 */
  reset() {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    this.state = 'menu';
    const startY = CONFIG.CANVAS_HEIGHT - 100;
    this.ball.reset(CONFIG.CANVAS_WIDTH / 2, startY);
    this.world.reset(startY);
    if (this.renderer && this.renderer.resetWorldState) this.renderer.resetWorldState();
    this.scoreManager.reset();
    this.effects.clear();
    this.lastLayerIndex = -1;
    this.lastTimestamp = 0;
    this.diskPassEventId = 0;
    this.lastPassedDiskLayerIndex = null;
    this.chainCount = 0;
    this.chainLastTimeMs = 0;
    if (this.chainTimerId) clearTimeout(this.chainTimerId);
    this.chainTimerId = null;
    if (this.ui && this.ui.comboIndicator) this.ui.comboIndicator.classList.add('hidden');
    if (this.ui && this.ui.skinPanel) this.ui.skinPanel.classList.add('hidden');
    if (this.ui && this.ui.soundPanel) this.ui.soundPanel.classList.add('hidden');
    this._updateUI();

    // 显示开始菜单，隐藏其他面板
    const startMenu = document.getElementById('startMenu');
    if (startMenu) startMenu.classList.remove('hidden');
    const gameOverPanel = document.getElementById('gameOverPanel');
    if (gameOverPanel) gameOverPanel.classList.add('hidden');

    // 不渲染，让HTML菜单显示
  }

  /**
   * 获取当前速度倍率
   * @returns {number}
   */
  getSpeedMultiplier() {
    return 1;
  }

  /**
   * 获取游戏状态（供 Renderer 使用）
   * @returns {object}
   */
  getState() {
    const comboState = this.scoreManager.getComboState();
    return {
      score: this.scoreManager.getCurrentScore(),
      currentLayer: this.scoreManager.getCurrentLayer(),
      bestLayer: this.scoreManager.getBestLayer(),
      combo: comboState.count,
      comboMultiplier: comboState.multiplier,
      gravityDirection: -1,
      isReversing: false,
      state: this.state,
      diskPassEventId: this.diskPassEventId,
      lastPassedDiskLayerIndex: this.lastPassedDiskLayerIndex,
      ball: this.ball,
      world: this.world
    };
  }

  /** 旋转回调（由 InputHandler 调用） */
  onRotate(deltaX) {
    if (this.state !== 'playing') return;
    const rect = this.canvas.getBoundingClientRect();
    const width = rect.width || CONFIG.CANVAS_WIDTH;
    const deltaAngle = (deltaX / width) * 360;
    this.world.rotate(deltaAngle);
  }

  /** 销毁游戏 */
  destroy() {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    this.inputHandler.destroy();
    this.audio.destroy();
  }
}
