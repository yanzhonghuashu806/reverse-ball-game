/**
 * Renderer.js - 队员C
 * 渲染器模块，负责所有游戏元素的绘制
 * 依赖: CONFIG
 */

class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = CONFIG.CANVAS_WIDTH;
    this.height = CONFIG.CANVAS_HEIGHT;
    this.setCanvasSize();
  }

  setCanvasSize() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.canvas.style.width = this.width + 'px';
    this.canvas.style.height = this.height + 'px';
    this.ctx.scale(dpr, dpr);
  }

  clear() {
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  _degToCanvasRad(deg) {
    return (deg - 90) * Math.PI / 180;
  }

  renderCylinder(ctx) {
    ctx.save();

    const cx = CONFIG.CANVAS_WIDTH / 2;
    const r = 30;
    const topY = -80;
    const bottomY = CONFIG.CANVAS_HEIGHT + 120;

    const grad = ctx.createLinearGradient(cx - r, 0, cx + r, 0);
    grad.addColorStop(0, '#cfcfcf');
    grad.addColorStop(0.35, '#f7f7f7');
    grad.addColorStop(0.7, '#e4e4e4');
    grad.addColorStop(1, '#bdbdbd');

    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, topY, r * 2, bottomY - topY);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(cx + r * 0.65, topY, r * 0.35, bottomY - topY);

    ctx.beginPath();
    ctx.ellipse(cx, topY, r, r * 0.35, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f5f5f5';
    ctx.fill();
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, bottomY, r, r * 0.35, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#dcdcdc';
    ctx.fill();

    ctx.restore();
  }

  renderDisk(ctx, disk, theme) {
    ctx.save();

    const cx = CONFIG.CANVAS_WIDTH / 2;
    const cy = disk.yPosition;
    const outerR = CONFIG.DISK_RADIUS;
    const innerR = 30;
    const thickness = 15; // 圆盘厚度（3D效果）
    const tiltY = disk.tiltY || 0.35;

    const gapStart = disk.gapStartAngle + disk.rotation;
    const gapEnd = disk.gapEndAngle + disk.rotation;

    const gapStartRad = this._degToCanvasRad(gapStart);
    const gapEndRad = this._degToCanvasRad(gapEnd);

    // ===== 1. 绘制底部阴影/厚度层（3D立体效果）=====
    ctx.beginPath();
    ctx.ellipse(cx, cy + thickness, outerR, outerR * tiltY, 0, gapEndRad, gapStartRad, false);
    ctx.ellipse(cx, cy + thickness, innerR, innerR * tiltY, 0, gapStartRad, gapEndRad, true);
    ctx.closePath();
    ctx.fillStyle = '#1a1a1a'; // 最深色（底部）
    ctx.fill();

    // ===== 2. 绘制中间厚度层 =====
    ctx.beginPath();
    ctx.ellipse(cx, cy + thickness * 0.5, outerR, outerR * tiltY, 0, gapEndRad, gapStartRad, false);
    ctx.ellipse(cx, cy + thickness * 0.5, innerR, innerR * tiltY, 0, gapStartRad, gapEndRad, true);
    ctx.closePath();
    ctx.fillStyle = '#2d2d2d'; // 中间色
    ctx.fill();

    // ===== 3. 绘制主体圆盘（深灰色）=====
    ctx.beginPath();
    ctx.ellipse(cx, cy, outerR, outerR * tiltY, 0, gapEndRad, gapStartRad, false);
    ctx.ellipse(cx, cy, innerR, innerR * tiltY, 0, gapStartRad, gapEndRad, true);
    ctx.closePath();
    
    // 主体颜色：深灰/黑色
    const diskGradient = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    diskGradient.addColorStop(0, '#3d3d3d');
    diskGradient.addColorStop(1, '#252525');
    ctx.fillStyle = diskGradient;
    ctx.fill();

    // ===== 4. 绘制缺口边缘荧光光效 =====
    ctx.strokeStyle = '#00ff88'; // 荧光绿
    ctx.lineWidth = 3;
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 15;
    
    // 缺口起始边缘
    const iStartX = cx + innerR * Math.cos(gapStartRad);
    const iStartY = cy + innerR * tiltY * Math.sin(gapStartRad);
    const oStartX = cx + outerR * Math.cos(gapStartRad);
    const oStartY = cy + outerR * tiltY * Math.sin(gapStartRad);
    ctx.beginPath();
    ctx.moveTo(iStartX, iStartY);
    ctx.lineTo(oStartX, oStartY);
    ctx.stroke();
    
    // 缺口结束边缘
    const iEndX = cx + innerR * Math.cos(gapEndRad);
    const iEndY = cy + innerR * tiltY * Math.sin(gapEndRad);
    const oEndX = cx + outerR * Math.cos(gapEndRad);
    const oEndY = cy + outerR * tiltY * Math.sin(gapEndRad);
    ctx.beginPath();
    ctx.moveTo(iEndX, iEndY);
    ctx.lineTo(oEndX, oEndY);
    ctx.stroke();

    ctx.shadowBlur = 0;

    ctx.restore();
  }

  renderBall(ctx, ball) {
    ctx.save();

    ctx.shadowBlur = 20;
    if (ball.gravityDir === -1) {
      ctx.shadowColor = 'rgba(102, 126, 234, 0.8)';
      ctx.fillStyle = '#667eea';
    } else {
      ctx.shadowColor = 'rgba(255, 107, 53, 0.8)';
      ctx.fillStyle = '#ff6b35';
    }

    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.restore();
  }

  renderBackground(ctx, gravityDirection) {
    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);

    if (gravityDirection === -1) {
      gradient.addColorStop(0, '#667eea');
      gradient.addColorStop(1, '#2d1b69');
    } else {
      gradient.addColorStop(0, '#ff6b35');
      gradient.addColorStop(1, '#8b0000');
    }

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  renderUI(ctx, gameState) {
    const cx = CONFIG.CANVAS_WIDTH / 2;

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('分数: ' + gameState.score, 16, 36);

    ctx.textAlign = 'center';
    ctx.fillText('层数: ' + gameState.currentLayer, cx, 36);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd700';
    ctx.fillText('\u{1F3C6} ' + gameState.bestLayer, CONFIG.CANVAS_WIDTH - 16, 36);
    ctx.restore();

    if (gameState.combo >= 3) {
      this.renderComboIndicator(ctx, gameState.combo,
        cx, CONFIG.CANVAS_HEIGHT / 2);
    }
  }

  renderComboIndicator(ctx, combo, x, y) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillStyle = '#ffd700';
    ctx.shadowColor = 'rgba(255, 215, 0, 0.8)';
    ctx.shadowBlur = 20;

    let multText = 'x1.0';
    if (combo >= 8) {
      multText = 'x2.5';
    } else if (combo >= 5) {
      multText = 'x2.0';
    } else if (combo >= 3) {
      multText = 'x1.5';
    }

    ctx.fillText(multText, x, y);
    ctx.restore();
  }

  renderGameOverPanel(ctx, score, bestScore, layer, bestLayer) {
    const cx = CONFIG.CANVAS_WIDTH / 2;
    const cy = CONFIG.CANVAS_HEIGHT / 2;

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText('游戏结束', cx, cy - 80);

    ctx.font = '18px sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillText('本局分数', cx - 60, cy - 20);
    ctx.fillText('到达层数', cx + 60, cy - 20);

    ctx.font = 'bold 28px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(score), cx - 60, cy + 16);
    ctx.fillText(String(layer), cx + 60, cy + 16);

    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#ffd700';
    ctx.fillText('最高分: ' + bestScore + '  |  最高层: ' + bestLayer, cx, cy + 60);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 80, cy + 80, 160, 48);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('重来', cx, cy + 112);

    ctx.restore();
  }

  renderStartMenu(ctx) {
    const cx = CONFIG.CANVAS_WIDTH / 2;
    const cy = CONFIG.CANVAS_HEIGHT / 2;

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.textAlign = 'center';

    const titleGrad = ctx.createLinearGradient(cx - 80, cy - 80, cx + 80, cy - 40);
    titleGrad.addColorStop(0, '#ff6b6b');
    titleGrad.addColorStop(1, '#feca57');
    ctx.fillStyle = titleGrad;
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('反转球球', cx, cy - 70);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.font = '14px sans-serif';
    ctx.fillText('Flip Gravity', cx, cy - 38);

    ctx.restore();
  }

  renderPauseOverlay(ctx) {
    const cx = CONFIG.CANVAS_WIDTH / 2;
    const cy = CONFIG.CANVAS_HEIGHT / 2;

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText('暂停中', cx, cy);
    ctx.restore();
  }

  renderOrientationWarning(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('请竖屏游玩', CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT / 2);
    ctx.restore();
  }

  render(gameState) {
    this.clear();

    const gd = gameState.gravityDirection || 1;
    this.renderBackground(this.ctx, gd);
    this.renderCylinder(this.ctx);

    if (gameState.world && gameState.world.disks && gameState.world.disks.length > 0) {
      const theme = gd === -1 ? 'rising' : 'falling';
      for (let i = 0; i < gameState.world.disks.length; i++) {
        const disk = gameState.world.disks[i];
        if (disk.yPosition >= -CONFIG.DISK_RADIUS &&
            disk.yPosition <= CONFIG.CANVAS_HEIGHT + CONFIG.DISK_RADIUS) {
          this.renderDisk(this.ctx, disk, theme);
        }
      }
    }

    if (gameState.ball) {
      this.renderBall(this.ctx, gameState.ball);
    }

    this.renderUI(this.ctx, gameState);

    // menu状态不渲染Canvas遮罩（HTML已有菜单）
    // switch (gameState.state) {
    //   case 'menu':
    //     this.renderStartMenu(this.ctx);
    //     break;
    //   case 'paused':
    //     this.renderPauseOverlay(this.ctx);
    //     break;
    //   case 'gameover':
    //     // HTML已有游戏结束面板
    //     break;
    // }

    if (gameState.state === 'paused') {
      this.renderPauseOverlay(this.ctx);
    }
  }

  screenToCanvas(x, y) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (x - rect.left) * (this.width / rect.width),
      y: (y - rect.top) * (this.height / rect.height)
    };
  }
}
