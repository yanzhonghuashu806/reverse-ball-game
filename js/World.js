/**
 * World.js - 队员A
 * 世界管理模块，管理所有圆盘（层）
 * 依赖: Utils, CONFIG
 */

class World {
  /**
   * @param {number} canvasWidth - 画布宽度，默认 CONFIG.CANVAS_WIDTH (500)
   * @param {number} canvasHeight - 画布高度，默认 CONFIG.CANVAS_HEIGHT (800)
   */
  constructor(canvasWidth = CONFIG.CANVAS_WIDTH, canvasHeight = CONFIG.CANVAS_HEIGHT) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.disks = [];
    this.centerX = canvasWidth / 2;
    this.currentDifficulty = 0;
    this.startLayerIndex = 0;
    this.rotationTotal = 0;
    this.rotation = 0;
    this.layerHeight = CONFIG.LAYER_HEIGHT * 2;
    this.initialDiskCount = Math.ceil(this.canvasHeight / this.layerHeight) + 3;
  }

  /** 初始化世界，生成初始圆盘层 */
  init(initialBallY) {
    this.disks = [];
    const ballLayer = Math.floor(initialBallY / this.layerHeight);
    this.startLayerIndex = ballLayer;
    for (let i = this.startLayerIndex; i > this.startLayerIndex - this.initialDiskCount; i--) {
      this.disks.push(this.generateDisk(i));
    }
  }

  /**
   * 生成单个圆盘
   * @param {number} layerIndex - 层索引
   * @returns {object} Disk 对象
   */
  generateDisk(layerIndex) {
    const difficultyLayer = this.startLayerIndex - layerIndex;
    const baseGapAngle = this._getGapAngleForLayer(difficultyLayer);
    const rampStartLayer = 2;
    const rampLayers = 8;
    const rampProgress = Math.max(0, Math.min(1, (difficultyLayer - rampStartLayer) / rampLayers));

    let randomScale;
    let gapScale;
    if (difficultyLayer < rampStartLayer) {
      randomScale = 1.1 + Math.random() * 0.2;
      gapScale = 1.15;
    } else {
      randomScale = 0.6 + Math.random() * 0.8;
      gapScale = Utils.lerp(1.15, 0.9, rampProgress);
    }

    const gapAngle = Math.max(25, Math.min(140, baseGapAngle * randomScale * gapScale));

    let gapCenterAngle;
    if (difficultyLayer < 2) {
      gapCenterAngle = 0;
    } else {
      gapCenterAngle = Utils.randomAngle();
      const prevDisk = this.disks[this.disks.length - 1];
      if (prevDisk) {
        const prevCenter = Utils.normalizeAngle(prevDisk.gapStartAngle + (prevDisk.gapAngle || baseGapAngle) / 2);
        gapCenterAngle = Utils.clampAngleDelta(prevCenter, gapCenterAngle, CONFIG.GAP_ANGLE_DIFF_LIMIT);
      }
    }

    const gapStartAngle = gapCenterAngle - gapAngle / 2;
    const gapEndAngle = gapStartAngle + gapAngle;

    const solidStartAngle = gapEndAngle;
    let solidEndAngle = gapStartAngle;
    if (solidEndAngle <= solidStartAngle) solidEndAngle += 360;
    const solidAngle = solidEndAngle - solidStartAngle;

    const prevDisk = this.disks[this.disks.length - 1];
    const prevHasDanger = !!(prevDisk && prevDisk.dangerSegments && prevDisk.dangerSegments.length > 0);
    const baseDangerProbability = prevHasDanger ? 0.25 : 0.45;
    const dangerProbability = Math.min(0.85, baseDangerProbability + rampProgress * 0.15);
    const hasDanger = difficultyLayer >= rampStartLayer && Math.random() < dangerProbability;
    const safeSegments = [];
    const dangerSegments = [];

    if (!hasDanger) {
      safeSegments.push({
        start: Utils.normalizeAngle(solidStartAngle),
        end: Utils.normalizeAngle(solidEndAngle)
      });
    } else {
      const minFrac = Utils.lerp(0.18, 0.22, rampProgress);
      const varFrac = Utils.lerp(0.12, 0.14, rampProgress);
      const dangerAngle = solidAngle * (minFrac + Math.random() * varFrac);
      const preferNearGap = Math.random() < 0.8;
      let dangerStartAngle;
      let dangerEndAngle;
      const buffer = CONFIG.DANGER_GAP_BUFFER_DEG || 0;
      let allowedStart = solidStartAngle + buffer;
      let allowedEnd = solidEndAngle - buffer;
      if (allowedEnd <= allowedStart) {
        allowedStart = solidStartAngle;
        allowedEnd = solidEndAngle;
      }
      const allowedAngle = Math.max(0, allowedEnd - allowedStart);
      const actualDangerAngle = Math.min(dangerAngle, allowedAngle);

      if (preferNearGap) {
        const nearGapAtStart = Math.random() < 0.5;
        if (nearGapAtStart) {
          dangerStartAngle = allowedStart;
          dangerEndAngle = dangerStartAngle + actualDangerAngle;
        } else {
          dangerEndAngle = allowedEnd;
          dangerStartAngle = dangerEndAngle - actualDangerAngle;
        }
      } else {
        dangerStartAngle = allowedStart + Math.random() * Math.max(0, allowedAngle - actualDangerAngle);
        dangerEndAngle = dangerStartAngle + actualDangerAngle;
      }

      dangerSegments.push({
        start: Utils.normalizeAngle(dangerStartAngle),
        end: Utils.normalizeAngle(dangerEndAngle)
      });

      const s1 = solidStartAngle;
      const e1 = dangerStartAngle;
      const s2 = dangerEndAngle;
      const e2 = solidEndAngle;

      if (e1 - s1 > 1) {
        safeSegments.push({ start: Utils.normalizeAngle(s1), end: Utils.normalizeAngle(e1) });
      }
      if (e2 - s2 > 1) {
        safeSegments.push({ start: Utils.normalizeAngle(s2), end: Utils.normalizeAngle(e2) });
      }
    }
    const yPosition = layerIndex * this.layerHeight;

    return {
      layerIndex: layerIndex,
      difficultyLayer: difficultyLayer,
      gapStartAngle: gapStartAngle,
      gapEndAngle: gapEndAngle,
      gapAngle: gapAngle,
      safeSegments: safeSegments,
      dangerSegments: dangerSegments,
      tiltY: 0.35,
      rotation: this.rotation,
      yPosition: yPosition,
      centerX: this.centerX,
      centerY: yPosition,
      getRotatedGapStart() {
        return Utils.normalizeAngle(this.gapStartAngle + this.rotation);
      },
      getRotatedGapEnd() {
        return Utils.normalizeAngle(this.gapEndAngle + this.rotation);
      }
    };
  }

  /**
   * 根据层数获取缺口角度
   * @param {number} layerIndex
   * @returns {number}
   */
  _getGapAngleForLayer(layerIndex) {
    for (const range of CONFIG.GAP_ANGLES) {
      if (layerIndex >= range.minLayer && layerIndex <= range.maxLayer) {
        return range.angle;
      }
    }
    return 50; // 默认最小缺口
  }

  /** 在底部动态添加新层 */
  addLayer() {
    const lastDisk = this.disks[this.disks.length - 1];
    const newLayerIndex = lastDisk ? lastDisk.layerIndex - 1 : this.startLayerIndex;
    this.disks.push(this.generateDisk(newLayerIndex));
  }

  rotate(deltaAngle) {
    this.rotationTotal += deltaAngle;
    this.rotation = Utils.normalizeAngle(this.rotationTotal);
    for (let i = 0; i < this.disks.length; i++) {
      this.disks[i].rotation = this.rotation;
    }
  }

  /**
   * 旋转指定层的圆盘
   * @param {number} layerIndex - 层索引
   * @param {number} direction - -1=逆时针, 1=顺时针
   * @param {number} deltaTime - 帧间隔（秒）
   * @param {number} speedMultiplier - 速度倍率
   */
  rotateDisk(layerIndex, direction, deltaTime, speedMultiplier) {
    const disk = this.getDisk(layerIndex);
    if (!disk) return;

    const baseSpeed = this._getRotationSpeedForLayer(disk.difficultyLayer);
    const actualSpeed = baseSpeed * speedMultiplier;
    disk.rotation += direction * actualSpeed * deltaTime;
    disk.rotation = Utils.normalizeAngle(disk.rotation);
  }

  /**
   * 根据层数获取旋转速度
   * @param {number} layerIndex
   * @returns {number}
   */
  _getRotationSpeedForLayer(layerIndex) {
    for (const range of CONFIG.ROTATION_SPEEDS) {
      if (layerIndex >= range.minLayer && layerIndex <= range.minLayer2) {
        return range.speed;
      }
    }
    return CONFIG.ROTATION_SPEED_MAX;
  }

  /**
   * 获取指定层圆盘
   * @param {number} layerIndex
   * @returns {object|null}
   */
  getDisk(layerIndex) {
    const disk = this.disks.find(d => d.layerIndex === layerIndex) || null;
    if (disk) disk.rotation = this.rotation;
    return disk;
  }

  /**
   * 根据球体Y坐标获取所在层圆盘
   * @param {number} ballY
   * @returns {object|null}
   */
  getDiskAtBallPosition(ballY) {
    const layerIndex = Math.floor(ballY / this.layerHeight);
    return this.getDisk(layerIndex);
  }

  /**
   * 根据绝对层数更新难度
   * @param {number} absoluteLayer
   */
  updateDifficulty(absoluteLayer) {
    if (absoluteLayer < 0) absoluteLayer = 0;
    this.currentDifficulty = absoluteLayer;
  }

  /**
   * 获取当前缺口角度
   * @returns {number} 缺口角度（度）
   */
  getCurrentGapAngle() {
    return this._getGapAngleForLayer(this.currentDifficulty);
  }

  /**
   * 获取当前旋转速度
   * @returns {number} 旋转速度（度/秒）
   */
  getCurrentRotationSpeed() {
    return this._getRotationSpeedForLayer(this.currentDifficulty);
  }

  /**
   * 更新世界状态
   * @param {number} deltaTime - 帧间隔
   * @param {number} ballLayer - 球体当前层
   */
  update(deltaTime, ballLayer, prevBallLayer = ballLayer) {
    const neededAhead = Math.ceil(this.canvasHeight / this.layerHeight) + 2;
    while (this.disks.length > 0) {
      const lastDisk = this.disks[this.disks.length - 1];
      if (ballLayer - lastDisk.layerIndex >= neededAhead) break;
      this.addLayer();
    }

    const keepBehind = Math.ceil(this.canvasHeight / this.layerHeight) + 6;
    const maxKeep = Math.max(ballLayer, prevBallLayer) + keepBehind;
    this.disks = this.disks.filter(d => d.layerIndex <= maxKeep);
  }

  /** 重置世界 */
  reset(initialBallY = CONFIG.CANVAS_HEIGHT - 100) {
    this.disks = [];
    this.currentDifficulty = 0;
    this.rotationTotal = 0;
    this.rotation = 0;
    this.init(initialBallY);
  }
}
