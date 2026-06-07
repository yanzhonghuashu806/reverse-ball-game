/**
 * ScoreManager.js - 队员C
 * 分数管理模块，管理分数、连击、层数和数据持久化
 * 依赖: CONFIG
 */

class ScoreManager {
  constructor() {
    this.score = 0;
    this.currentLayer = 0;
    this.combo = 0;
    this.bestLayer = 0;
    this.bestScore = 0;
    this.loadStoredData();
  }

  addScore(gainedOverride = null) {
    if (typeof gainedOverride === 'number' && Number.isFinite(gainedOverride)) {
      this.score += gainedOverride;
      return;
    }
    const multiplier = this.getComboMultiplier();
    const gained = Math.floor(CONFIG.SCORE_PER_LAYER * multiplier);
    this.score += gained;
  }

  getComboMultiplier() {
    for (let i = 0; i < CONFIG.COMBO_MULTIPLIERS.length; i++) {
      const range = CONFIG.COMBO_MULTIPLIERS[i];
      if (this.combo >= range.minCombo && this.combo <= range.maxCombo) {
        return range.multiplier;
      }
    }
    return 1.0;
  }

  incrementCombo() {
    const oldMult = this.getComboMultiplier();
    this.combo++;
    const newMult = this.getComboMultiplier();
    return newMult > oldMult;
  }

  resetCombo() {
    this.combo = 0;
  }

  updateLayer(direction) {
    this.currentLayer += direction;
    if (this.currentLayer < 0) {
      this.currentLayer = 0;
    }
  }

  getCurrentLayer() {
    return this.currentLayer;
  }

  getBestLayer() {
    return this.bestLayer;
  }

  getCurrentScore() {
    return this.score;
  }

  getBestScore() {
    return this.bestScore;
  }

  saveRecords() {
    if (this.currentLayer > this.bestLayer) {
      this.bestLayer = this.currentLayer;
      try {
        localStorage.setItem(CONFIG.STORAGE_KEYS.BEST_LAYER, String(this.bestLayer));
      } catch (e) {
        console.warn('localStorage not available');
      }
    }
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      try {
        localStorage.setItem(CONFIG.STORAGE_KEYS.BEST_SCORE, String(this.bestScore));
      } catch (e) {
        console.warn('localStorage not available');
      }
    }
  }

  getComboState() {
    return { count: this.combo, multiplier: this.getComboMultiplier() };
  }

  reset() {
    this.score = 0;
    this.currentLayer = 0;
    this.combo = 0;
  }

  loadStoredData() {
    try {
      const bl = localStorage.getItem(CONFIG.STORAGE_KEYS.BEST_LAYER);
      if (bl !== null) {
        this.bestLayer = parseInt(bl, 10) || 0;
      }
      const bs = localStorage.getItem(CONFIG.STORAGE_KEYS.BEST_SCORE);
      if (bs !== null) {
        this.bestScore = parseInt(bs, 10) || 0;
      }
    } catch (e) {
      console.warn('localStorage not available');
    }
  }

  getState() {
    return {
      score: this.score,
      currentLayer: this.currentLayer,
      combo: this.combo,
      comboMultiplier: this.getComboMultiplier(),
      bestLayer: this.bestLayer,
      bestScore: this.bestScore
    };
  }
}
