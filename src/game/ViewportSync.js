// src/game/ViewportSync.js — Guarantees identical visual alignment on all screen sizes
export class ViewportSync {
  constructor(canvas, logicalW = 1280, logicalH = 720) {
    this.canvas = canvas;
    this.logicalW = logicalW;
    this.logicalH = logicalH;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.dpr = 1;
    this.resize();
  }
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(rect.width * this.dpr));
    this.canvas.height = Math.max(1, Math.round(rect.height * this.dpr));
    this.scale = Math.min(rect.width / this.logicalW, rect.height / this.logicalH);
    this.offsetX = (rect.width - this.logicalW * this.scale) * 0.5;
    this.offsetY = (rect.height - this.logicalH * this.scale) * 0.5;
  }
  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const cssX = clientX - rect.left;
    const cssY = clientY - rect.top;
    const arenaX = (cssX - this.offsetX) / this.scale;
    const arenaY = (cssY - this.offsetY) / this.scale;
    return {
      x: arenaX - this.logicalW * 0.5,
      y: arenaY - this.logicalH * 0.5,
    };
  }
  beginWorldFrame(ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#070910';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const totalScale = this.scale * this.dpr;
    const centerX = (this.offsetX + (this.logicalW * 0.5) * this.scale) * this.dpr;
    const centerY = (this.offsetY + (this.logicalH * 0.5) * this.scale) * this.dpr;
    ctx.setTransform(totalScale, 0, 0, totalScale, centerX, centerY);
  }
}