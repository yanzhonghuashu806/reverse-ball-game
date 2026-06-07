/**
 * Gravity.js - 队员B
 * 重力反转模块，管理反转触发、状态和速度调整
 * 依赖: CONFIG
 */

class Gravity {
  constructor() {
    this.state = 'falling';
    this.isReversing = false;
    this.risingCount = 0;
    this.speedMultiplier = 1.0;
    this.recoveryCount = 0;
    this.consecutiveNormal = 0;
    this.fastPassCount = 0;
    this.slowPassCount = 0;
  }

  /**
   * 检查是否触发反转
   * @param {number} absoluteLayer - 当前绝对层数
   * @param {number} consecutiveNormalLayers - 连续未反转层数
   * @returns {boolean} 是否触发
   */
  checkTrigger(absoluteLayer, consecutiveNormalLayers) {
    this.consecutiveNormal = consecutiveNormalLayers;

    if (consecutiveNormalLayers >= CONFIG.REVERSE_GUARANTEE_LAYERS) {
      return true;
    }

    let probability = CONFIG.REVERSE_BASE_PROBABILITY * (1 + consecutiveNormalLayers * 0.05);

    for (let i = 0; i < CONFIG.REVERSE_BONUS.length; i++) {
      const bonus = CONFIG.REVERSE_BONUS[i];
      if (absoluteLayer >= bonus.minLayer && absoluteLayer <= bonus.maxLayer) {
        probability += bonus.bonus;
        break;
      }
    }

    probability = Math.min(probability, CONFIG.REVERSE_MAX_PROBABILITY);

    return Math.random() < probability;
  }

  /** 触发反转 */
  triggerReverse() {
    this.state = 'rising';
    this.isReversing = true;
    this.risingCount = 0;
    this.speedMultiplier = CONFIG.REVERSE_SPEED_MULT;
    this.recoveryCount = 0;
    this.consecutiveNormal = 0;
    this.fastPassCount = 0;
    this.slowPassCount = 0;
  }

  /**
   * 检查反转是否结束
   * @param {number} risingLayerCount - 上升层数
   * @returns {boolean}
   */
  checkReverseEnd(risingLayerCount) {
    return risingLayerCount >= CONFIG.REVERSE_DURATION_LAYERS;
  }

  /** 结束反转 */
  endReverse() {
    this.state = 'falling';
    this.isReversing = false;
    this.recoveryCount = 0;
    this.speedMultiplier = CONFIG.RECOVERY_SPEEDS[0];
  }

  /**
   * 获取当前速度倍率
   * @returns {number}
   */
  getSpeedMultiplier() {
    return this.speedMultiplier;
  }

  /**
   * 动态调速（反转期间）
   * @param {number} passTime - 通过一层的时间（秒）
   */
  updateDynamicSpeed(passTime) {
    if (!this.isReversing) return;

    if (passTime < CONFIG.SPEED_PERFECT_THRESHOLD) {
      this.fastPassCount++;
      this.slowPassCount = 0;
    } else if (passTime > CONFIG.SPEED_SLOW_THRESHOLD) {
      this.slowPassCount++;
      this.fastPassCount = 0;
    } else {
      this.fastPassCount = 0;
      this.slowPassCount = 0;
    }

    if (this.fastPassCount >= CONFIG.SPEED_PERFECT_COUNT) {
      this.speedMultiplier = Math.min(
        this.speedMultiplier + CONFIG.SPEED_PERFECT_BOOST,
        CONFIG.REVERSE_SPEED_MAX
      );
      this.fastPassCount = 0;
    }

    if (this.slowPassCount >= CONFIG.SPEED_SLOW_COUNT) {
      this.slowPassCount = 0;
    }
  }

  /**
   * 更新恢复进度（反转结束后）
   * @param {number} passedLayerSinceReverse - 反转结束后通过的层数
   */
  updateRecoveryProgress(passedLayerSinceReverse) {
    if (this.isReversing) return;

    if (passedLayerSinceReverse < CONFIG.RECOVERY_SPEEDS.length) {
      this.speedMultiplier = CONFIG.RECOVERY_SPEEDS[passedLayerSinceReverse];
    } else {
      this.speedMultiplier = 1.0;
    }
  }

  /**
   * 获取当前重力方向
   * @returns {number} 1=下落, -1=上升
   */
  getGravityDirection() {
    return this.state === 'falling' ? 1 : -1;
  }

  /**
   * 获取完整状态
   * @returns {object}
   */
  getState() {
    return {
      state: this.state,
      isReversing: this.isReversing,
      gravityDirection: this.getGravityDirection(),
      speedMultiplier: this.speedMultiplier,
      risingCount: this.risingCount,
      recoveryCount: this.recoveryCount
    };
  }

  /** 重置 */
  reset() {
    this.state = 'falling';
    this.isReversing = false;
    this.risingCount = 0;
    this.speedMultiplier = 1.0;
    this.recoveryCount = 0;
    this.consecutiveNormal = 0;
    this.fastPassCount = 0;
    this.slowPassCount = 0;
  }

  /**
   * 上升层数递增
   * @returns {boolean} 是否达到结束条件
   */
  incrementRisingCount() {
    this.risingCount++;
    return this.checkReverseEnd(this.risingCount);
  }
}