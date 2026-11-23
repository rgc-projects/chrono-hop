import { VIRTUAL_W, VIRTUAL_H, TILE_SIZE } from './config.js';

// Interactive Environmental Physics:
// 1. Multi-layer Biome Parallax (transforms dynamically between Sun & Moon Realms!)
// 2. Damped-Spring Swaying Grass Blades (react to player/enemies/shockwaves!)
// 3. 1D Spring-Wave Water & Lava Simulation (freezes into walkable Starlight Ice in Moon-Realm!)

export class EnvironmentSystem {
  constructor() {
    this.grass = [];
    this.waterPools = [];
    this.stars = [];
    this.clouds = [];
    for (let i = 0; i < 65; i++) {
      this.stars.push({
        x: Math.random() * VIRTUAL_W,
        y: Math.random() * (VIRTUAL_H * 0.72),
        size: Math.random() < 0.25 ? 2 : 1,
        phase: Math.random() * Math.PI * 2,
      });
    }
    for (let i = 0; i < 10; i++) {
      this.clouds.push({
        x: Math.random() * (VIRTUAL_W + 120),
        y: 18 + Math.random() * 68,
        w: 28 + Math.random() * 34,
        speed: 4 + Math.random() * 7,
      });
    }
  }

  buildFromLevel(level) {
    this.grass = [];
    this.waterPools = [];

    const { grid, cols, rows, biome } = level;

    // Seed interactive grass tufts on top of exposed ground tiles in meadow/skyforge/eclipse
    if (biome === 'meadow' || biome === 'cavern' || biome === 'eclipse') {
      for (let r = 1; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (grid[r][c] === '#' && grid[r - 1][c] === '.') {
            const count = biome === 'meadow' ? 4 : 2;
            for (let i = 0; i < count; i++) {
              this.grass.push({
                x: c * TILE_SIZE + 2 + i * (12 / count) + Math.random() * 2,
                y: r * TILE_SIZE,
                h: (biome === 'meadow' ? 5 : 4) + Math.floor(Math.random() * 4),
                angle: 0,
                angVel: 0,
                phase: Math.random() * Math.PI * 2,
                flower: biome === 'meadow' && Math.random() < 0.14 ? (Math.random() < 0.5 ? '#ffdf6b' : '#ff7aa2') : null,
              });
            }
          }
        }
      }
    }

    // Group contiguous water ('~') and lava ('L') tiles into wave-simulated pools
    const visited = new Set();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = grid[r][c];
        if ((ch !== '~' && ch !== 'L') || visited.has(`${c},${r}`)) continue;
        // Find top-most contiguous horizontal span
        if (r > 0 && grid[r - 1][c] === ch) continue;
        let cEnd = c;
        while (cEnd + 1 < cols && grid[r][cEnd + 1] === ch) cEnd++;
        // Measure depth
        let rEnd = r;
        while (rEnd + 1 < rows && grid[rEnd + 1][c] === ch) rEnd++;
        for (let rr = r; rr <= rEnd; rr++) {
          for (let cc = c; cc <= cEnd; cc++) visited.add(`${cc},${rr}`);
        }
        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE + 4;
        const w = (cEnd - c + 1) * TILE_SIZE;
        const h = (rEnd - r + 1) * TILE_SIZE - 4;
        const step = 4;
        const numCols = Math.max(4, Math.floor(w / step) + 1);
        const heights = new Float32Array(numCols);
        const vels = new Float32Array(numCols);
        this.waterPools.push({
          type: ch === 'L' ? 'lava' : 'water',
          x,
          y,
          w,
          h,
          step,
          numCols,
          heights,
          vels,
        });
      }
    }
  }

  disturbGrass(cx, cy, vx, radius = 14) {
    for (let i = 0; i < this.grass.length; i++) {
      const g = this.grass[i];
      const dx = g.x - cx;
      const dy = g.y - cy;
      if (Math.abs(dx) < radius && Math.abs(dy) < 16) {
        const push = Math.max(-1.1, Math.min(1.1, vx * 0.011 + (dx >= 0 ? 0.3 : -0.3)));
        g.angVel += push * 14;
      }
    }
  }

  shockwaveGrass(cx, cy, radius = 64) {
    for (let i = 0; i < this.grass.length; i++) {
      const g = this.grass[i];
      const dx = g.x - cx;
      const dy = g.y - cy;
      if (Math.abs(dx) < radius && Math.abs(dy) < 28) {
        const dir = dx >= 0 ? 1 : -1;
        const strength = (1 - Math.abs(dx) / radius) * 26;
        g.angVel += dir * strength;
      }
    }
  }

  splashWater(x, y, vy, realm) {
    if (realm === 'moon') return null; // Water is frozen solid in Moon-Realm!
    for (const pool of this.waterPools) {
      if (x >= pool.x - 4 && x <= pool.x + pool.w + 4 && Math.abs(y - pool.y) < 20) {
        const idx = Math.max(0, Math.min(pool.numCols - 1, Math.round((x - pool.x) / pool.step)));
        pool.vels[idx] += Math.min(130, Math.max(-130, vy * 0.35));
        if (idx > 0) pool.vels[idx - 1] += vy * 0.16;
        if (idx < pool.numCols - 1) pool.vels[idx + 1] += vy * 0.16;
        return pool.type;
      }
    }
    return null;
  }

  update(dt, time, realm) {
    // Clouds
    for (const cl of this.clouds) {
      cl.x -= cl.speed * dt;
      if (cl.x + cl.w < -20) cl.x = VIRTUAL_W + 30;
    }

    // Swaying grass damped spring
    const wind = Math.sin(time * 2.1) * 0.14;
    for (let i = 0; i < this.grass.length; i++) {
      const g = this.grass[i];
      const target = wind + Math.sin(time * 3.1 + g.phase) * 0.08;
      const force = (target - g.angle) * 58 - g.angVel * 6.5;
      g.angVel += force * dt;
      g.angle += g.angVel * dt;
      if (g.angle > 1.25) g.angle = 1.25;
      if (g.angle < -1.25) g.angle = -1.25;
    }

    // 1D wave physics for water/lava pools
    for (const pool of this.waterPools) {
      const frozen = pool.type === 'water' && realm === 'moon';
      const k = 150;
      const damp = frozen ? 16 : 3.2;
      const h = pool.heights;
      const v = pool.vels;
      for (let i = 0; i < pool.numCols; i++) {
        const ambientWave = frozen ? 0 : Math.sin(time * 3.4 + i * 0.45) * 0.7;
        const accel = -k * (h[i] - ambientWave) - damp * v[i];
        v[i] += accel * dt;
        h[i] += v[i] * dt;
      }
      if (!frozen) {
        // Wave neighbor propagation
        for (let pass = 0; pass < 2; pass++) {
          for (let i = 0; i < pool.numCols; i++) {
            if (i > 0) {
              const d = 0.18 * (h[i] - h[i - 1]);
              v[i - 1] += d * 18;
            }
            if (i < pool.numCols - 1) {
              const d = 0.18 * (h[i] - h[i + 1]);
              v[i + 1] += d * 18;
            }
          }
        }
      }
    }
  }

  renderBackground(ctx, biome, realm, camX, camY, time) {
    const isMoon = realm === 'moon';

    // 1. Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_H);
    if (biome === 'meadow') {
      if (!isMoon) {
        grad.addColorStop(0, '#3687e8');
        grad.addColorStop(0.55, '#72c9ff');
        grad.addColorStop(1, '#d9f5d8');
      } else {
        grad.addColorStop(0, '#0c1130');
        grad.addColorStop(0.55, '#1b2b63');
        grad.addColorStop(1, '#2b5485');
      }
    } else if (biome === 'cavern') {
      if (!isMoon) {
        grad.addColorStop(0, '#160d2b');
        grad.addColorStop(0.6, '#271747');
        grad.addColorStop(1, '#39215c');
      } else {
        grad.addColorStop(0, '#09112b');
        grad.addColorStop(0.6, '#132454');
        grad.addColorStop(1, '#1d3c73');
      }
    } else if (biome === 'skyforge') {
      if (!isMoon) {
        grad.addColorStop(0, '#4f3a85');
        grad.addColorStop(0.45, '#cc6852');
        grad.addColorStop(1, '#ffd580');
      } else {
        grad.addColorStop(0, '#0b0e29');
        grad.addColorStop(0.5, '#172e5c');
        grad.addColorStop(1, '#28688c');
      }
    } else {
      // Eclipse Sanctum
      if (!isMoon) {
        grad.addColorStop(0, '#1a0817');
        grad.addColorStop(0.5, '#591630');
        grad.addColorStop(1, '#a8343c');
      } else {
        grad.addColorStop(0, '#08081c');
        grad.addColorStop(0.5, '#1c184d');
        grad.addColorStop(1, '#392978');
      }
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    // 2. Twinkling stars in Moon-Realm / Cavern / Eclipse
    if (isMoon || biome === 'cavern' || biome === 'eclipse') {
      for (const s of this.stars) {
        const sx = ((s.x - camX * 0.04) % VIRTUAL_W + VIRTUAL_W) % VIRTUAL_W;
        const a = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.1 + s.phase));
        ctx.globalAlpha = a * (isMoon ? 0.95 : 0.6);
        ctx.fillStyle = isMoon ? '#c9f6ff' : '#ffe3b3';
        ctx.fillRect(Math.floor(sx), Math.floor(s.y), s.size, s.size);
      }
      ctx.globalAlpha = 1;
    }

    // 3. Celestial body (Sun / Crescent Moon / Dramatic Solar Eclipse!)
    if (biome !== 'cavern') {
      const cx = VIRTUAL_W * 0.78 - (camX * 0.02) % 80;
      const cy = 50;
      if (biome === 'eclipse') {
        // Dramatic glowing eclipse ring
        ctx.save();
        ctx.fillStyle = isMoon ? 'rgba(92, 232, 255, 0.2)' : 'rgba(255, 110, 64, 0.25)';
        ctx.beginPath();
        ctx.arc(cx, cy, 42 + Math.sin(time * 3) * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isMoon ? '#70f3ff' : '#ffcf56';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#0e0717';
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (!isMoon) {
        ctx.fillStyle = 'rgba(255, 242, 168, 0.25)';
        ctx.beginPath();
        ctx.arc(cx, cy, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff3a8';
        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Crescent Moon + Aurora ribbons
        ctx.fillStyle = 'rgba(110, 235, 255, 0.16)';
        ctx.beginPath();
        ctx.arc(cx, cy, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d9fcff';
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = biome === 'meadow' ? '#131d47' : '#0f183d';
        ctx.beginPath();
        ctx.arc(cx + 6, cy - 3, 14, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Clouds or Cavern Stalactites
    if (biome === 'meadow' || biome === 'skyforge') {
      ctx.fillStyle = isMoon ? 'rgba(130, 195, 255, 0.22)' : 'rgba(255, 252, 240, 0.72)';
      for (const cl of this.clouds) {
        const x = Math.round(((cl.x - camX * 0.08) % (VIRTUAL_W + 100) + (VIRTUAL_W + 100)) % (VIRTUAL_W + 100) - 50);
        const y = Math.round(cl.y);
        ctx.fillRect(x, y, Math.round(cl.w), 8);
        ctx.fillRect(x + 6, y - 5, Math.round(cl.w - 12), 6);
      }
    } else if (biome === 'cavern') {
      // Distant glowing crystal pillars & stalactites
      ctx.fillStyle = isMoon ? '#142954' : '#251745';
      for (let i = 0; i < 12; i++) {
        const px = Math.round(((i * 68 - camX * 0.14) % (VIRTUAL_W + 80) + (VIRTUAL_W + 80)) % (VIRTUAL_W + 80) - 40);
        const h = 36 + (i * 23) % 44;
        ctx.fillRect(px, 0, 14, h);
        ctx.fillRect(px + 3, h, 8, 12);
        ctx.fillStyle = isMoon ? '#46d1ff' : '#b76eff';
        ctx.fillRect(px + 5, h - 8, 4, 14);
        ctx.fillStyle = isMoon ? '#142954' : '#251745';
      }
    }

    // 5. Skyforge Giant Rotating Background Clockwork Gears!
    if (biome === 'skyforge') {
      this._drawBgGear(ctx, ((130 - camX * 0.16) % (VIRTUAL_W + 160) + (VIRTUAL_W + 160)) % (VIRTUAL_W + 160) - 80, 145, 48, time * 0.35, isMoon ? 'rgba(65,140,210,0.28)' : 'rgba(110,60,55,0.28)');
      this._drawBgGear(ctx, ((340 - camX * 0.22) % (VIRTUAL_W + 160) + (VIRTUAL_W + 160)) % (VIRTUAL_W + 160) - 80, 110, 34, -time * 0.55, isMoon ? 'rgba(92,220,255,0.22)' : 'rgba(170,95,55,0.25)');
    }

    // 6. Far & Near Parallax Mountain / Silhouette Ranges
    this._drawParallaxHills(
      ctx,
      camX * 0.18,
      195,
      44,
      biome === 'meadow'
        ? (isMoon ? '#1a3663' : '#53a88b')
        : biome === 'cavern'
        ? (isMoon ? '#162c59' : '#2f1c52')
        : biome === 'skyforge'
        ? (isMoon ? '#1d3b6b' : '#784661')
        : (isMoon ? '#201a52' : '#4a152e')
    );

    this._drawParallaxHills(
      ctx,
      camX * 0.36,
      224,
      28,
      biome === 'meadow'
        ? (isMoon ? '#17466e' : '#328c6c')
        : biome === 'cavern'
        ? (isMoon ? '#1c3b70' : '#3f246b')
        : biome === 'skyforge'
        ? (isMoon ? '#244d82' : '#593352')
        : (isMoon ? '#2a2266' : '#631b37')
    );
  }

  _drawBgGear(ctx, cx, cy, r, angle, color) {
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    ctx.rotate(angle);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(-5, -r, 10, 12);
      ctx.restore();
    }
    ctx.fillRect(-r * 0.7, -3, r * 1.4, 6);
    ctx.fillRect(-3, -r * 0.7, 6, r * 1.4);
    ctx.restore();
  }

  _drawParallaxHills(ctx, scrollX, baseY, amp, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, VIRTUAL_H);
    for (let x = 0; x <= VIRTUAL_W; x += 8) {
      const wx = x + scrollX;
      const y = baseY - Math.abs(Math.sin(wx * 0.0085)) * amp - Math.sin(wx * 0.021) * (amp * 0.32);
      ctx.lineTo(x, Math.round(y));
    }
    ctx.lineTo(VIRTUAL_W, VIRTUAL_H);
    ctx.closePath();
    ctx.fill();
  }

  renderGrass(ctx, camX, camY, biome, realm) {
    const isMoon = realm === 'moon';
    const bladeCol =
      biome === 'meadow'
        ? (isMoon ? '#3dc7b8' : '#5cf088')
        : biome === 'cavern'
        ? (isMoon ? '#69e4ff' : '#a985ff')
        : (isMoon ? '#75baff' : '#ff6b8b');

    for (let i = 0; i < this.grass.length; i++) {
      const g = this.grass[i];
      const sx = Math.round(g.x - camX);
      const sy = Math.round(g.y - camY);
      if (sx < -10 || sx > VIRTUAL_W + 10 || sy < -10 || sy > VIRTUAL_H + 10) continue;
      const tipX = sx + Math.round(Math.sin(g.angle) * g.h);
      const tipY = sy - Math.round(Math.cos(g.angle) * g.h);
      ctx.strokeStyle = bladeCol;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
      if (g.flower) {
        ctx.fillStyle = isMoon ? '#aef8ff' : g.flower;
        ctx.fillRect(tipX - 1, tipY - 1, 2, 2);
      }
    }
  }

  renderWater(ctx, camX, camY, realm, time) {
    for (const pool of this.waterPools) {
      if (pool.x + pool.w < camX - 16 || pool.x > camX + VIRTUAL_W + 16) continue;
      const isLava = pool.type === 'lava';
      const frozen = !isLava && realm === 'moon';

      ctx.save();
      ctx.beginPath();
      const startX = pool.x - camX;
      const baseY = pool.y - camY;
      ctx.moveTo(startX, baseY + pool.h);
      for (let i = 0; i < pool.numCols; i++) {
        const px = startX + i * pool.step;
        const py = baseY + pool.heights[i];
        ctx.lineTo(px, py);
      }
      ctx.lineTo(startX + pool.w, baseY + pool.h);
      ctx.closePath();

      if (isLava) {
        const g = ctx.createLinearGradient(0, baseY, 0, baseY + pool.h);
        g.addColorStop(0, 'rgba(255, 196, 61, 0.95)');
        g.addColorStop(0.28, 'rgba(255, 78, 42, 0.92)');
        g.addColorStop(1, 'rgba(138, 18, 28, 0.96)');
        ctx.fillStyle = g;
        ctx.fill();
      } else if (frozen) {
        // Walkable Starlight Ice Mirror in Moon-Realm!
        const g = ctx.createLinearGradient(0, baseY, 0, baseY + pool.h);
        g.addColorStop(0, 'rgba(195, 250, 255, 0.92)');
        g.addColorStop(0.22, 'rgba(84, 212, 255, 0.78)');
        g.addColorStop(1, 'rgba(32, 92, 178, 0.85)');
        ctx.fillStyle = g;
        ctx.fill();
      } else {
        const g = ctx.createLinearGradient(0, baseY, 0, baseY + pool.h);
        g.addColorStop(0, 'rgba(72, 218, 255, 0.72)');
        g.addColorStop(0.45, 'rgba(36, 134, 224, 0.75)');
        g.addColorStop(1, 'rgba(18, 60, 140, 0.86)');
        ctx.fillStyle = g;
        ctx.fill();
      }

      // Surface foam / shimmer crest
      ctx.strokeStyle = isLava ? '#fff08a' : frozen ? '#ffffff' : '#c7f8ff';
      ctx.lineWidth = frozen ? 2 : 1.5;
      ctx.beginPath();
      for (let i = 0; i < pool.numCols; i++) {
        const px = startX + i * pool.step;
        const py = baseY + pool.heights[i];
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Ice sparkle streaks in Moon-Realm
      if (frozen) {
        ctx.fillStyle = '#ffffff';
        for (let x = 6; x < pool.w - 6; x += 18) {
          const shimmer = Math.sin(time * 5 + x * 0.2) > 0.35;
          if (shimmer) ctx.fillRect(Math.round(startX + x), Math.round(baseY + 2), 6, 1);
        }
      }
      ctx.restore();
    }
  }
}
