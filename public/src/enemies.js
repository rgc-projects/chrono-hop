import { TILE_SIZE, REALM } from './config.js';
import { aabb, Projectile } from './entities.js';

export class Enemy {
  constructor(type, x, y, opts = {}) {
    this.type = type;
    this.x = x;
    this.y = y;
    this.spawnX = x;
    this.spawnY = y;
    this.w = 14;
    this.h = 14;
    this.vx = opts.vx ?? -42;
    this.vy = 0;
    this.facing = -1;
    this.alive = true;
    this.squishTimer = 0;
    this.animTimer = Math.random() * 5;
    this.realm = opts.realm || null; // For Phase Wisp ('sun' or 'moon')

    // Shellback state: 'walk' | 'shell_idle' | 'shell_slide'
    this.state = 'walk';
    this.shellCombo = 0;
    this.kickGrace = 0;

    // Hopper / Turret timers
    this.actionTimer = 1.0 + Math.random() * 0.8;
    this.onGround = false;

    if (type === 'swoop') {
      this.w = 14;
      this.h = 10;
      this.vx = 0;
      this.baseY = y;
    } else if (type === 'turret') {
      this.w = 14;
      this.h = 14;
      this.vx = 0;
    } else if (type === 'wisp') {
      this.w = 12;
      this.h = 12;
      this.baseY = y;
      this.vx = 36;
    }
  }

  get cx() {
    return this.x + this.w * 0.5;
  }
  get cy() {
    return this.y + this.h * 0.5;
  }

  isSolidInRealm(realm) {
    if (this.type !== 'wisp') return true;
    return this.realm === realm;
  }

  takeHit(game, source, dir = 1) {
    if (!this.alive) return;
    if (this.type === 'wisp' && !this.isSolidInRealm(game.realm) && source !== 'volt' && source !== 'bomb') {
      return;
    }
    this.alive = false;
    game.addScore(source === 'shell' ? 400 : 200, this.cx, this.y, source === 'shell' ? '#5ce8ff' : '#ffcf56');
    game.audio.playStomp(2);
    game.particles.burst(this.cx, this.cy, 12, ['#ffcf56', '#ff6e7e', '#ffffff'], 40, 130, {
      gravity: 240,
      life: 0.4,
    });
  }

  onStomped(game, player) {
    if (this.type === 'wisp' && !this.isSolidInRealm(game.realm)) return false;

    if (this.type === 'beetle') {
      if (this.state === 'walk') {
        this.state = 'shell_idle';
        this.vx = 0;
        this.h = 9;
        this.y += 5;
        this.kickGrace = 0.16;
        game.audio.playStomp(1);
        game.particles.burst(this.cx, this.cy, 8, ['#7bf29d', '#ffcf56'], 30, 90, { gravity: 200, life: 0.3 });
        game.addScore(150, this.cx, this.y);
        return true;
      } else if (this.state === 'shell_slide') {
        this.state = 'shell_idle';
        this.vx = 0;
        this.kickGrace = 0.16;
        game.audio.playStomp(1);
        return true;
      } else {
        this.kickShell(player.cx < this.cx ? 1 : -1, game);
        return true;
      }
    }

    if (this.type === 'shroom') {
      this.alive = false;
      this.squishTimer = 0.45;
    } else {
      this.alive = false;
    }

    player.stompCombo = Math.min(8, player.stompCombo + 1);
    const pts = 100 * Math.pow(2, Math.min(4, player.stompCombo - 1));
    game.addScore(pts, this.cx, this.y - 4, player.stompCombo >= 3 ? '#5ce8ff' : '#ffcf56');
    if (player.stompCombo >= 3) {
      game.particles.text(this.cx, this.y - 14, `${player.stompCombo}x COMBO!`, '#67ffd2');
    }
    game.hitstop = 0.04;
    game.shake(2.5, 0.1);
    game.audio.playStomp(player.stompCombo);
    game.particles.burst(this.cx, this.cy, 10, ['#ffcf56', '#ffffff', '#ff708c'], 35, 110, {
      gravity: 220,
      life: 0.36,
    });
    return true;
  }

  kickShell(dir, game) {
    this.state = 'shell_slide';
    this.vx = dir * 245;
    this.shellCombo = 0;
    this.kickGrace = 0.18;
    game.audio.playKick();
    game.shake(2.2, 0.08);
    game.particles.burst(this.cx, this.cy, 8, ['#7bf29d', '#ffffff'], 35, 100, { gravity: 180, life: 0.25 });
  }

  update(dt, game) {
    if (!this.alive) {
      if (this.squishTimer > 0) this.squishTimer -= dt;
      return;
    }
    this.animTimer += dt * 7;
    if (this.kickGrace > 0) this.kickGrace -= dt;

    // Only simulate enemies near camera for steady 60fps & fair spawns
    if (Math.abs(this.x - game.player.x) > 360) return;

    if (this.type === 'shroom' || this.type === 'beetle') {
      this.vy += 880 * dt;
      if (this.vy > 340) this.vy = 340;

      // Edge-turn for normal walkers so they patrol platforms smartly
      if (this.onGround && (this.type === 'shroom' || this.state === 'walk')) {
        const aheadX = this.vx > 0 ? this.x + this.w + 2 : this.x - 2;
        const footR = Math.floor((this.y + this.h + 3) / TILE_SIZE);
        const aheadC = Math.floor(aheadX / TILE_SIZE);
        if (!game.isTileSolid(aheadC, footR) && game.getTile(aheadC, footR) !== '=') {
          this.vx = -this.vx;
        }
      }

      this.x += this.vx * dt;
      if (game.isSolidRect(this.x, this.y, this.w, this.h)) {
        // Sliding shell smashes bricks on wall impact!
        if (this.state === 'shell_slide') {
          const hitC = Math.floor((this.vx > 0 ? this.x + this.w : this.x) / TILE_SIZE);
          const hitR = Math.floor(this.cy / TILE_SIZE);
          if (game.tryDashSmashTile(hitC, hitR)) {
            game.shake(2.4, 0.09);
          }
          game.audio.playBlockBump();
        }
        this.x -= this.vx * dt;
        this.vx = -this.vx;
      }
      if (this.vx !== 0) this.facing = Math.sign(this.vx);

      this.y += this.vy * dt;
      this.onGround = false;
      if (game.isSolidRect(this.x, this.y, this.w, this.h)) {
        if (this.vy > 0) {
          this.y = Math.floor((this.y + this.h) / TILE_SIZE) * TILE_SIZE - this.h;
          this.onGround = true;
        } else {
          this.y -= this.vy * dt;
        }
        this.vy = 0;
      }

      // Sliding shell bowls through other enemies!
      if (this.state === 'shell_slide') {
        if (Math.random() < 0.4) {
          game.particles.spawn({
            x: this.cx,
            y: this.y + this.h,
            vx: -this.vx * 0.12,
            vy: -20,
            gravity: 100,
            size: 2,
            color: '#fff2a6',
            life: 0.18,
          });
        }
        for (const other of game.enemies) {
          if (other === this || !other.alive) continue;
          if (aabb(this, other)) {
            this.shellCombo++;
            other.takeHit(game, 'shell', Math.sign(this.vx));
            game.hitstop = 0.03;
            game.shake(2.8, 0.1);
            if (this.shellCombo >= 2) {
              game.particles.text(other.cx, other.y - 12, `BOWL x${this.shellCombo}!`, '#67ffd2');
            }
          }
        }
      }
    } else if (this.type === 'wisp') {
      // Floats along sine wave; turns near patrol bounds
      this.x += this.vx * dt;
      if (Math.abs(this.x - this.spawnX) > 48 || game.isSolidRect(this.x, this.y, this.w, this.h)) {
        this.vx = -this.vx;
      }
      this.y = this.baseY + Math.sin(this.animTimer * 0.5) * 10;
    } else if (this.type === 'hopper') {
      this.vy += 880 * dt;
      if (this.onGround) {
        this.vx *= 0.8;
        this.actionTimer -= dt;
        if (this.actionTimer <= 0) {
          const dir = game.player.cx >= this.cx ? 1 : -1;
          this.facing = dir;
          this.vx = dir * 92;
          this.vy = -275;
          this.onGround = false;
          this.actionTimer = 1.35;
        }
      }
      this.x += this.vx * dt;
      if (game.isSolidRect(this.x, this.y, this.w, this.h)) {
        this.x -= this.vx * dt;
        this.vx = -this.vx * 0.5;
      }
      this.y += this.vy * dt;
      this.onGround = false;
      if (game.isSolidRect(this.x, this.y, this.w, this.h)) {
        if (this.vy > 0) {
          this.y = Math.floor((this.y + this.h) / TILE_SIZE) * TILE_SIZE - this.h;
          this.onGround = true;
        } else {
          this.y -= this.vy * dt;
        }
        this.vy = 0;
      }
    } else if (this.type === 'swoop') {
      const dx = game.player.cx - this.cx;
      if (Math.abs(dx) < 170) {
        this.vx += Math.sign(dx) * 95 * dt;
        this.vx = Math.max(-68, Math.min(68, this.vx));
      }
      this.x += this.vx * dt;
      this.y = this.baseY + Math.sin(this.animTimer * 0.55) * 22;
    } else if (this.type === 'turret') {
      this.actionTimer -= dt;
      const dist = Math.hypot(game.player.cx - this.cx, game.player.cy - this.cy);
      if (this.actionTimer <= 0 && dist < 240) {
        this.actionTimer = 2.1;
        const dir = game.player.cx >= this.cx ? 1 : -1;
        game.projectiles.push(
          new Projectile({
            x: this.cx + dir * 9 - 3,
            y: this.cy - 3,
            vx: dir * 118,
            vy: 0,
            type: 'orb',
            owner: 'enemy',
            life: 3.4,
          })
        );
        game.particles.burst(this.cx + dir * 8, this.cy, 5, ['#ff475e', '#fff4c2'], 20, 65, { gravity: 0, life: 0.2 });
      }
    }

    // Pit cleanup
    if (this.y > game.level.rows * TILE_SIZE + 40) this.alive = false;
  }

  render(ctx, sprites, camX, camY, realm) {
    const sx = Math.round(this.x - camX);
    const sy = Math.round(this.y - camY);
    if (!this.alive) {
      if (this.type === 'shroom' && this.squishTimer > 0) {
        ctx.drawImage(sprites.shroomFlat, sx - 1, sy - 1);
      }
      return;
    }

    if (this.type === 'shroom') {
      const f = Math.floor(this.animTimer) % 2;
      ctx.drawImage(sprites.shroom[f], sx - 1, sy - 2);
    } else if (this.type === 'beetle') {
      if (this.state === 'walk') {
        const dirIdx = this.facing < 0 ? 0 : 1;
        const f = Math.floor(this.animTimer) % 2;
        ctx.drawImage(sprites.beetle[dirIdx][f], sx - 1, sy);
      } else {
        ctx.drawImage(sprites.shell, sx - 1, sy);
      }
    } else if (this.type === 'wisp') {
      const solid = this.isSolidInRealm(realm);
      ctx.save();
      ctx.globalAlpha = solid ? 1 : 0.32;
      ctx.drawImage(this.realm === REALM.MOON ? sprites.wispMoon : sprites.wispSun, sx - 2, sy);
      ctx.restore();
    } else if (this.type === 'hopper') {
      const spr = this.onGround ? sprites.hopper[0] : sprites.hopper[1];
      ctx.drawImage(spr, sx - 1, sy + 2);
    } else if (this.type === 'swoop') {
      const f = Math.floor(this.animTimer * 1.4) % 2;
      ctx.drawImage(sprites.swoop[f], sx - 1, sy);
    } else if (this.type === 'turret') {
      ctx.drawImage(sprites.turret, sx - 1, sy);
    }
  }
}

// =========================================================================
// EPIC 3-PHASE ARTICULATED FINAL BOSS: LORD CHRONOS — THE ECLIPSE AUTOMATON
// =========================================================================
export class LordChronosBoss {
  constructor(arenaLeft, arenaRight, floorY) {
    this.arenaLeft = arenaLeft;
    this.arenaRight = arenaRight;
    this.floorY = floorY;
    this.x = (arenaLeft + arenaRight) * 0.5 - 22;
    this.y = floorY - 92;
    this.w = 44;
    this.h = 44;
    this.hp = 9;
    this.maxHp = 9;
    this.alive = true;
    this.active = false;
    this.phase = 1; // 1, 2, 3
    this.state = 'hover'; // hover | charge | slam | orbs | defeat
    this.timer = 1.6;
    this.invuln = 0;
    this.slamTargetX = this.x;
    this.vx = 0;
    this.vy = 0;
    this.t = 0;
    this.defeatTimer = 0;

    // Articulated floating armored hands!
    this.leftHand = { x: this.x - 26, y: this.y + 18 };
    this.rightHand = { x: this.x + this.w + 10, y: this.y + 18 };
  }

  get cx() {
    return this.x + this.w * 0.5;
  }
  get cy() {
    return this.y + this.h * 0.5;
  }

  tryDamage(game, source) {
    if (!this.alive || this.invuln > 0 || this.state === 'defeat') return false;
    this.hp -= source === 'parry' ? 2 : 1;
    this.invuln = 0.85;
    game.shake(7, 0.25);
    game.hitstop = 0.06;
    game.audio.playBossHit();
    game.particles.ring(this.cx, this.cy, 58, '#ffcf56', 0.35, 3);
    game.particles.burst(this.cx, this.cy, 22, ['#ffcf56', '#ff4f7b', '#5ce8ff', '#ffffff'], 50, 180, {
      gravity: 160,
      life: 0.55,
      size: 3,
    });
    game.addScore(500, this.cx, this.y - 8, '#ffcf56');

    if (this.hp <= 0) {
      this.hp = 0;
      this.state = 'defeat';
      this.defeatTimer = 2.1;
      game.particles.text(this.cx, this.y - 16, 'CHRONOS SHATTERED!', '#67ffd2');
      return true;
    }

    // Phase transitions with dramatic realm shift & helpful Heart drop!
    const newPhase = this.hp <= 3 ? 3 : this.hp <= 6 ? 2 : 1;
    if (newPhase !== this.phase) {
      this.phase = newPhase;
      game.toggleRealm(this.cx, this.cy);
      game.particles.text(this.cx, this.y - 16, `PHASE ${this.phase}!`, '#5ce8ff');
      game.spawnHeartPickup(this.cx, this.floorY - 26);
    }
    return true;
  }

  update(dt, game) {
    if (!this.alive) return;
    this.t += dt;
    if (this.invuln > 0) this.invuln -= dt;

    if (!this.active) {
      if (game.player.x > this.arenaLeft - 16) {
        this.active = true;
        game.audio.playMusic('boss');
        game.showBanner(`⚔ ${game.t('bossName')}`);
      }
      return;
    }

    if (this.state === 'defeat') {
      this.defeatTimer -= dt;
      this.x += (Math.random() - 0.5) * 4;
      this.y += (Math.random() - 0.5) * 4;
      if (Math.random() < 0.35) {
        game.particles.firework(this.x + Math.random() * this.w, this.y + Math.random() * this.h);
        game.audio.playExplosion();
      }
      if (this.defeatTimer <= 0) {
        this.alive = false;
        game.onBossDefeated();
      }
      return;
    }

    const speedMult = this.phase === 3 ? 1.4 : this.phase === 2 ? 1.18 : 1.0;

    if (this.state === 'hover') {
      const targetX =
        (this.arenaLeft + this.arenaRight) * 0.5 -
        this.w * 0.5 +
        Math.sin(this.t * 1.45 * speedMult) * ((this.arenaRight - this.arenaLeft) * 0.32);
      const targetY = this.floorY - 98 + Math.sin(this.t * 2.6) * 14;
      this.x += (targetX - this.x) * Math.min(1, dt * 3.5);
      this.y += (targetY - this.y) * Math.min(1, dt * 4);
      this.timer -= dt * speedMult;

      if (this.timer <= 0) {
        const roll = Math.random();
        if (roll < 0.5) {
          this.state = 'charge';
          this.timer = 0.65;
          this.slamTargetX = Math.max(this.arenaLeft + 16, Math.min(this.arenaRight - this.w - 16, game.player.x - 14));
          game.particles.ring(this.cx, this.cy, 44, '#ff4f7b', 0.35, 2);
        } else {
          this.state = 'orbs';
          this.timer = 1.4;
          this._fireOrbs(game);
        }
      }
    } else if (this.state === 'charge') {
      this.x += (this.slamTargetX - this.x) * Math.min(1, dt * 7);
      this.y += (this.floorY - 114 - this.y) * Math.min(1, dt * 6);
      this.timer -= dt * speedMult;
      if (this.timer <= 0) {
        this.state = 'slam';
        this.vy = 340;
      }
    } else if (this.state === 'slam') {
      this.y += this.vy * dt;
      if (this.y + this.h >= this.floorY) {
        this.y = this.floorY - this.h;
        game.shake(6.5, 0.24);
        game.audio.playPound();
        game.particles.ring(this.cx, this.floorY, 72, '#ff6e4a', 0.38, 3);
        game.env.shockwaveGrass(this.cx, this.floorY, 120);
        // Launch two low shockwave orbs left & right (jump or phase-dodge!)
        for (const dir of [-1, 1]) {
          game.projectiles.push(
            new Projectile({
              x: this.cx + dir * 20,
              y: this.floorY - 10,
              vx: dir * (125 + this.phase * 18),
              vy: 0,
              type: 'orb',
              owner: 'enemy',
              life: 2.8,
            })
          );
        }
        // Rest vulnerability window on the ground so player can stomp the crystal crown!
        this.state = 'recover';
        this.timer = this.phase === 3 ? 0.95 : 1.25;
      }
    } else if (this.state === 'recover') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'hover';
        this.timer = 1.4;
      }
    } else if (this.state === 'orbs') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'hover';
        this.timer = 1.2;
      }
    }

    // Update articulated floating hands
    const lhTargetX = this.x - 24 + Math.sin(this.t * 3.2) * 6;
    const lhTargetY = this.y + 18 + Math.cos(this.t * 3.8) * 8;
    const rhTargetX = this.x + this.w + 8 - Math.sin(this.t * 3.2) * 6;
    const rhTargetY = this.y + 18 - Math.cos(this.t * 3.8) * 8;
    this.leftHand.x += (lhTargetX - this.leftHand.x) * Math.min(1, dt * 8);
    this.leftHand.y += (lhTargetY - this.leftHand.y) * Math.min(1, dt * 8);
    this.rightHand.x += (rhTargetX - this.rightHand.x) * Math.min(1, dt * 8);
    this.rightHand.y += (rhTargetY - this.rightHand.y) * Math.min(1, dt * 8);

    // Player collision with Boss (Stomp crown = damage! Side touch = hurt!)
    const p = game.player;
    if (aabb(p.hurtbox, this)) {
      if (p.vy > 0 && p.y + p.h - p.vy * dt <= this.y + 16) {
        // Stomped Lord Chronos's Crystal Crown!
        p.vy = -315;
        p.canAirDash = true;
        p.squash(1.3, 0.72);
        this.tryDamage(game, 'stomp');
      } else if (p.dashTimer > 0 && this.state === 'recover') {
        p.vx = -p.facing * 160;
        p.vy = -170;
        this.tryDamage(game, 'dash');
      } else {
        p.takeDamage(game);
      }
    }
  }

  _fireOrbs(game) {
    const count = this.phase + 1;
    for (let i = 0; i < count; i++) {
      const ang = Math.atan2(game.player.cy - this.cy, game.player.cx - this.cx) + (i - (count - 1) / 2) * 0.28;
      const spd = 115 + this.phase * 14;
      game.projectiles.push(
        new Projectile({
          x: this.cx - 3,
          y: this.cy + 6,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          type: 'orb',
          owner: 'enemy',
          life: 3.6,
        })
      );
    }
    game.audio.playFireball();
  }

  render(ctx, camX, camY, realm, time) {
    if (!this.alive) return;
    if (this.invuln > 0 && Math.floor(time * 22) % 2 === 0) return;

    const sx = Math.round(this.x - camX);
    const sy = Math.round(this.y - camY);
    const isMoon = realm === REALM.MOON;
    const accent = this.phase === 3 ? '#ff477e' : isMoon ? '#5ce8ff' : '#ffcf56';

    // Draw floating articulated hands
    for (const h of [this.leftHand, this.rightHand]) {
      const hx = Math.round(h.x - camX);
      const hy = Math.round(h.y - camY);
      ctx.fillStyle = '#18112b';
      ctx.fillRect(hx - 1, hy - 1, 18, 18);
      ctx.fillStyle = '#4f467a';
      ctx.fillRect(hx, hy, 16, 16);
      ctx.fillStyle = '#8b80bd';
      ctx.fillRect(hx + 1, hy + 1, 14, 3);
      ctx.fillStyle = accent;
      ctx.fillRect(hx + 5, hy + 6, 6, 5);
    }

    // Main Boss Hull (Pixel Automaton)
    ctx.fillStyle = '#140c24';
    ctx.fillRect(sx - 2, sy - 2, this.w + 4, this.h + 4);
    ctx.fillStyle = '#382c5c';
    ctx.fillRect(sx, sy, this.w, this.h);
    ctx.fillStyle = '#625294';
    ctx.fillRect(sx + 2, sy + 2, this.w - 4, 8);
    ctx.fillStyle = '#251a40';
    ctx.fillRect(sx + 4, sy + 14, this.w - 8, 22);

    // Weak-point Crystal Crown on top (glowing & invites player stomps!)
    const pulse = Math.sin(time * 10) * 1.5;
    ctx.fillStyle = '#18102b';
    ctx.fillRect(sx + 13, sy - 10, 18, 10);
    ctx.fillStyle = accent;
    ctx.fillRect(sx + 15, sy - 8, 14, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx + 19, sy - 7, 6, 4);

    // Glowing Eclipse Eye Core
    ctx.fillStyle = '#10081c';
    ctx.fillRect(sx + 10, sy + 18, 24, 14);
    ctx.fillStyle = accent;
    ctx.fillRect(sx + 13, sy + 21, 18, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx + 19 + Math.round(pulse), sy + 23, 6, 4);

    // Golden armor shoulder chevrons
    ctx.fillStyle = '#ffcf56';
    ctx.fillRect(sx + 2, sy + 12, 4, 12);
    ctx.fillRect(sx + this.w - 6, sy + 12, 4, 12);
  }
}
