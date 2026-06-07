/**
 * Ball.js - 队员A
 * 球体类，管理球体位置、运动、碰撞检测
 * 依赖: Utils, CONFIG
 */

class Ball {
  /**
   * @param {number} x - 初始X坐标（画布中心）
   * @param {number} y - 初始Y坐标
   * @param {number} radius - 球半径，默认 CONFIG.BALL_RADIUS (18)
   */
  constructor(x, y, radius = CONFIG.BALL_RADIUS) {
    this.orbitRadius = (CONFIG.DISK_RADIUS + 30) * 0.5;
    this.x = this.orbitRadius;
    this.y = y;
    this.prevY = y;
    this.z = 0;
    this.radius = radius;
    this.gravityDir = -1;
    this.motionState = 'rising';
    this.restingLayerIndex = null;
    this.trail = [];            // 拖尾粒子 [{x, y, life, maxLife, color, size}]
    this.baseSpeed = CONFIG.BALL_SPEED_MIN;
    this.alive = true;
    this.passedLayers = new Set(); // 已通过的层索引（防止重复触发）
    this.lastPassTime = 0;      // 上次通过时间（用于动态调速）
  }

  /**
   * 更新球体位置
   * @param {number} deltaTime - 帧间隔时间（秒）
   * @param {number} speedMultiplier - 速度倍率（由 Gravity 模块提供）
   */
  update(deltaTime, speedMultiplier) {
    if (!this.alive) return;

    const speed = this.baseSpeed * speedMultiplier;
    this.prevY = this.y;
    if (this.motionState === 'rising') {
      this.y -= speed * deltaTime;
    }

    this.updateTrail();
  }

  /**
   * 获取当前所在层
   * @param {number} layerHeight - 层高，默认 CONFIG.LAYER_HEIGHT (80)
   * @returns {number} 层索引
   */
  getCurrentLayer(layerHeight = CONFIG.LAYER_HEIGHT) {
    return Math.floor(this.y / layerHeight);
  }

  /**
   * 碰撞检测
   * @param {object} disk - 圆盘对象 {centerX, centerY, gapStartAngle, gapEndAngle, rotation}
   * @returns {'pass'|'fail'|'boundary'} 碰撞结果
   */
  checkCollision(disk) {
    let ballAngle = Math.atan2(this.z, this.x) * (180 / Math.PI);
    ballAngle = Utils.normalizeAngle(ballAngle);

    const rot = disk.rotation || 0;
    const gapStart = Utils.normalizeAngle(disk.gapStartAngle + rot);
    const gapEnd = Utils.normalizeAngle(disk.gapEndAngle + rot);

    const orbitR = Math.max(1, this.orbitRadius || 1);
    const halfBallAngle = (Math.atan2(this.radius, orbitR) * 180) / Math.PI;
    const tol = CONFIG.COLLISION_TOLERANCE || 0;
    const gapMargin = halfBallAngle + tol;
    const dangerMargin = halfBallAngle + Math.min(1, tol);

    const arcLen = (s, e) => {
      const ss = Utils.normalizeAngle(s);
      const ee = Utils.normalizeAngle(e);
      return ss <= ee ? (ee - ss) : (360 - ss + ee);
    };
    const inGap = (() => {
      const len = arcLen(gapStart, gapEnd);
      if (len <= gapMargin * 2) return false;
      const s = Utils.normalizeAngle(gapStart + gapMargin);
      const e = Utils.normalizeAngle(gapEnd - gapMargin);
      return Utils.isPointInArc(ballAngle, s, e);
    })();
    if (inGap) return 'gap';

    if (disk.dangerSegments && disk.dangerSegments.length > 0) {
      for (let i = 0; i < disk.dangerSegments.length; i++) {
        const seg = disk.dangerSegments[i];
        const s = Utils.normalizeAngle(seg.start + rot - dangerMargin);
        const e = Utils.normalizeAngle(seg.end + rot + dangerMargin);
        if (Utils.isPointInArc(ballAngle, s, e)) {
          return 'danger';
        }
      }
    }

    return 'safe';
  }

  /** 通过缺口时的处理 */
  onPassLayer() {
    this.lastPassTime = performance.now();
  }

  /** 失败时的处理 */
  onFail() {
    this.alive = false;
  }

  /**
   * 重置球体
   * @param {number} x - 重置X坐标
   * @param {number} y - 重置Y坐标
   */
  reset(x, y) {
    this.x = this.orbitRadius;
    this.y = y;
    this.prevY = y;
    this.z = 0;
    this.gravityDir = -1;
    this.motionState = 'rising';
    this.restingLayerIndex = null;
    this.trail = [];
    this.alive = true;
    this.passedLayers.clear();
    this.lastPassTime = 0;
    this.baseSpeed = CONFIG.BALL_SPEED_MIN;
  }

  /**
   * 获取边界信息
   * @returns {{x: number, y: number, radius: number}}
   */
  getBounds() {
    return { x: this.x, y: this.y, radius: this.radius };
  }

  /** 更新拖尾粒子 */
  updateTrail() {
    // 添加新粒子
    const color = '#87CEEB';
    this.trail.push({
      x: this.x + (Math.random() - 0.5) * 6,
      y: this.y + this.radius * 0.5,
      life: 0.4,
      maxLife: 0.4,
      color: color,
      size: Math.random() * 4 + 2
    });

    // 更新和移除过期粒子
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life -= 0.016;
      this.trail[i].y += 30 * 0.016;
      this.trail[i].size *= 0.97;
      if (this.trail[i].life <= 0) {
        this.trail.splice(i, 1);
      }
    }

    // 限制粒子数量
    if (this.trail.length > 30) {
      this.trail.splice(0, this.trail.length - 30);
    }
  }

  /**
   * 渲染球体
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    // 绘制拖尾粒子
    for (const p of this.trail) {
      const alpha = Math.max(0, p.life / p.maxLife) * 0.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (!this.alive) return;

    // 外发光
    const glowColor = 'rgba(135,206,235,0.4)';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + 6, 0, Math.PI * 2);
    ctx.fillStyle = glowColor;
    ctx.fill();

    // 球体主体
    const gradient = ctx.createRadialGradient(
      this.x - 4, this.y - 4, 2,
      this.x, this.y, this.radius
    );
    gradient.addColorStop(0, '#A0D2FF');
    gradient.addColorStop(1, '#667EEA');
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();

    // 高光
    ctx.beginPath();
    ctx.arc(this.x - 4, this.y - 5, 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fill();
  }
}
