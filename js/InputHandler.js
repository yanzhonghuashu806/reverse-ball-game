/**
 * InputHandler.js - 队员B
 * 输入处理模块，处理触摸和鼠标事件
 * 依赖: CONFIG
 */

class InputHandler {
  /**
   * @param {HTMLCanvasElement} canvas - 画布元素
   * @param {function} onRotateCallback - 旋转回调 function(deltaX: number)
   */
  constructor(canvas, onRotateCallback) {
    this.canvas = canvas;
    this.onRotateCallback = onRotateCallback;
    this.enabled = true;
    this.lastClickTime = 0;
    this.isDragging = false;
    this.lastDragX = 0;
    this.lastDragY = 0;

    this._boundTouchStart = (e) => this.onTouchStart(e);
    this._boundTouchMove = (e) => this.onTouchMove(e);
    this._boundTouchEnd = (e) => this.onTouchEnd(e);
    this._boundMouseDown = (e) => this.onMouseDown(e);
    this._boundMouseMove = (e) => this.onMouseMove(e);
    this._boundMouseUp = (e) => this.onMouseUp(e);

    this.bindEvents();
  }

  /** 绑定所有事件监听器 */
  bindEvents() {
    this.canvas.addEventListener('touchstart', this._boundTouchStart, { passive: false });
    this.canvas.addEventListener('touchmove', this._boundTouchMove, { passive: false });
    this.canvas.addEventListener('touchend', this._boundTouchEnd);
    this.canvas.addEventListener('mousedown', this._boundMouseDown);
    this.canvas.addEventListener('mousemove', this._boundMouseMove);
    this.canvas.addEventListener('mouseup', this._boundMouseUp);
  }

  /**
   * 触摸开始
   * @param {TouchEvent} e
   */
  onTouchStart(e) {
    e.preventDefault();
    if (!this.enabled) return;
    const touch = e.touches[0];
    this.isDragging = true;
    this.lastDragX = touch.clientX;
    this.lastDragY = touch.clientY;
  }

  /**
   * 触摸移动（拖拽旋转）
   * @param {TouchEvent} e
   */
  onTouchMove(e) {
    e.preventDefault();
    if (!this.enabled || !this.isDragging) return;
    const touch = e.touches[0];
    const deltaX = touch.clientX - this.lastDragX;
    this.lastDragX = touch.clientX;
    this.lastDragY = touch.clientY;

    if (Math.abs(deltaX) < 1) return;

    this.lastClickTime = performance.now();
    this.onRotateCallback(deltaX);
  }

  /** 触摸结束 */
  onTouchEnd(e) {
    this.isDragging = false;
  }

  /**
   * 鼠标按下
   * @param {MouseEvent} e
   */
  onMouseDown(e) {
    if (!this.enabled) return;
    this.isDragging = true;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
  }

  /** 鼠标移动 */
  onMouseMove(e) {
    if (!this.enabled || !this.isDragging) return;
    const deltaX = e.clientX - this.lastDragX;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;

    if (Math.abs(deltaX) < 1) return;

    this.lastClickTime = performance.now();
    this.onRotateCallback(deltaX);
  }

  /** 鼠标抬起 */
  onMouseUp(e) {
    this.isDragging = false;
  }

  /**
   * 判断点击区域
   * @param {number} x - 点击X坐标
   * @param {number} canvasWidth - 画布显示宽度
   * @returns {'left'|'right'}
   */
  getClickRegion(x, canvasWidth) {
    return x < canvasWidth / 2 ? 'left' : 'right';
  }

  /**
   * 触发旋转
   * @param {'left'|'right'} direction
   */
  triggerRotation(direction) {
    if (this.isCooldownActive()) return;
    this.lastClickTime = performance.now();
    this.onRotateCallback(direction);
  }

  /**
   * 检查是否在冷却期
   * @returns {boolean}
   */
  isCooldownActive() {
    return (performance.now() - this.lastClickTime) < (CONFIG.CLICK_COOLDOWN * 1000);
  }

  /**
   * 启用/禁用输入
   * @param {boolean} enabled
   */
  setEnabled(enabled) {
    this.enabled = enabled;
  }

  /** 销毁，移除所有事件监听 */
  destroy() {
    this.canvas.removeEventListener('touchstart', this._boundTouchStart);
    this.canvas.removeEventListener('touchmove', this._boundTouchMove);
    this.canvas.removeEventListener('touchend', this._boundTouchEnd);
    this.canvas.removeEventListener('mousedown', this._boundMouseDown);
    this.canvas.removeEventListener('mousemove', this._boundMouseMove);
    this.canvas.removeEventListener('mouseup', this._boundMouseUp);
  }
}
