/**
 * Effects.js - 队员B
 * 视觉特效模块，管理粒子、光晕、屏幕效果
 * 依赖: CONFIG
 */

class Effects {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.particles = [];
    this.activeEffects = [];
    this.currentTheme = 'rising';
  }

  /** 初始化粒子对象池 */
  initParticleSystem() {
    this.particles = [];
    this.activeEffects = [];
  }

  /**
   * 创建粒子
   * @param {number} x
   * @param {number} y
   * @param {number} count
   * @param {object} options
   */
  _emitParticles(x, y, count, options) {
    const opts = options || {};
    const color = opts.color || '#ffffff';
    const speed = opts.speed || 100;
    const lifeMin = opts.lifeMin || 0.2;
    const lifeMax = opts.lifeMax || 0.5;
    const sizeMin = opts.sizeMin || 2;
    const sizeMax = opts.sizeMax || 5;
    const angleMin = opts.angleMin || 0;
    const angleMax = opts.angleMax || Math.PI * 2;

    for (let i = 0; i < count; i++) {
      const angle = angleMin + Math.random() * (angleMax - angleMin);
      const spd = speed * (0.5 + Math.random() * 0.5);
      const life = lifeMin + Math.random() * (lifeMax - lifeMin);
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: life,
        maxLife: life,
        color: color,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        alpha: 1.0
      });
    }
  }

  /**
   * 通过缺口特效
   * @param {number} x
   * @param {number} y
   */
  playPassEffect(x, y) {
    const count = 5 + Math.floor(Math.random() * 4);
    this._emitParticles(x, y, count, {
      color: '#ffd700',
      speed: 150,
      lifeMin: CONFIG.EFFECT_DURATION.PASS * 0.5,
      lifeMax: CONFIG.EFFECT_DURATION.PASS,
      sizeMin: 2,
      sizeMax: 4
    });
  }

  /**
   * 连击特效
   * @param {number} comboLevel - 连击等级: 3, 5, 8
   */
  playComboEffect(comboLevel) {
    const duration = CONFIG.EFFECT_DURATION.COMBO;
    let color;

    if (comboLevel >= 8) {
      color = 'rgba(255,50,50,0.25)';
      this.activeEffects.push({
        type: 'screenGlow',
        startTime: performance.now() / 1000,
        duration: duration,
        color: 'rgba(255,215,0,0.25)',
        secondColor: color
      });
      return;
    }

    if (comboLevel >= 5) {
      color = 'rgba(255,215,0,0.35)';
    } else {
      color = 'rgba(255,255,150,0.25)';
    }

    this.activeEffects.push({
      type: 'screenGlow',
      startTime: performance.now() / 1000,
      duration: duration,
      color: color
    });
  }

  /** 反转触发特效 */
  playReverseTriggerEffect() {
    const duration = CONFIG.EFFECT_DURATION.REVERSE_TRIGGER;
    this.activeEffects.push({
      type: 'whiteFlash',
      startTime: performance.now() / 1000,
      duration: duration,
      alpha: 0.6
    });
  }

  /** 反转结束特效 */
  playReverseEndEffect() {
    const duration = CONFIG.EFFECT_DURATION.REVERSE_END_HINT;
    this.activeEffects.push({
      type: 'yellowPulse',
      startTime: performance.now() / 1000,
      duration: duration,
      pulseCount: 2
    });
  }

  /**
   * 游戏结束特效
   * @param {number} x
   * @param {number} y
   */
  playGameOverEffect(x, y) {
    const duration = CONFIG.EFFECT_DURATION.GAME_OVER;

    this._emitParticles(x, y, 15 + Math.floor(Math.random() * 6), {
      color: '#ff4444',
      speed: 250,
      lifeMin: duration * 0.5,
      lifeMax: duration,
      sizeMin: 3,
      sizeMax: 7
    });

    this.activeEffects.push({
      type: 'redFlash',
      startTime: performance.now() / 1000,
      duration: duration,
      alpha: 0.4
    });
  }

  /**
   * 更新球体拖尾
   * @param {Ball} ball - 球体实例
   */
  updateBallTrail(ball) {
    if (!ball || !ball.trail) return;

    const color = this.currentTheme === 'rising' ? '#66aaff' : '#ffaa44';
    const vy = this.currentTheme === 'rising' ? 30 : -30;

    ball.trail.push({
      x: ball.x,
      y: ball.y,
      vx: (Math.random() - 0.5) * 20,
      vy: vy + (Math.random() - 0.5) * 20,
      life: 0.3 + Math.random() * 0.2,
      maxLife: 0.5,
      color: color,
      size: ball.radius * (0.3 + Math.random() * 0.4),
      alpha: 0.6 + Math.random() * 0.4
    });

    for (let i = ball.trail.length - 1; i >= 0; i--) {
      const p = ball.trail[i];
      p.life -= 0.016;
      p.x += p.vx * 0.016;
      p.y += p.vy * 0.016;
      if (p.life <= 0) {
        ball.trail.splice(i, 1);
      }
    }
  }

  /**
   * 更新重力状态色调
   * @param {number} gravityDirection - 1=下落, -1=上升
   */
  updateGravityTheme(gravityDirection) {
    this.currentTheme = gravityDirection === 1 ? 'falling' : 'rising';
  }

  /**
   * 显示浮动文字
   * @param {string} text - 文字内容
   * @param {number} x
   * @param {number} y
   * @param {string} color
   */
  showFloatingText(text, x, y, color) {
    this.activeEffects.push({
      type: 'floatingText',
      startTime: performance.now() / 1000,
      duration: 1.0,
      x: x,
      y: y,
      text: text,
      color: color,
      startY: y
    });
  }

  /**
   * 更新所有特效
   * @param {number} deltaTime
   */
  update(deltaTime) {
    const now = performance.now() / 1000;
    const dt = deltaTime;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
      p.size *= 0.99;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.activeEffects.length - 1; i >= 0; i--) {
      const e = this.activeEffects[i];
      if (now - e.startTime >= e.duration) {
        this.activeEffects.splice(i, 1);
      }
    }
  }

  /**
   * 渲染所有特效
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    this._renderParticles(ctx);
    this._renderScreenEffects(ctx);
    this._renderFloatingTexts(ctx);
  }

  _renderParticles(ctx) {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _renderScreenEffects(ctx) {
    const now = performance.now() / 1000;
    const w = this.canvas.width;
    const h = this.canvas.height;

    for (let i = 0; i < this.activeEffects.length; i++) {
      const e = this.activeEffects[i];
      const elapsed = now - e.startTime;
      const progress = elapsed / e.duration;

      if (e.type === 'whiteFlash') {
        const alpha = e.alpha * (1 - progress);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      if (e.type === 'redFlash') {
        const alpha = e.alpha * (1 - progress);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      if (e.type === 'screenGlow') {
        const alpha = Math.sin(progress * Math.PI) * 0.5;
        ctx.save();
        ctx.globalAlpha = alpha;
        const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h));
        gradient.addColorStop(0, e.color);
        gradient.addColorStop(1, 'transparent');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, w, h);

        if (e.secondColor) {
          ctx.globalAlpha = alpha * 0.7;
          const g2 = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.6);
          g2.addColorStop(0, e.secondColor);
          g2.addColorStop(1, 'transparent');
          ctx.fillStyle = g2;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.restore();
      }

      if (e.type === 'yellowPulse') {
        const pulseProgress = (progress * e.pulseCount * 2) % 2;
        const alpha = pulseProgress > 1 ? (2 - pulseProgress) : pulseProgress;
        const scaledAlpha = alpha * 0.3;
        ctx.save();
        ctx.globalAlpha = scaledAlpha;
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 4;
        const radius = CONFIG.DISK_RADIUS + 20 + progress * 40;
        ctx.beginPath();
        ctx.arc(CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT / 2, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _renderFloatingTexts(ctx) {
    const now = performance.now() / 1000;

    for (let i = 0; i < this.activeEffects.length; i++) {
      const e = this.activeEffects[i];
      if (e.type !== 'floatingText') continue;

      const elapsed = now - e.startTime;
      const progress = elapsed / e.duration;
      const y = e.startY - progress * 50;
      const alpha = 1 - progress;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = e.color;
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(e.text, e.x, y);
      ctx.restore();
    }
  }

  /** 清除所有特效 */
  clear() {
    this.particles = [];
    this.activeEffects = [];
  }
}
