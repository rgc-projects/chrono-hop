import { VIRTUAL_W, VIRTUAL_H } from './config.js';

// Real-time 2D Dynamic Lightmap & Phase-Shift Radial Ripple Compositor
// Runs at half resolution for ultra-fast 60fps soft glow + crisp pixel contrast!

export class LightingEngine {
  constructor() {
    this.scale = 2;
    this.w = VIRTUAL_W / this.scale;
    this.h = VIRTUAL_H / this.scale;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    this.ctx = this.canvas.getContext('2d');
    this.enabled = true;
    this.lastLightCount = 0;

    // Phase-shift expanding shockwave effect
    this.phaseWave = {
      active: false,
      x: 0,
      y: 0,
      radius: 0,
      maxRadius: 560,
      toRealm: 'sun',
      alpha: 0,
    };
  }

  triggerPhaseWave(screenX, screenY, toRealm) {
    this.phaseWave.active = true;
    this.phaseWave.x = screenX;
    this.phaseWave.y = screenY;
    this.phaseWave.radius = 6;
    this.phaseWave.toRealm = toRealm;
    this.phaseWave.alpha = 1;
  }

  update(dt) {
    if (this.phaseWave.active) {
      this.phaseWave.radius += dt * 1080;
      this.phaseWave.alpha = Math.max(0, 1 - this.phaseWave.radius / this.phaseWave.maxRadius);
      if (this.phaseWave.radius >= this.phaseWave.maxRadius) {
        this.phaseWave.active = false;
      }
    }
  }

  render(mainCtx, biome, realm, lights, camX, camY, time) {
    this.lastLightCount = lights.length;

    if (this.enabled) {
      const ctx = this.ctx;
      // Ambient darkness/tint per biome & realm
      const ambientMap = {
        meadow: {
          sun: 'rgb(245, 238, 224)',
          moon: 'rgb(112, 132, 198)',
        },
        cavern: {
          sun: 'rgb(78, 66, 118)',
          moon: 'rgb(52, 76, 138)',
        },
        skyforge: {
          sun: 'rgb(238, 222, 200)',
          moon: 'rgb(102, 128, 192)',
        },
        eclipse: {
          sun: 'rgb(168, 108, 124)',
          moon: 'rgb(84, 96, 166)',
        },
      };

      const amb = (ambientMap[biome] || ambientMap.meadow)[realm];
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = amb;
      ctx.fillRect(0, 0, this.w, this.h);

      // Additive dynamic point lights
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < lights.length; i++) {
        const l = lights[i];
        const sx = (l.x - camX) / this.scale;
        const sy = (l.y - camY) / this.scale;
        const flicker = l.flicker ? 1 + Math.sin(time * 11 + i * 3.1) * 0.07 : 1;
        const r = (l.r * flicker) / this.scale;
        if (sx + r < 0 || sx - r > this.w || sy + r < 0 || sy - r > this.h) continue;

        const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
        grad.addColorStop(0, l.color);
        grad.addColorStop(0.55, l.midColor || l.color.replace(/[\d.]+\)$/, '0.32)'));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Multiply lightmap over scene
      mainCtx.save();
      mainCtx.globalCompositeOperation = 'multiply';
      mainCtx.imageSmoothingEnabled = true;
      mainCtx.drawImage(this.canvas, 0, 0, VIRTUAL_W, VIRTUAL_H);
      mainCtx.restore();

      // Subtle additive bloom for intense light cores
      mainCtx.save();
      mainCtx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < lights.length; i++) {
        const l = lights[i];
        if (!l.bloom) continue;
        const sx = l.x - camX;
        const sy = l.y - camY;
        const r = l.r * 0.52;
        if (sx + r < 0 || sx - r > VIRTUAL_W || sy + r < 0 || sy - r > VIRTUAL_H) continue;
        const grad = mainCtx.createRadialGradient(sx, sy, 0, sx, sy, r);
        grad.addColorStop(0, l.bloom);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        mainCtx.fillStyle = grad;
        mainCtx.beginPath();
        mainCtx.arc(sx, sy, r, 0, Math.PI * 2);
        mainCtx.fill();
      }
      mainCtx.restore();
    }

    // Phase-Shift radial shockwave ring overlay
    if (this.phaseWave.active) {
      const pw = this.phaseWave;
      mainCtx.save();
      const ringCol = pw.toRealm === 'moon' ? '#66f0ff' : '#ffcf56';
      mainCtx.strokeStyle = ringCol;
      mainCtx.globalAlpha = pw.alpha * 0.85;
      mainCtx.lineWidth = 4;
      mainCtx.beginPath();
      mainCtx.arc(pw.x, pw.y, pw.radius, 0, Math.PI * 2);
      mainCtx.stroke();

      mainCtx.strokeStyle = '#ffffff';
      mainCtx.globalAlpha = pw.alpha * 0.65;
      mainCtx.lineWidth = 1.5;
      mainCtx.beginPath();
      mainCtx.arc(pw.x, pw.y, Math.max(1, pw.radius - 5), 0, Math.PI * 2);
      mainCtx.stroke();
      mainCtx.restore();
    }
  }
}
