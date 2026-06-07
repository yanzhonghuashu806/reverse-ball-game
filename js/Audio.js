/**
 * Audio.js - 队员B
 * 音频系统，使用 Web Audio API 合成音效
 * 依赖: CONFIG
 */

class Audio {
  constructor() {
    this.ctx = null;
    this.soundEnabled = true;
    this.masterGain = null;
    this.diskBreakSoundSrc = null;
    this.diskBreakAudio = null;
    this.diskBreakSoundEnabled = true;
    this.praiseAudio = null;
    this.praiseSoundEnabled = true;
    this.praiseSrcMap = {
      AMAZING: 'audio/amzing.mp3',
      EXCELLENT: 'audio/excellent.mp3',
      UNBELIEVABLE: 'audio/unbelievable.mp3'
    };

    const stored = Utils.storageGet(CONFIG.STORAGE_KEYS.SOUND_ENABLED);
    if (stored !== null) {
      this.soundEnabled = stored === 'true';
    }
    const breakStored = Utils.storageGet(CONFIG.STORAGE_KEYS.DISK_BREAK_SOUND_ENABLED);
    if (breakStored !== null) {
      this.diskBreakSoundEnabled = breakStored === 'true';
    }
    const praiseStored = Utils.storageGet(CONFIG.STORAGE_KEYS.PRAISE_SOUND_ENABLED);
    if (praiseStored !== null) {
      this.praiseSoundEnabled = praiseStored === 'true';
    }
  }

  /** 初始化 AudioContext（需在用户交互后调用） */
  initAudioContext() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.5;
      this.masterGain.connect(this.ctx.destination);
    } catch (e) {
      console.warn('Web Audio API not supported');
    }
  }

  /** 通过缺口音效 - 正弦波 800Hz 0.08秒 */
  playPassSound() {
    if (!this.ctx || !this.soundEnabled) return;
    const now = this.ctx.currentTime;
    const s = CONFIG.SOUNDS.PASS;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = s.freq;
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + s.duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + s.duration);
  }

  /** 反转触发音效 - 滑音 200→800Hz 0.3秒 */
  playReverseTriggerSound() {
    if (!this.ctx || !this.soundEnabled) return;
    const now = this.ctx.currentTime;
    const s = CONFIG.SOUNDS.REVERSE_TRIGGER;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(s.freqStart, now);
    osc.frequency.linearRampToValueAtTime(s.freqEnd, now + s.duration);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + s.duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + s.duration);
  }

  /** 反转结束音效 - 快速衰减 400Hz 0.15秒 */
  playReverseEndSound() {
    if (!this.ctx || !this.soundEnabled) return;
    const now = this.ctx.currentTime;
    const s = CONFIG.SOUNDS.REVERSE_END;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = s.freq;
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + s.duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + s.duration);
  }

  /** 失败音效 - 噪声+降调 500→100Hz 0.4秒 */
  playFailSound() {
    if (!this.ctx || !this.soundEnabled) return;
    const now = this.ctx.currentTime;
    const s = CONFIG.SOUNDS.FAIL;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(s.freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(s.freqEnd, now + s.duration);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + s.duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + s.duration);
  }

  /** 连击提升音效 - 短促琶音 中频 0.1秒 */
  playComboUpSound() {
    if (!this.ctx || !this.soundEnabled) return;
    const now = this.ctx.currentTime;
    const s = CONFIG.SOUNDS.COMBO_UP;
    const step = s.duration / 3;
    const notes = [s.freq, s.freq * 1.25, s.freq * 1.5];

    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const startTime = now + i * step;
      osc.frequency.value = notes[i];
      gain.gain.setValueAtTime(0.2, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + step);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(startTime);
      osc.stop(startTime + step);
    }
  }

  playPerfectSound() {
    if (!this.ctx || !this.soundEnabled) return;
    const now = this.ctx.currentTime;
    const s = CONFIG.SOUNDS.PERFECT;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = s.freq;
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + s.duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + s.duration);
  }

  playExcellentSound() {
    if (!this.ctx || !this.soundEnabled) return;
    const now = this.ctx.currentTime;
    const s = CONFIG.SOUNDS.EXCELLENT;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(s.freqStart, now);
    osc.frequency.linearRampToValueAtTime(s.freqEnd, now + s.duration);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + s.duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + s.duration);
  }

  /** 提示音效 - 双短音 600Hz 0.2秒 */
  playHintSound() {
    if (!this.ctx || !this.soundEnabled) return;
    const now = this.ctx.currentTime;
    const s = CONFIG.SOUNDS.HINT;
    const beepDuration = 0.05;
    const gap = 0.06;

    for (let i = 0; i < 2; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const startTime = now + i * (beepDuration + gap);
      osc.frequency.value = s.freq;
      gain.gain.setValueAtTime(0.25, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + beepDuration);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(startTime);
      osc.stop(startTime + beepDuration);
    }
  }

  /** 切换音效开关 */
  toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    Utils.storageSet(CONFIG.STORAGE_KEYS.SOUND_ENABLED, String(this.soundEnabled));
  }

  /**
   * 获取音效状态
   * @returns {boolean}
   */
  isSoundEnabled() {
    return this.soundEnabled;
  }

  /**
   * 设置音量
   * @param {number} volume - 0~1
   */
  setVolume(volume) {
    if (this.masterGain) {
      this.masterGain.gain.value = Math.max(0, Math.min(1, volume));
    }
  }

  /**
   * 统一播放入口
   * @param {string} soundType - 'pass'|'reverse_trigger'|'reverse_end'|'fail'|'combo_up'|'hint'|'perfect'|'excellent'
   */
  playSound(soundType) {
    if (!this.soundEnabled) return;
    this.initAudioContext();
    switch (soundType) {
      case 'pass':
        this.playPassSound();
        break;
      case 'reverse_trigger':
        this.playReverseTriggerSound();
        break;
      case 'reverse_end':
        this.playReverseEndSound();
        break;
      case 'fail':
        this.playFailSound();
        break;
      case 'combo_up':
        this.playComboUpSound();
        break;
      case 'hint':
        this.playHintSound();
        break;
      case 'perfect':
        this.playPerfectSound();
        break;
      case 'excellent':
        this.playExcellentSound();
        break;
    }
  }

  setDiskBreakSoundSource(src) {
    if (this.diskBreakAudio) {
      try {
        this.diskBreakAudio.pause();
        this.diskBreakAudio.currentTime = 0;
        this.diskBreakAudio.src = '';
        this.diskBreakAudio.load();
      } catch (e) {}
      this.diskBreakAudio = null;
    }
    if (!src) {
      this.diskBreakSoundSrc = null;
      this.diskBreakAudio = null;
      return;
    }
    const resolved = encodeURI(src);
    this.diskBreakSoundSrc = resolved;
    try {
      const a = new window.Audio(resolved);
      a.preload = 'auto';
      a.volume = 0.75;
      a.addEventListener('error', (ev) => {
        if (ev && ev.stopPropagation) ev.stopPropagation();
      });
      a.addEventListener('abort', (ev) => {
        if (ev && ev.stopPropagation) ev.stopPropagation();
      });
      this.diskBreakAudio = a;
    } catch (e) {
      this.diskBreakAudio = null;
    }
  }

  setDiskBreakSoundEnabled(enabled) {
    this.diskBreakSoundEnabled = !!enabled;
    Utils.storageSet(CONFIG.STORAGE_KEYS.DISK_BREAK_SOUND_ENABLED, String(this.diskBreakSoundEnabled));
    if (!this.diskBreakSoundEnabled && this.diskBreakAudio) {
      try {
        this.diskBreakAudio.pause();
        this.diskBreakAudio.currentTime = 0;
      } catch (e) {}
    }
  }

  isDiskBreakSoundEnabled() {
    return this.diskBreakSoundEnabled;
  }

  setPraiseSoundEnabled(enabled) {
    this.praiseSoundEnabled = !!enabled;
    Utils.storageSet(CONFIG.STORAGE_KEYS.PRAISE_SOUND_ENABLED, String(this.praiseSoundEnabled));
    if (!this.praiseSoundEnabled && this.praiseAudio) {
      try {
        this.praiseAudio.pause();
        this.praiseAudio.currentTime = 0;
      } catch (e) {}
    }
  }

  isPraiseSoundEnabled() {
    return this.praiseSoundEnabled;
  }

  playDiskBreakSound() {
    if (!this.soundEnabled) return;
    if (!this.diskBreakSoundEnabled) {
      this.playSound('pass');
      return;
    }
    if (!this.diskBreakAudio) {
      this.playSound('pass');
      return;
    }
    try {
      this.diskBreakAudio.pause();
      this.diskBreakAudio.currentTime = 0;
      const p = this.diskBreakAudio.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (e) {
      this.playSound('pass');
    }
  }

  playPraise(label) {
    if (!this.soundEnabled) return;
    if (!this.praiseSoundEnabled) return;
    const src = this.praiseSrcMap && label ? this.praiseSrcMap[label] : null;
    if (!src) return;

    if (!this.praiseAudio) {
      try {
        const a = new window.Audio(encodeURI(src));
        a.preload = 'auto';
        a.volume = 0.75;
        a.addEventListener('error', (ev) => {
          if (ev && ev.stopPropagation) ev.stopPropagation();
        });
        a.addEventListener('abort', (ev) => {
          if (ev && ev.stopPropagation) ev.stopPropagation();
        });
        this.praiseAudio = a;
      } catch (e) {
        this.praiseAudio = null;
      }
    }

    if (!this.praiseAudio) return;
    try {
      const resolved = encodeURI(src);
      if (this.praiseAudio.src !== resolved && !this.praiseAudio.src.endsWith(resolved)) {
        this.praiseAudio.pause();
        this.praiseAudio.currentTime = 0;
        this.praiseAudio.src = resolved;
        this.praiseAudio.load();
      } else {
        this.praiseAudio.pause();
        this.praiseAudio.currentTime = 0;
      }
      const p = this.praiseAudio.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (e) {}
  }

  /** 销毁 */
  destroy() {
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
