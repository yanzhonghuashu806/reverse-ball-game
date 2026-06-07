/**
 * main.js - 队员C
 * 游戏入口文件，初始化游戏实例，处理全局事件
 * 依赖: Game
 */

let game = null;
let gameReady = false;

document.addEventListener('DOMContentLoaded', () => {
  initGame();
});

function initGame() {
  const canvas = document.getElementById('gameCanvas');
  if (!canvas) {
    console.error('画布元素未找到');
    return;
  }
  game = new Game(canvas);
  try {
    game.init();
    gameReady = true;
    clearInitErrorText();
  } catch (e) {
    gameReady = false;
    console.error(e);
    showInitErrorText('初始化失败，请重新打开或刷新页面后再试');
  } finally {
    bindUIButtons();
  }
}

function bindUIButtons() {
  const startBtn = document.getElementById('startBtn');
  if (startBtn) {
    startBtn.addEventListener('click', () => {
      hideGuidePanel();
      if (game && gameReady) {
        game.start();
        return;
      }
      showInitErrorText('初始化失败，请重新打开或刷新页面后再试');
    });
  }

  const guideBtn = document.getElementById('guideBtn');
  if (guideBtn) {
    guideBtn.addEventListener('click', () => {
      showGuidePanel();
    });
  }

  const guideCloseBtn = document.getElementById('guideCloseBtn');
  if (guideCloseBtn) {
    guideCloseBtn.addEventListener('click', () => {
      hideGuidePanel();
    });
  }

  const restartBtn = document.getElementById('restartBtn');
  if (restartBtn) {
    restartBtn.addEventListener('click', () => {
      restartGame();
    });
  }

  const reviveBtn = document.getElementById('reviveBtn');
  if (reviveBtn) {
    reviveBtn.addEventListener('click', () => {
      if (game) {
        game.revive();
      }
    });
  }
}

function restartGame() {
  if (game) {
    // 直接重置游戏状态，而不是销毁重建
    game.reset();
  }
}

function showInitErrorText(text) {
  const menu = document.getElementById('startMenu');
  if (!menu) return;
  let el = document.getElementById('initErrorText');
  if (!el) {
    el = document.createElement('div');
    el.id = 'initErrorText';
    el.style.marginTop = '10px';
    el.style.color = '#d64545';
    el.style.fontSize = '14px';
    el.style.textAlign = 'center';
    menu.appendChild(el);
  }
  el.textContent = text || '';
}

function clearInitErrorText() {
  const el = document.getElementById('initErrorText');
  if (el && el.parentNode) el.parentNode.removeChild(el);
}

function showGuidePanel() {
  const p = document.getElementById('guidePanel');
  if (p) p.classList.remove('hidden');
}

function hideGuidePanel() {
  const p = document.getElementById('guidePanel');
  if (p) p.classList.add('hidden');
}

window.addEventListener('error', (e) => {
  console.error(e);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game && game.state === 'playing') {
    game.togglePause();
  }
});

window.addEventListener('resize', () => {
  if (game && game.renderer) {
    game.renderer.setCanvasSize();
  }
});

window.addEventListener('beforeunload', () => {
  if (game && game.scoreManager) {
    game.scoreManager.saveRecords();
  }
});
