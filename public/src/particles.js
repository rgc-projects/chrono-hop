// High-impact pixel particle system, debris physics, shockwaves, afterimages, floating score popups

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.texts = [];
    this.afterimages = [];
    this.ambient = [];
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.texts.length = 0;
    this.afterimages.length = 0;
    this.ambient.length = 0;
  }

  seedAmbient(biome, width, height) {
    this.ambient.length = 0;
    const count = biome === 'cavern' ? 42 : 34;
    for (let i = 0; i < count; i++) {
      this.ambient.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 14,
        vy: biome === 'eclipse' ? -12 - Math.random() * 18 : -4 + Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
        size: Math.random() < 0.35 ? 2 : 1,
        biome,
      });
    }
  }

  spawn(opts) {
    if (this.particles.length > 480) this.particles.shift();
    this.particles.push({
      x: opts.x,
      y: opts.y,
      vx: opts.vx || 0,
      vy: opts.vy || 0,
      gravity: opts.gravity ?? 280,
      drag: opts.drag ?? 0.98,
      size: opts.size ?? 2,
      color: opts.color || '#ffffff',
      life: opts.life ?? 0.4,
      maxLife: opts.life ?? 0.4,
      glow: !!opts.glow,
      rot: opts.rot || 0,
      vrot: opts.vrot || 0,
      square: opts.square !== false,
    });
  }

  burst(x, y, count, colors, speedMin = 35, speedMax = 135, opts = {}) {
    for (let i = 0; i < count; i++) {
      const a = opts.angle !== undefined
        ? opts.angle + (Math.random() - 0.5) * (opts.spread ?? 1.2)
        : Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      this.spawn({
        x: x + (Math.random() - 0.5) * (opts.jitter || 4),
        y: y + (Math.random() - 0.5) * (opts.jitter || 4),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd + (opts.vyBias || 0),
        gravity: opts.gravity ?? 300,
        size: opts.size ?? (Math.random() < 0.45 ? 3 : 2),
        color: colors[Math.floor(Math.random() * colors.length)],
        life: (opts.life || 0.42) * (0.75 + Math.random() * 0.5),
        glow: opts.glow ?? false,
      });
    }
  }

  brickShatter(x, y, colorA = '#bd5b3c', colorB = '#e08558') {
    const dirs = [
      [-85, -180],
      [85, -180],
      [-55, -110],
      [55, -110],
    ];
    for (let i = 0; i < dirs.length; i++) {
      this.spawn({
        x: x + (i % 2 ? 4 : -4),
        y: y + (i < 2 ? -4 : 4),
        vx: dirs[i][0] + (Math.random() - 0.5) * 30,
        vy: dirs[i][1] + (Math.random() - 0.5) * 30,
        gravity: 680,
        drag: 0.99,
        size: 5,
        color: i % 2 === 0 ? colorA : colorB,
        life: 0.72,
      });
    }
    this.burst(x, y, 8, [colorA, colorB, '#fff2c2'], 30, 90, { gravity: 420, size: 2, life: 0.35 });
  }

  ring(x, y, maxRadius, color, duration = 0.28, lineWidth = 2) {
    this.rings.push({ x, y, r: 4, maxR: maxRadius, color, life: duration, maxLife: duration, lineWidth });
  }

  text(x, y, str, color = '#ffcf56', scale = 1) {
    this.texts.push({ x, y, vy: -34, str, color, scale, life: 0.85, maxLife: 0.85 });
  }

  afterimage(sprite, x, y, tint = '#5ce8ff', alpha = 0.65) {
    this.afterimages.push({ sprite, x, y, tint, alpha, life: 0.18, maxLife: 0.18 });
  }

  firework(x, y) {
    const palettes = [
      ['#ffcf56', '#fff8c2', '#ff7b47'],
      ['#5ce8ff', '#aefaff', '#4888ff'],
      ['#ff5e9c', '#ffb8d6', '#ffd966'],
      ['#62ff9e', '#d6ffe6', '#5ce8ff'],
    ];
    const pal = palettes[Math.floor(Math.random() * palettes.length)];
    this.burst(x, y, 22, pal, 45, 135, { gravity: 130, life: 0.75, glow: true, size: 2 });
    this.ring(x, y, 36, pal[0], 0.35, 2);
  }

  update(dt, camX, camY, viewW, viewH) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      r.r = 4 + (r.maxR - 4) * (1 - Math.pow(1 - t, 3));
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const tx = this.texts[i];
      tx.life -= dt;
      if (tx.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      tx.y += tx.vy * dt;
      tx.vy *= 0.94;
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const a = this.afterimages[i];
      a.life -= dt;
      if (a.life <= 0) this.afterimages.splice(i, 1);
    }

    for (const m of this.ambient) {
      m.phase += dt * 2.2;
      m.x += (m.vx + Math.sin(m.phase) * 7) * dt;
      m.y += m.vy * dt;
      if (m.x < camX - 24) m.x += viewW + 48;
      if (m.x > camX + viewW + 24) m.x -= viewW + 48;
      if (m.y < camY - 24) m.y += viewH + 48;
      if (m.y > camY + viewH + 24) m.y -= viewH + 48;
    }
  }

  renderAfterimages(ctx, camX, camY) {
    for (const a of this.afterimages) {
      const ratio = a.life / a.maxLife;
      ctx.save();
      ctx.globalAlpha = ratio * a.alpha;
      ctx.drawImage(a.sprite, Math.round(a.x - camX), Math.round(a.y - camY));
      ctx.globalCompositeOperation = 'source-atop';
      ctx.restore();
    }
  }

  render(ctx, camX, camY, realm) {
    // Ambient weather / fireflies / embers
    for (const m of this.ambient) {
      const sx = Math.round(m.x - camX);
      const sy = Math.round(m.y - camY);
      const pulse = 0.45 + 0.55 * Math.sin(m.phase * 1.8);
      ctx.globalAlpha = pulse * 0.78;
      if (m.biome === 'meadow') {
        ctx.fillStyle = realm === 'moon' ? '#9cf5ff' : '#fff5a8';
      } else if (m.biome === 'cavern') {
        ctx.fillStyle = realm === 'moon' ? '#6be8ff' : '#d58cff';
      } else if (m.biome === 'skyforge') {
        ctx.fillStyle = realm === 'moon' ? '#92f0ff' : '#ffe29c';
      } else {
        ctx.fillStyle = realm === 'moon' ? '#82d8ff' : '#ff6c4d';
      }
      ctx.fillRect(sx, sy, m.size, m.size);
    }
    ctx.globalAlpha = 1;

    // Rings
    for (const r of this.rings) {
      const ratio = r.life / r.maxLife;
      ctx.save();
      ctx.globalAlpha = ratio * 0.9;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(1, r.lineWidth * ratio);
      ctx.beginPath();
      ctx.arc(Math.round(r.x - camX), Math.round(r.y - camY), r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      const ratio = p.life / p.maxLife;
      const sz = Math.max(1, Math.round(p.size * (0.4 + 0.6 * ratio)));
      ctx.globalAlpha = Math.min(1, ratio * 1.35);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - camX - sz / 2), Math.round(p.y - camY - sz / 2), sz, sz);
    }
    ctx.globalAlpha = 1;

    // Floating score / combo text
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    for (const tx of this.texts) {
      const ratio = tx.life / tx.maxLife;
      ctx.globalAlpha = Math.min(1, ratio * 1.5);
      const sx = Math.round(tx.x - camX);
      const sy = Math.round(tx.y - camY);
      ctx.fillStyle = '#120d21';
      ctx.fillText(tx.str, sx + 1, sy + 1);
      ctx.fillStyle = tx.color;
      ctx.fillText(tx.str, sx, sy);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }
}
