/**
 * Utils.js - 队员A
 * 全局工具对象，所有方法挂在 Utils 上
 * 无依赖，最先被其他模块引用
 */

const Utils = {
  /**
   * 将任意角度转换为 0-360 度范围
   * @param {number} angle - 任意角度
   * @returns {number} 0-360
   */
  normalizeAngle(angle) {
    angle = angle % 360;
    if (angle < 0) angle += 360;
    return angle;
  },

  /**
   * 计算两个角度之间的最小差值（考虑环形特性）
   * @param {number} a1 - 角度1
   * @param {number} a2 - 角度2
   * @returns {number} -180 ~ 180
   */
  angleDifference(a1, a2) {
    let diff = a1 - a2;
    while (diff > 180) diff -= 360;
    while (diff < -180) diff += 360;
    return diff;
  },

  /**
   * 生成指定范围内的随机整数（包含min，不包含max）
   * @param {number} min - 最小值（包含）
   * @param {number} max - 最大值（不包含）
   * @returns {number}
   */
  randomRange(min, max) {
    return Math.floor(Math.random() * (max - min)) + min;
  },

  /**
   * 生成 0-360 度范围内的随机角度
   * @returns {number}
   */
  randomAngle() {
    return Math.random() * 360;
  },

  /**
   * 限制角度变化不超过 maxDelta
   * @param {number} current - 当前角度
   * @param {number} target - 目标角度
   * @param {number} maxDelta - 最大变化量
   * @returns {number}
   */
  clampAngleDelta(current, target, maxDelta) {
    let diff = this.angleDifference(target, current);
    if (Math.abs(diff) > maxDelta) {
      diff = diff > 0 ? maxDelta : -maxDelta;
    }
    return this.normalizeAngle(current + diff);
  },

  /**
   * 线性插值
   * @param {number} start - 起始值
   * @param {number} end - 结束值
   * @param {number} t - 插值因子 (0-1)
   * @returns {number}
   */
  lerp(start, end, t) {
    return start + (end - start) * t;
  },

  /**
   * 三次缓出函数
   * @param {number} t - 输入值 (0-1)
   * @returns {number}
   */
  easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  },

  /**
   * 判断点角度是否在弧形范围内（考虑环形）
   * @param {number} pointAngle - 点的角度
   * @param {number} arcStart - 弧起始角度
   * @param {number} arcEnd - 弧结束角度
   * @returns {boolean}
   */
  isPointInArc(pointAngle, arcStart, arcEnd) {
    const p = this.normalizeAngle(pointAngle);
    const s = this.normalizeAngle(arcStart);
    const e = this.normalizeAngle(arcEnd);
    if (s <= e) {
      return p >= s && p <= e;
    } else {
      return p >= s || p <= e;
    }
  },

  /**
   * 计算两点欧几里得距离
   * @param {number} x1
   * @param {number} y1
   * @param {number} x2
   * @param {number} y2
   * @returns {number}
   */
  distance(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  },

  /**
   * 格式化数字，添加千位分隔符
   * @param {number} num
   * @returns {string}
   */
  formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  },

  /**
   * 节流函数，限制调用频率
   * @param {Function} func - 要节流的函数
   * @param {number} limit - 时间间隔（毫秒）
   * @returns {Function}
   */
  throttle(func, limit) {
    let inThrottle = false;
    return function (...args) {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => { inThrottle = false; }, limit);
      }
    };
  },

  /**
   * 防抖函数
   * @param {Function} func - 要防抖的函数
   * @param {number} wait - 等待时间（毫秒）
   * @returns {Function}
   */
  debounce(func, wait) {
    let timeout;
    return function (...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => { func.apply(this, args); }, wait);
    };
  },

  _memoryStorage: new Map(),

  storageGet(key) {
    if (!key) return null;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch (e) {}
    return this._memoryStorage.has(key) ? this._memoryStorage.get(key) : null;
  },

  storageSet(key, value) {
    if (!key) return;
    const v = value === undefined ? null : value;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        if (v === null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, String(v));
        return;
      }
    } catch (e) {}
    if (v === null) this._memoryStorage.delete(key);
    else this._memoryStorage.set(key, String(v));
  },

  storageRemove(key) {
    if (!key) return;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
        return;
      }
    } catch (e) {}
    this._memoryStorage.delete(key);
  }
};
