/**
 * Config.js
 * 全局配置常量 - 所有队员共享，不可修改
 * 所有人必须引用此文件中的常量，确保数值一致
 */

const CONFIG = {
  // ===== 画布 =====
  CANVAS_WIDTH: 500,
  CANVAS_HEIGHT: 800,

  // ===== 球体 =====
  BALL_RADIUS: 18,
  BALL_SPEED_MIN: 300,       // 像素/秒
  BALL_SPEED_MAX: 600,       // 像素/秒

  // ===== 圆盘 =====
  DISK_RADIUS: 180,
  DISK_THICKNESS: 18,
  LAYER_HEIGHT: 80,
  ROTATION_SPEED_MIN: 40,    // 度/秒
  ROTATION_SPEED_MAX: 120,   // 度/秒

  // ===== 缺口角度（按层数范围） =====
  GAP_ANGLES: [
    { minLayer: 0,  maxLayer: 10, angle: 100 },
    { minLayer: 11, maxLayer: 20, angle: 85  },
    { minLayer: 21, maxLayer: 30, angle: 70  },
    { minLayer: 31, maxLayer: 40, angle: 60  },
    { minLayer: 41, maxLayer: Infinity, angle: 50 }
  ],

  // ===== 旋转速度（按层数范围） =====
  ROTATION_SPEEDS: [
    { minLayer: 0,  minLayer2: 10, speed: 40  },
    { minLayer: 11, minLayer2: 20, speed: 55  },
    { minLayer: 21, minLayer2: 30, speed: 70  },
    { minLayer: 31, minLayer2: 40, speed: 85  },
    { minLayer: 41, minLayer2: Infinity, speed: 100 }
  ],

  // ===== 球速（按层数范围） =====
  BALL_SPEEDS: [
    { minLayer: 0,  maxLayer: 10, speed: 300 },
    { minLayer: 11, maxLayer: 20, speed: 360 },
    { minLayer: 21, maxLayer: 30, speed: 420 },
    { minLayer: 31, maxLayer: 40, speed: 480 },
    { minLayer: 41, maxLayer: Infinity, speed: 540 }
  ],

  // ===== 反转概率加成（按层数范围） =====
  REVERSE_BONUS: [
    { minLayer: 0,  maxLayer: 10, bonus: 0    },
    { minLayer: 11, maxLayer: 20, bonus: 0.05 },
    { minLayer: 21, maxLayer: 30, bonus: 0.10 },
    { minLayer: 31, maxLayer: 40, bonus: 0.15 },
    { minLayer: 41, maxLayer: Infinity, bonus: 0.20 }
  ],

  // ===== 重力反转 =====
  REVERSE_BASE_PROBABILITY: 0.25,   // 基础触发概率 25%
  REVERSE_MAX_PROBABILITY: 0.60,     // 最大触发概率 60%
  REVERSE_GUARANTEE_LAYERS: 12,      // 保底触发层数
  REVERSE_DURATION_LAYERS: 5,        // 反转持续层数
  REVERSE_SPEED_MULT: 0.5,           // 反转初始速度倍率
  REVERSE_SPEED_MIN: 0.4,            // 速度下限
  REVERSE_SPEED_MAX: 0.8,            // 速度上限（反转期间）

  // ===== 渐变恢复 =====
  RECOVERY_SPEEDS: [0.6, 0.8, 1.0], // 反转结束后每层恢复速度倍率

  // ===== 碰撞 =====
  COLLISION_TOLERANCE: 3,             // 缺口边界宽容度 ±3°
  GAP_ANGLE_DIFF_LIMIT: 180,          // 相邻层角度差限制
  DANGER_GAP_BUFFER_DEG: 6,

  // ===== 输入 =====
  CLICK_ROTATION_ANGLE: 15,          // 单次点击旋转角度
  CLICK_COOLDOWN: 0.05,              // 点击冷却时间（秒）
  DRAG_SENSITIVITY: 0.5,             // 拖拽灵敏度（度/像素）
  MAX_ROTATION_SPEED: 720,           // 最大旋转速度（度/秒）

  // ===== 分数 =====
  SCORE_PER_LAYER: 10,

  // ===== 连击 =====
  COMBO_MULTIPLIERS: [
    { minCombo: 0, maxCombo: 2, multiplier: 1.0 },
    { minCombo: 3, maxCombo: 4, multiplier: 1.5 },
    { minCombo: 5, maxCombo: 7, multiplier: 2.0 },
    { minCombo: 8, maxCombo: Infinity, multiplier: 2.5 }
  ],

  // ===== 动态调速（反转期间） =====
  SPEED_PERFECT_THRESHOLD: 0.7,      // 连续 2 层 < 此值 = 优秀
  SPEED_PERFECT_COUNT: 2,
  SPEED_PERFECT_BOOST: 0.10,         // 优秀时 +10%
  SPEED_SLOW_THRESHOLD: 2.0,         // 连续 3 层 > 此值 = 缓慢
  SPEED_SLOW_COUNT: 3,

  // ===== localStorage Keys =====
  STORAGE_KEYS: {
    BEST_LAYER: 'gravityBall_bestLayer',
    BEST_SCORE: 'gravityBall_bestScore',
    SOUND_ENABLED: 'gravityBall_soundEnabled',
    VIBRATION_ENABLED: 'gravityBall_vibrationEnabled',
    DISK_SKIN: 'gravityBall_diskSkin',
    BALL_SKIN: 'gravityBall_ballSkin',
    CYLINDER_SKIN: 'gravityBall_cylinderSkin',
    DISK_RANDOM: 'gravityBall_diskRandomSkin',
    BALL_RANDOM: 'gravityBall_ballRandomSkin',
    CYLINDER_RANDOM: 'gravityBall_cylinderRandomSkin',
    BG_SKIN: 'gravityBall_bgSkin',
    DISK_BREAK_SOUND: 'gravityBall_diskBreakSound',
    DISK_BREAK_SOUND_ENABLED: 'gravityBall_diskBreakSoundEnabled',
    PRAISE_SOUND_ENABLED: 'gravityBall_praiseSoundEnabled'
  },

  DEFAULT_SKINS: {
    disk: 'blue',
    ball: 'yellow',
    cylinder: 'gray'
  },

  SKINS: {
    disk: {
      blue: {
        safe: { color: 0x1e66ff, emissive: 0x1e66ff, emissiveIntensity: 0.75 },
        danger: { color: 0xe8eef6, emissive: 0xe8eef6, emissiveIntensity: 0.4 }
      },
      green: {
        safe: { color: 0x00ff6a, emissive: 0x00ff6a, emissiveIntensity: 0.8 },
        danger: { color: 0x0b5b2a, emissive: 0x0b5b2a, emissiveIntensity: 0.28 }
      },
      purple: {
        safe: { color: 0xb84cff, emissive: 0xb84cff, emissiveIntensity: 0.72 },
        danger: { color: 0x3b0a6b, emissive: 0x3b0a6b, emissiveIntensity: 0.28 }
      }
    },
    ball: {
      yellow: { color: 0xfff200, emissive: 0xfff200, emissiveIntensity: 0.22, metalness: 0.0, roughness: 0.65 },
      mint: { color: 0x00ffd5, emissive: 0x00ffd5, emissiveIntensity: 0.22, metalness: 0.0, roughness: 0.62 },
      magenta: { color: 0xb84cff, emissive: 0xb84cff, emissiveIntensity: 0.22, metalness: 0.0, roughness: 0.62 }
    },
    cylinder: {
      gray: { color: 0xeeeeee, metalness: 0.12, roughness: 0.55 },
      steelBlue: { color: 0xd6d6d6, metalness: 0.12, roughness: 0.55 },
      dark: { color: 0x2b2b2b, metalness: 0.12, roughness: 0.55 }
    }
  },

  // ===== 音效参数 =====
  SOUNDS: {
    PASS:            { wave: 'sine',     freq: 800,  duration: 0.08 },
    REVERSE_TRIGGER: { wave: 'sweep',    freqStart: 200, freqEnd: 800, duration: 0.3 },
    REVERSE_END:     { wave: 'decay',    freq: 400,  duration: 0.15 },
    FAIL:            { wave: 'noise',    freqStart: 500, freqEnd: 100, duration: 0.4 },
    COMBO_UP:        { wave: 'arpeggio', freq: 600,  duration: 0.1 },
    HINT:            { wave: 'double',   freq: 600,  duration: 0.2 },
    PERFECT:         { wave: 'sine',     freq: 950,  duration: 0.12 },
    EXCELLENT:       { wave: 'sweep',    freqStart: 650, freqEnd: 1200, duration: 0.14 }
  },

  // ===== 特效时长 =====
  EFFECT_DURATION: {
    PASS: 0.1,
    COMBO: 0.3,
    REVERSE_TRIGGER: 0.5,
    REVERSE_END: 0.3,
    REVERSE_END_HINT: 1.0,
    GAME_OVER: 0.4
  }
};
