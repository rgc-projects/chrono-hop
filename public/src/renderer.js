import { VIRTUAL_W, VIRTUAL_H, TILE_SIZE, REALM } from './config.js';

export class GameRenderer {
  constructor(canvas, sprites, lighting) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.sprites = sprites;
    this.lighting = lighting;
  }

  render(game) {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    const camX = Math.round(game.camX + game.shakeX);
    const camY = Math.round(game.camY + game.shakeY);
    const { level, realm, time, player } = game;

    // 1. Multi-layer Parallax Sky & Mountains
    game.env.renderBackground(ctx, level.biome, realm, camX, camY, time);

    // 2. Wind Updraft Ribbons
    for (const w of level.winds) {
      if (w.realm && w.realm !== realm) continue;
      const sx = Math.round(w.x - camX);
      const sy = Math.round(w.y - camY);
      if (sx + w.w < 0 || sx > VIRTUAL_W) continue;
      ctx.save();
      ctx.fillStyle = w.realm === REALM.MOON ? 'rgba(92, 232, 255, 0.14)' : 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(sx, sy, w.w, w.h);
      ctx.fillStyle = w.realm === REALM.MOON ? 'rgba(150, 245, 255, 0.65)' : 'rgba(255, 252, 220, 0.6)';
      for (let i = 0; i < 6; i++) {
        const rx = sx + ((i * 11 + 4) % Math.max(8, w.w - 4));
        const ry = sy + w.h - (((time * 95 + i * 37) % w.h));
        ctx.fillRect(rx, Math.round(ry), 2, 10);
      }
      ctx.restore();
    }

    // 3. Tilemap Layer (Only visible columns/rows)
    const cStart = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
    const cEnd = Math.min(level.cols - 1, Math.ceil((camX + VIRTUAL_W) / TILE_SIZE) + 1);
    const rStart = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
    const rEnd = Math.min(level.rows - 1, Math.ceil((camY + VIRTUAL_H) / TILE_SIZE) + 1);

    const biomeTiles = this.sprites.tiles.biomes[level.biome] || this.sprites.tiles.biomes.meadow;
    const qFrame = Math.floor(time * 4) % 2;

    for (let r = rStart; r <= rEnd; r++) {
      for (let c = cStart; c <= cEnd; c++) {
        const ch = level.grid[r][c];
        if (ch === '.' || ch === '~' || ch === 'L') continue;
        const bump = level.bumpOffsets.get(`${c},${r}`) || 0;
        const tx = c * TILE_SIZE - camX;
        const ty = Math.round(r * TILE_SIZE - camY - bump);

        if (ch === '#') {
          const exposedTop = r === 0 || level.grid[r - 1][c] !== '#';
          ctx.drawImage(exposedTop ? biomeTiles.groundTop : biomeTiles.groundDeep, tx, ty);
        } else if (ch === 'B') {
          ctx.drawImage(this.sprites.tiles.brick, tx, ty);
        } else if (ch === 'C') {
          ctx.drawImage(this.sprites.tiles.cracked, tx, ty);
        } else if (ch === '?' || ch === 'F' || ch === 'V' || ch === 'T') {
          ctx.drawImage(this.sprites.tiles.qBlock[qFrame], tx, ty);
        } else if (ch === 'U') {
          ctx.drawImage(this.sprites.tiles.usedBlock, tx, ty);
        } else if (ch === 'S') {
          const ghosted = player.ghostedTiles.has(`${c},${r}`);
          const solid = realm === REALM.SUN && !ghosted;
          ctx.drawImage(solid ? this.sprites.tiles.sunSolid : this.sprites.tiles.sunGhost, tx, ty);
        } else if (ch === 'M') {
          const ghosted = player.ghostedTiles.has(`${c},${r}`);
          const solid = realm === REALM.MOON && !ghosted;
          ctx.drawImage(solid ? this.sprites.tiles.moonSolid : this.sprites.tiles.moonGhost, tx, ty);
        } else if (ch === '=') {
          ctx.drawImage(this.sprites.tiles.bridge, tx, ty);
        } else if (ch === 'X') {
          ctx.drawImage(this.sprites.tiles.metal, tx, ty);
        } else if (ch === '^') {
          ctx.drawImage(this.sprites.tiles.spikes, tx, ty);
        }
      }
    }

    // 4. Moving Clockwork Gear Platforms
    for (const plat of level.platforms) {
      const px = Math.round(plat.x - camX);
      const py = Math.round(plat.y - camY);
      if (px + plat.w < -16 || px > VIRTUAL_W + 16) continue;
      ctx.fillStyle = '#18142c';
      ctx.fillRect(px - 1, py - 1, plat.w + 2, plat.h + 2);
      ctx.fillStyle = '#6f7ca6';
      ctx.fillRect(px, py, plat.w, plat.h);
      ctx.fillStyle = '#ffcf56';
      ctx.fillRect(px, py, plat.w, 2);
      // Spinning gear cogs at ends
      const cog = Math.floor(time * 8) % 2;
      ctx.fillStyle = '#2c324f';
      ctx.fillRect(px + 3 + cog, py + 3, 4, 3);
      ctx.fillRect(px + plat.w - 7 - cog, py + 3, 4, 3);
    }

    // 5. Interactive Swaying Grass
    game.env.renderGrass(ctx, camX, camY, level.biome, realm);

    // 6. Torches, Signposts, Checkpoints, Springs, Goal Star-Gate
    this._renderProps(ctx, game, camX, camY, time);

    // 7. Coins, Star-Relics & Power-Ups
    const coinFrame = Math.floor(time * 7) % this.sprites.coin.length;
    for (const c of level.coins) {
      if (c.collected) continue;
      const sx = Math.round(c.x - camX);
      const sy = Math.round(c.y - camY + Math.sin(time * 4 + c.phase) * 1.5);
      if (sx < -12 || sx > VIRTUAL_W + 12) continue;
      ctx.drawImage(this.sprites.coin[coinFrame], sx, sy);
    }

    for (const rel of level.relics) {
      if (rel.collected) continue;
      const sx = Math.round(rel.x - camX);
      const sy = Math.round(rel.y - camY + Math.sin(time * 3.5 + rel.phase) * 2.5);
      if (sx < -16 || sx > VIRTUAL_W + 16) continue;
      ctx.drawImage(this.sprites.relic, sx, sy);
    }

    for (const pu of level.powerups) {
      if (pu.collected) continue;
      const sx = Math.round(pu.x - camX);
      const sy = Math.round(pu.y - camY + Math.sin(time * 5) * 1.5);
      const spr =
        pu.kind === 'flame'
          ? this.sprites.powerFlame
          : pu.kind === 'volt'
          ? this.sprites.powerVolt
          : pu.kind === 'titan'
          ? this.sprites.powerTitan
          : this.sprites.heartFull;
      ctx.drawImage(spr, sx, sy);
    }

    // 8. Bomb Crates, Enemies & Boss
    for (const b of level.bombs) b.render(ctx, this.sprites, camX, camY, time);
    for (const e of game.enemies) e.render(ctx, this.sprites, camX, camY, realm);
    if (game.boss) game.boss.render(ctx, camX, camY, realm, time);

    // 9. Dash Afterimages & Player
    game.particles.renderAfterimages(ctx, camX, camY);
    player.render(ctx, this.sprites, camX, camY, time);

    // 10. Projectiles
    for (const pr of game.projectiles) pr.render(ctx, camX, camY, time);

    // 11. Interactive Water / Frozen Moon Ice / Lava Overlay
    game.env.renderWater(ctx, camX, camY, realm, time);

    // 12. Particles, Shockwave Rings & Floating Score Popups
    game.particles.render(ctx, camX, camY, realm);

    // 13. Real-Time 2D Dynamic Lighting & Bloom + Phase Ripple!
    const lights = this._collectLights(game);
    this.lighting.render(ctx, level.biome, realm, lights, camX, camY, time);

    // 14. Optional Engine Lab Hitbox & Velocity Vector Inspector
    if (game.showHitboxes) {
      this._renderDebug(ctx, game, camX, camY);
    }
  }

  _renderProps(ctx, game, camX, camY, time) {
    const { level, realm } = game;

    // Torches
    for (const t of level.torches) {
      const sx = Math.round(t.x - camX);
      const sy = Math.round(t.y - camY);
      if (sx < -16 || sx > VIRTUAL_W + 16) continue;
      ctx.fillStyle = '#3b2419';
      ctx.fillRect(sx - 2, sy, 4, 10);
      ctx.fillStyle = '#7a4d32';
      ctx.fillRect(sx - 1, sy, 2, 9);
      const flick = Math.floor(time * 12 + t.x) % 2;
      ctx.fillStyle = realm === REALM.MOON ? '#48c8ff' : '#ff6a2b';
      ctx.fillRect(sx - 3, sy - 5 - flick, 6, 5 + flick);
      ctx.fillStyle = realm === REALM.MOON ? '#dffaff' : '#fff394';
      ctx.fillRect(sx - 1, sy - 4, 2, 3);
    }

    // Wooden Signposts
    for (const s of level.signs) {
      const sx = Math.round(s.x - camX);
      const sy = Math.round(s.y - camY);
      if (sx < -24 || sx > VIRTUAL_W + 24) continue;
      ctx.fillStyle = '#29170f';
      ctx.fillRect(sx + 5, sy + 4, 4, 12);
      ctx.fillRect(sx, sy + 2, 14, 9);
      ctx.fillStyle = '#b57845';
      ctx.fillRect(sx + 1, sy + 3, 12, 7);
      ctx.fillStyle = '#fff1c9';
      ctx.fillRect(sx + 3, sy + 5, 8, 1);
      ctx.fillRect(sx + 3, sy + 7, 6, 1);
    }

    // Checkpoint Lanterns
    for (const cp of level.checkpoints) {
      const sx = Math.round(cp.x - camX);
      const sy = Math.round(cp.y - camY);
      if (sx < -20 || sx > VIRTUAL_W + 20) continue;
      ctx.fillStyle = '#26213d';
      ctx.fillRect(sx + 4, sy + 4, 4, 20);
      ctx.fillStyle = '#6c6894';
      ctx.fillRect(sx + 5, sy + 4, 2, 20);
      ctx.fillStyle = '#18142b';
      ctx.fillRect(sx + 1, sy, 10, 10);
      ctx.fillStyle = cp.active ? '#67ffd2' : '#4a466b';
      ctx.fillRect(sx + 3, sy + 2, 6, 6);
      if (cp.active) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + 5, sy + 3, 2, 3);
      }
    }

    // Trampoline Springs
    for (const sp of level.springs) {
      const sx = Math.round(sp.x - camX);
      const sy = Math.round(sp.y - camY);
      if (sx < -20 || sx > VIRTUAL_W + 20) continue;
      const spr = sp.animTimer > 0 ? this.sprites.springExt : this.sprites.springIdle;
      ctx.drawImage(spr, sx, sy - (sp.animTimer > 0 ? 1 : 0));
    }

    // Goal Star-Gate Portal
    if (level.goal && level.goal.active) {
      const g = level.goal;
      const sx = Math.round(g.x - camX);
      const sy = Math.round(g.y - camY);
      ctx.save();
      // Stone archway
      ctx.fillStyle = '#1a152e';
      ctx.fillRect(sx - 3, sy - 3, g.w + 6, g.h + 3);
      ctx.fillStyle = '#5c548a';
      ctx.fillRect(sx - 1, sy - 1, g.w + 2, g.h + 1);
      // Swirling starlight vortex
      const grad = ctx.createRadialGradient(sx + g.w / 2, sy + g.h / 2, 2, sx + g.w / 2, sy + g.h / 2, 18);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, '#ffcf56');
      grad.addColorStop(0.8, '#5ce8ff');
      grad.addColorStop(1, '#261a52');
      ctx.fillStyle = grad;
      ctx.fillRect(sx + 2, sy + 2, g.w - 4, g.h - 2);
      // Orbiting star motes
      for (let i = 0; i < 4; i++) {
        const a = time * 4 + (i * Math.PI) / 2;
        const ox = sx + g.w / 2 + Math.cos(a) * 6;
        const oy = sy + g.h / 2 + Math.sin(a) * 11;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(ox), Math.round(oy), 2, 2);
      }
      ctx.restore();
    }
  }

  _collectLights(game) {
    const lights = [];
    const { player, level, realm } = game;

    // Player's Chrono Lantern / Form Aura
    const pColor =
      player.power === 'flame'
        ? 'rgba(255, 165, 85, 0.95)'
        : player.power === 'volt'
        ? 'rgba(110, 235, 255, 0.95)'
        : player.power === 'titan'
        ? 'rgba(185, 145, 255, 0.92)'
        : realm === REALM.MOON
        ? 'rgba(130, 235, 255, 0.85)'
        : 'rgba(255, 232, 168, 0.85)';
    lights.push({
      x: player.cx,
      y: player.cy,
      r: level.biome === 'cavern' ? 88 : 62,
      color: pColor,
      bloom: player.power === 'base' ? null : pColor.replace(/[\d.]+\)$/, '0.22)'),
      flicker: false,
    });

    // Torches
    for (const t of level.torches) {
      lights.push({
        x: t.x,
        y: t.y - 3,
        r: 72,
        color: realm === REALM.MOON ? 'rgba(95, 225, 255, 0.92)' : 'rgba(255, 168, 78, 0.95)',
        bloom: realm === REALM.MOON ? 'rgba(95, 225, 255, 0.25)' : 'rgba(255, 140, 50, 0.28)',
        flicker: true,
      });
    }

    // Active Checkpoints
    for (const cp of level.checkpoints) {
      if (cp.active) {
        lights.push({
          x: cp.x + 6,
          y: cp.y + 5,
          r: 68,
          color: 'rgba(110, 255, 215, 0.95)',
          bloom: 'rgba(103, 255, 210, 0.26)',
        });
      }
    }

    // Star Relics
    for (const rel of level.relics) {
      if (!rel.collected) {
        lights.push({
          x: rel.x + 7,
          y: rel.y + 7,
          r: 44,
          color: 'rgba(255, 226, 118, 0.9)',
          bloom: 'rgba(255, 215, 90, 0.25)',
        });
      }
    }

    // Projectiles (Fireballs illuminate dark caverns as they bounce!)
    for (const pr of game.projectiles) {
      lights.push({
        x: pr.cx,
        y: pr.cy,
        r: pr.type === 'fireball' ? 60 : 42,
        color:
          pr.type === 'fireball'
            ? 'rgba(255, 145, 60, 0.95)'
            : pr.type === 'parried'
            ? 'rgba(255, 232, 110, 0.95)'
            : 'rgba(255, 72, 120, 0.9)',
        bloom: pr.type === 'fireball' ? 'rgba(255, 110, 40, 0.3)' : 'rgba(255, 90, 140, 0.25)',
      });
    }

    // Goal Portal
    if (level.goal && level.goal.active) {
      lights.push({
        x: level.goal.x + 10,
        y: level.goal.y + 18,
        r: 86,
        color: 'rgba(140, 240, 255, 0.95)',
        bloom: 'rgba(255, 220, 110, 0.3)',
      });
    }

    // Boss Core Glow
    if (game.boss && game.boss.alive && game.boss.active) {
      lights.push({
        x: game.boss.cx,
        y: game.boss.cy,
        r: 92,
        color: game.boss.phase === 3 ? 'rgba(255, 80, 130, 0.95)' : 'rgba(255, 180, 80, 0.9)',
        bloom: 'rgba(255, 80, 130, 0.25)',
      });
    }

    return lights;
  }

  _renderDebug(ctx, game, camX, camY) {
    const p = game.player;
    ctx.save();
    ctx.strokeStyle = '#4ef09c';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(p.x - camX) + 0.5, Math.round(p.y - camY) + 0.5, p.w, p.h);
    // Velocity vector
    ctx.strokeStyle = '#ffcf56';
    ctx.beginPath();
    ctx.moveTo(p.cx - camX, p.cy - camY);
    ctx.lineTo(p.cx - camX + p.vx * 0.14, p.cy - camY + p.vy * 0.14);
    ctx.stroke();

    ctx.strokeStyle = '#ff5e7e';
    for (const e of game.enemies) {
      if (!e.alive) continue;
      ctx.strokeRect(Math.round(e.x - camX) + 0.5, Math.round(e.y - camY) + 0.5, e.w, e.h);
    }
    if (game.boss && game.boss.alive) {
      ctx.strokeStyle = '#ff477e';
      ctx.strokeRect(Math.round(game.boss.x - camX) + 0.5, Math.round(game.boss.y - camY) + 0.5, game.boss.w, game.boss.h);
    }
    ctx.restore();
  }
}
