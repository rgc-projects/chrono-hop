import { PHYSICS, POWER, REALM, TILE_SIZE } from './config.js';

export function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 12;
    this.h = 16;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 right, -1 left

    this.onGround = false;
    this.onIce = false;
    this.inWater = false;
    this.wallDir = 0; // -1 left wall, 1 right wall
    this.coyoteTimer = 0;
    this.airJumpsLeft = 0;

    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.canAirDash = true;
    this.dashDirX = 1;
    this.dashDirY = 0;

    this.poundState = 0; // 0 none, 1 hang, 2 drop
    this.poundTimer = 0;

    this.phaseCooldown = 0;
    this.fireCooldown = 0;

    this.hp = 3;
    this.maxHp = 3;
    this.power = POWER.BASE;
    this.invulnTimer = 0;
    this.stompCombo = 0;

    // Squash & stretch animation springs
    this.scaleX = 1;
    this.scaleY = 1;
    this.animTimer = 0;
    this.afterimageTimer = 0;

    // 5-node pixel scarf physics trail
    this.scarf = [];
    for (let i = 0; i < 5; i++) {
      this.scarf.push({ x: x + 6, y: y + 8 });
    }

    // Temporarily ghosted phase tile keys to guarantee zero phase-shift crush softlocks
    this.ghostedTiles = new Set();
  }

  resetAt(x, y, keepPower = true) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.dashTimer = 0;
    this.poundState = 0;
    this.invulnTimer = 1.0;
    this.hp = this.maxHp;
    if (!keepPower) this.power = POWER.BASE;
    this.ghostedTiles.clear();
    for (const s of this.scarf) {
      s.x = x + 6;
      s.y = y + 8;
    }
  }

  squash(sx, sy) {
    this.scaleX = sx;
    this.scaleY = sy;
  }

  get hurtbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  get cx() {
    return this.x + this.w * 0.5;
  }
  get cy() {
    return this.y + this.h * 0.5;
  }

  update(dt, game) {
    const input = game.input;
    const isMoon = game.realm === REALM.MOON;

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.phaseCooldown > 0) this.phaseCooldown = Math.max(0, this.phaseCooldown - dt);
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);

    // Recover squash & stretch smoothly
    this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 16);
    this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 16);

    // Phase Shift Trigger
    if (this.phaseCooldown <= 0 && input.consumePhase()) {
      game.toggleRealm(this.cx, this.cy);
      this.phaseCooldown = PHYSICS.PHASE_COOLDOWN;
    }

    // Action / Dash / Fireball
    if (input.consumeDash()) {
      if (this.power === POWER.FLAME && this.fireCooldown <= 0 && this.dashTimer <= 0) {
        // Throw bouncing Solar Fireball! (And still allows dash when holding up/in-air if cooldown ready)
        this.fireCooldown = 0.24;
        game.spawnFireball(this.cx + this.facing * 8, this.cy - 1, this.facing);
        game.audio.playFireball();
        this.squash(1.2, 0.88);
      } else if (this.dashCooldown <= 0 && (this.onGround || this.canAirDash)) {
        this._startDash(input, game);
      }
    }

    // Ground Pound Initiation (mid-air Down)
    if (!this.onGround && this.dashTimer <= 0 && this.poundState === 0 && input.consumeDown()) {
      this.poundState = 1;
      this.poundTimer = PHYSICS.POUND_DELAY;
      this.vx *= 0.25;
      this.vy = -45;
      this.squash(1.3, 0.72);
    }

    // === DASH STATE ===
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.vx = this.dashDirX * PHYSICS.DASH_SPEED;
      this.vy = this.dashDirY * PHYSICS.DASH_SPEED * 0.75;
      this.afterimageTimer -= dt;
      if (this.afterimageTimer <= 0) {
        this.afterimageTimer = 0.028;
        const spr = this.getSprite(game.sprites);
        game.particles.afterimage(
          spr,
          this.x - 2,
          this.y - 2,
          this.power === POWER.VOLT ? '#7ef2ff' : '#ffcf56',
          0.65
        );
      }
      if (this.power === POWER.VOLT && Math.random() < 0.7) {
        game.particles.spawn({
          x: this.cx + (Math.random() - 0.5) * 14,
          y: this.cy + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 60,
          vy: (Math.random() - 0.5) * 60,
          gravity: 0,
          size: 2,
          color: '#9ef6ff',
          life: 0.16,
        });
      }
      this._moveAndCollide(dt, game);
      if (this.dashTimer <= 0) {
        this.vx *= 0.55;
        this.vy *= 0.45;
      }
      this._updateScarf(dt, game.time);
      return;
    }

    // === GROUND POUND STATE ===
    if (this.poundState === 1) {
      this.poundTimer -= dt;
      this.vx *= 0.82;
      this.vy = 0;
      if (this.poundTimer <= 0) {
        this.poundState = 2;
        this.vy = PHYSICS.POUND_SPEED;
        this.squash(0.7, 1.38);
      }
      this._updateScarf(dt, game.time);
      return;
    } else if (this.poundState === 2) {
      this.vx *= 0.85;
      this.vy = PHYSICS.POUND_SPEED;
      if (Math.random() < 0.8) {
        game.particles.spawn({
          x: this.cx + (Math.random() - 0.5) * 8,
          y: this.y,
          vx: (Math.random() - 0.5) * 20,
          vy: -30,
          gravity: 0,
          size: 2,
          color: this.power === POWER.TITAN ? '#b88aff' : '#ffcf56',
          life: 0.16,
        });
      }
      const wasGround = this.onGround;
      this._moveAndCollide(dt, game);
      if (this.onGround && !wasGround) {
        this._onPoundLand(game);
      }
      this._updateScarf(dt, game);
      return;
    }

    // === NORMAL RUN / JUMP / WALL-SLIDE ===
    const mx = input.moveX;
    if (mx !== 0) this.facing = mx;

    const maxRun = this.onIce ? PHYSICS.RUN_SPEED * 1.18 : PHYSICS.RUN_SPEED;
    const accel = this.onGround
      ? (this.onIce ? PHYSICS.RUN_ACCEL * 0.45 : PHYSICS.RUN_ACCEL)
      : PHYSICS.AIR_ACCEL;
    const decel = this.onGround
      ? (this.onIce ? PHYSICS.RUN_DECEL * 0.25 : PHYSICS.RUN_DECEL)
      : PHYSICS.AIR_DECEL;

    if (mx !== 0) {
      const target = mx * maxRun;
      if (Math.sign(this.vx) !== 0 && Math.sign(this.vx) !== mx && this.onGround) {
        // Skid turnaround burst!
        this.vx += mx * accel * 1.5 * dt;
        if (Math.random() < 0.45) {
          game.particles.spawn({
            x: this.cx,
            y: this.y + this.h - 1,
            vx: -mx * (20 + Math.random() * 30),
            vy: -15 - Math.random() * 20,
            gravity: 160,
            size: 2,
            color: '#e8e0cf',
            life: 0.24,
          });
        }
      } else {
        if (this.vx < target) this.vx = Math.min(target, this.vx + accel * dt);
        else if (this.vx > target) this.vx = Math.max(target, this.vx - accel * dt);
      }
    } else {
      if (Math.abs(this.vx) <= decel * dt) this.vx = 0;
      else this.vx -= Math.sign(this.vx) * decel * dt;
    }

    // Coyote timer
    if (this.onGround) {
      this.coyoteTimer = PHYSICS.COYOTE_TIME;
      this.canAirDash = true;
      this.airJumpsLeft = this.power === POWER.VOLT ? 1 : 0;
      this.stompCombo = 0;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // Check wall contact for wall-slide / wall-jump
    this.wallDir = 0;
    if (!this.onGround && this.vy > -40) {
      if (game.isSolidRect(this.x - 2, this.y + 3, 2, this.h - 6, this)) this.wallDir = -1;
      else if (game.isSolidRect(this.x + this.w, this.y + 3, 2, this.h - 6, this)) this.wallDir = 1;
    }

    // Jump execution (Normal / Coyote / Wall-Jump / Volt Double-Jump)
    if (input.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        input.consumeJump();
        this.vy = PHYSICS.JUMP_VEL;
        this.onGround = false;
        this.coyoteTimer = 0;
        this.squash(0.76, 1.3);
        game.audio.playJump(false);
        game.particles.burst(this.cx, this.y + this.h, 6, ['#fff6d6', '#d8d2c5'], 18, 60, {
          angle: -Math.PI / 2,
          spread: 1.8,
          gravity: 120,
          life: 0.25,
          size: 2,
        });
      } else if (this.wallDir !== 0) {
        input.consumeJump();
        this.vx = -this.wallDir * PHYSICS.WALL_JUMP_VX;
        this.vy = PHYSICS.WALL_JUMP_VY;
        this.facing = -this.wallDir;
        this.canAirDash = true;
        this.squash(0.78, 1.28);
        game.audio.playWallJump();
        game.particles.burst(
          this.wallDir > 0 ? this.x + this.w : this.x,
          this.cy,
          6,
          ['#ffffff', '#a8f0ff'],
          25,
          75,
          { gravity: 150, life: 0.24 }
        );
      } else if (this.airJumpsLeft > 0) {
        input.consumeJump();
        this.airJumpsLeft--;
        this.vy = PHYSICS.DOUBLE_JUMP_VEL;
        this.squash(0.76, 1.32);
        game.audio.playJump(true);
        game.particles.ring(this.cx, this.y + this.h, 18, '#66f0ff', 0.22, 2);
        game.particles.burst(this.cx, this.y + this.h, 8, ['#66f0ff', '#fff799'], 30, 85, {
          gravity: 80,
          life: 0.26,
        });
      }
    }

    // Variable jump height cut
    if (!input.jumpHeld && this.vy < -95) {
      this.vy *= Math.pow(PHYSICS.JUMP_CUT_MULT, dt * 15);
    }

    // Gravity with Apex Hang reduction & Moon low-gravity!
    let grav = isMoon ? PHYSICS.GRAVITY_MOON : PHYSICS.GRAVITY_SUN;
    if (Math.abs(this.vy) < PHYSICS.APEX_THRESHOLD && input.jumpHeld) {
      grav *= PHYSICS.APEX_GRAVITY_MULT;
    }
    if (this.inWater && !isMoon) grav *= 0.42;

    this.vy += grav * dt;

    // Wall slide friction
    if (this.wallDir !== 0 && mx === this.wallDir && this.vy > PHYSICS.WALL_SLIDE_SPEED) {
      this.vy = PHYSICS.WALL_SLIDE_SPEED;
      if (Math.random() < 0.35) {
        game.particles.spawn({
          x: this.wallDir > 0 ? this.x + this.w : this.x,
          y: this.cy,
          vx: -this.wallDir * 12,
          vy: -10,
          gravity: 40,
          size: 2,
          color: '#d9d9e8',
          life: 0.2,
        });
      }
    }

    let maxFall = isMoon ? PHYSICS.MAX_FALL_MOON : PHYSICS.MAX_FALL_SUN;
    if (this.inWater && !isMoon) maxFall = 115;
    if (this.vy > maxFall) this.vy = maxFall;

    // Wind updrafts
    for (const w of game.level.winds) {
      if (w.realm && w.realm !== game.realm) continue;
      if (aabb(this.hurtbox, w)) {
        this.vy -= 1480 * dt;
        if (this.vy < -235) this.vy = -235;
        this.canAirDash = true;
      }
    }

    const prevGround = this.onGround;
    const prevVy = this.vy;
    this._moveAndCollide(dt, game);

    if (this.onGround && !prevGround && prevVy > 90) {
      this.squash(1.28, 0.74);
      game.audio.playLand();
      game.particles.burst(this.cx, this.y + this.h, 5, ['#e8dfc8', '#ffffff'], 15, 55, {
        angle: -Math.PI / 2,
        spread: 2.2,
        gravity: 160,
        life: 0.22,
        size: 2,
      });
    }

    // Running grass disturbance & footstep dust
    if (this.onGround && Math.abs(this.vx) > 25) {
      game.env.disturbGrass(this.cx, this.y + this.h, this.vx, 12);
      if (Math.random() < 0.16) {
        game.particles.spawn({
          x: this.cx - this.facing * 4,
          y: this.y + this.h - 1,
          vx: -this.vx * 0.18,
          vy: -14 - Math.random() * 14,
          gravity: 120,
          size: 2,
          color: this.onIce ? '#c4f8ff' : '#d9cfba',
          life: 0.22,
        });
      }
    }

    // Animation timer
    this.animTimer += dt * (Math.abs(this.vx) > 15 ? 10 : 3.5);
    this._updateScarf(dt, game.time);
  }

  _startDash(input, game) {
    this.dashTimer = PHYSICS.DASH_TIME;
    this.dashCooldown = PHYSICS.DASH_COOLDOWN;
    if (!this.onGround) this.canAirDash = false;
    const mx = input.moveX;
    const my = input.moveY;
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      this.dashDirX = mx / len;
      this.dashDirY = my / len;
    } else {
      this.dashDirX = this.facing;
      this.dashDirY = 0;
    }
    if (this.dashDirX !== 0) this.facing = Math.sign(this.dashDirX);
    this.squash(1.36, 0.7);
    game.shake(2.6, 0.1);
    game.audio.playDash(this.power === POWER.VOLT);
    const col = this.power === POWER.VOLT ? '#5ce8ff' : '#ffcf56';
    game.particles.ring(this.cx, this.cy, 22, col, 0.2, 2);
    game.particles.burst(this.cx, this.cy, 10, [col, '#ffffff'], 40, 120, { gravity: 40, life: 0.24 });

    // Volt form chains lightning to nearby enemies on dash!
    if (this.power === POWER.VOLT) {
      for (const e of game.enemies) {
        if (!e.alive) continue;
        const d = Math.hypot(e.cx - this.cx, e.cy - this.cy);
        if (d < 68) {
          e.takeHit(game, 'volt', this.facing);
          game.particles.burst(e.cx, e.cy, 10, ['#5ce8ff', '#fff582'], 40, 110, { gravity: 60, life: 0.3 });
        }
      }
    }
  }

  _onPoundLand(game) {
    this.poundState = 0;
    this.squash(1.48, 0.56);
    game.shake(this.power === POWER.TITAN ? 6.5 : 4.2, 0.18);
    game.hitstop = 0.035;
    game.audio.playPound();
    const col = this.power === POWER.TITAN ? '#b88aff' : '#ffcf56';
    game.particles.ring(this.cx, this.y + this.h, this.power === POWER.TITAN ? 54 : 34, col, 0.28, 2.5);
    game.particles.burst(this.cx, this.y + this.h, 14, [col, '#ffffff', '#d6c6a5'], 45, 145, {
      angle: -Math.PI / 2,
      spread: 2.6,
      gravity: 340,
      life: 0.35,
    });
    game.env.shockwaveGrass(this.cx, this.y + this.h, this.power === POWER.TITAN ? 96 : 64);

    // Crush bricks / cracked blocks directly beneath feet!
    const feetRow = Math.floor((this.y + this.h + 2) / TILE_SIZE);
    const c0 = Math.floor((this.x - 2) / TILE_SIZE);
    const c1 = Math.floor((this.x + this.w + 2) / TILE_SIZE);
    for (let c = c0; c <= c1; c++) {
      game.hitTileFromAbove(c, feetRow, this.power === POWER.TITAN);
    }

    // Shockwave knocks up / damages nearby enemies!
    const shockRadius = this.power === POWER.TITAN ? 78 : 44;
    for (const e of game.enemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.cx - this.cx, e.cy - (this.y + this.h)) < shockRadius) {
        e.takeHit(game, this.power === POWER.TITAN ? 'titan' : 'pound', Math.sign(e.cx - this.cx) || 1);
      }
    }
    if (game.boss && game.boss.alive && Math.hypot(game.boss.cx - this.cx, game.boss.cy - this.cy) < shockRadius + 16) {
      game.boss.tryDamage(game, 'pound');
    }
  }

  _moveAndCollide(dt, game) {
    // Release any temporarily ghosted phase tiles we've stepped out of
    if (this.ghostedTiles.size > 0) {
      for (const key of Array.from(this.ghostedTiles)) {
        const [tc, tr] = key.split(',').map(Number);
        const tileRect = { x: tc * TILE_SIZE, y: tr * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE };
        if (!aabb(this.hurtbox, tileRect)) {
          this.ghostedTiles.delete(key);
        }
      }
    }

    // Horizontal movement
    this.x += this.vx * dt;
    this._resolveX(game);

    // Vertical movement
    const prevBottom = this.y + this.h;
    this.y += this.vy * dt;
    this.onGround = false;
    this.onIce = false;
    this._resolveY(game, prevBottom);

    // Moving platforms carry & collide
    for (const plat of game.level.platforms) {
      if (plat.realm && plat.realm !== game.realm) continue;
      if (
        this.vy >= 0 &&
        this.x + this.w > plat.x + 1 &&
        this.x < plat.x + plat.w - 1 &&
        prevBottom <= plat.y + 4 &&
        this.y + this.h >= plat.y
      ) {
        this.y = plat.y - this.h;
        this.vy = 0;
        this.onGround = true;
        this.x += plat.dx;
        this._resolveX(game);
      }
    }

    // Water & Lava checks (In Moon-Realm, water freezes into walkable ice!)
    let nowInWater = false;
    for (const pool of game.env.waterPools) {
      if (pool.type === 'water' && game.realm === REALM.MOON) {
        // Frozen Starlight Ice surface!
        if (
          this.vy >= 0 &&
          this.x + this.w > pool.x &&
          this.x < pool.x + pool.w &&
          prevBottom <= pool.y + 5 &&
          this.y + this.h >= pool.y
        ) {
          this.y = pool.y - this.h;
          this.vy = 0;
          this.onGround = true;
          this.onIce = true;
        }
      } else if (aabb(this.hurtbox, { x: pool.x, y: pool.y + 2, w: pool.w, h: pool.h })) {
        if (pool.type === 'lava') {
          if (!game.godMode) {
            this.takeDamage(game, true);
            this.vy = -290;
          }
          game.env.splashWater(this.cx, pool.y, 180, game.realm);
        } else {
          nowInWater = true;
          if (!this.inWater) {
            game.env.splashWater(this.cx, pool.y, Math.max(85, Math.abs(this.vy)), game.realm);
            game.audio.playSplash();
            game.particles.burst(this.cx, pool.y, 8, ['#92f0ff', '#ffffff'], 25, 80, {
              angle: -Math.PI / 2,
              spread: 1.5,
              gravity: 240,
              life: 0.35,
            });
          }
        }
      }
    }
    this.inWater = nowInWater;
  }

  _resolveX(game) {
    const r0 = Math.floor((this.y + 1) / TILE_SIZE);
    const r1 = Math.floor((this.y + this.h - 1) / TILE_SIZE);
    if (this.vx > 0) {
      const c = Math.floor((this.x + this.w) / TILE_SIZE);
      for (let r = r0; r <= r1; r++) {
        if (game.isTileSolid(c, r, this)) {
          // Dash smashes cracked blocks & bricks!
          if (this.dashTimer > 0 && game.tryDashSmashTile(c, r)) {
            continue;
          }
          this.x = c * TILE_SIZE - this.w;
          this.vx = 0;
          break;
        }
      }
    } else if (this.vx < 0) {
      const c = Math.floor(this.x / TILE_SIZE);
      for (let r = r0; r <= r1; r++) {
        if (game.isTileSolid(c, r, this)) {
          if (this.dashTimer > 0 && game.tryDashSmashTile(c, r)) {
            continue;
          }
          this.x = (c + 1) * TILE_SIZE;
          this.vx = 0;
          break;
        }
      }
    }
    // Clamp to level horizontal bounds
    if (this.x < 0) {
      this.x = 0;
      this.vx = 0;
    }
    const maxX = game.level.cols * TILE_SIZE - this.w;
    if (this.x > maxX) {
      this.x = maxX;
      this.vx = 0;
    }
  }

  _resolveY(game, prevBottom) {
    const c0 = Math.floor((this.x + 1) / TILE_SIZE);
    const c1 = Math.floor((this.x + this.w - 1) / TILE_SIZE);

    if (this.vy >= 0) {
      const r = Math.floor((this.y + this.h) / TILE_SIZE);
      for (let c = c0; c <= c1; c++) {
        const ch = game.getTile(c, r);
        const solid = game.isTileSolid(c, r, this);
        const oneWay = ch === '=' && prevBottom <= r * TILE_SIZE + 4 && !(game.input.downHeld && game.input.jumpHeld);
        if (solid || oneWay) {
          this.y = r * TILE_SIZE - this.h;
          this.vy = 0;
          this.onGround = true;
          break;
        }
      }
    } else if (this.vy < 0) {
      const r = Math.floor(this.y / TILE_SIZE);
      let hitCols = [];
      for (let c = c0; c <= c1; c++) {
        if (game.isTileSolid(c, r, this)) hitCols.push(c);
      }
      if (hitCols.length > 0) {
        // Celeste/Mario Corner Correction! Nudge smoothly around edges if clipping < 5px
        if (hitCols.length === 1) {
          const tc = hitCols[0];
          const tileLeft = tc * TILE_SIZE;
          const tileRight = tileLeft + TILE_SIZE;
          const overlapRight = this.x + this.w - tileLeft;
          const overlapLeft = tileRight - this.x;
          if (overlapRight > 0 && overlapRight <= 4.5 && !game.isTileSolid(tc - 1, r, this)) {
            this.x -= overlapRight + 0.1;
            return;
          }
          if (overlapLeft > 0 && overlapLeft <= 4.5 && !game.isTileSolid(tc + 1, r, this)) {
            this.x += overlapLeft + 0.1;
            return;
          }
        }
        this.y = (r + 1) * TILE_SIZE;
        this.vy = 0;
        // Hit block from below (choose center-most tile)
        const centerCol = Math.floor(this.cx / TILE_SIZE);
        const hitCol = hitCols.includes(centerCol) ? centerCol : hitCols[0];
        game.hitTileFromBelow(hitCol, r);
      }
    }
  }

  resolvePhaseOverlap(game) {
    // Called immediately after Sun/Moon realm flip: nudge or ghost overlapped phase blocks!
    const c0 = Math.floor((this.x + 1) / TILE_SIZE);
    const c1 = Math.floor((this.x + this.w - 1) / TILE_SIZE);
    const r0 = Math.floor((this.y + 1) / TILE_SIZE);
    const r1 = Math.floor((this.y + this.h - 1) / TILE_SIZE);
    let overlapped = [];
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (game.isTileSolid(c, r, this)) overlapped.push([c, r]);
      }
    }
    if (overlapped.length === 0) return;

    // Try nudging up by up to 14px first (super forgiving!)
    for (let dy = 2; dy <= 14; dy += 2) {
      if (!game.isSolidRect(this.x + 1, this.y - dy + 1, this.w - 2, this.h - 2, this)) {
        this.y -= dy;
        this.vy = Math.min(this.vy, -80);
        return;
      }
    }
    // Otherwise ghost those specific blocks until player steps clear
    for (const [c, r] of overlapped) {
      this.ghostedTiles.add(`${c},${r}`);
    }
  }

  takeDamage(game, lethalPit = false) {
    if (this.invulnTimer > 0 && !lethalPit) return;
    if (game.godMode) return;

    game.shake(6, 0.24);
    game.hitstop = 0.06;
    game.audio.playHurt();

    // Mario-style power-up protection: Titan or any power-up absorbs the hit first!
    if (!lethalPit && this.power !== POWER.BASE) {
      const lostPower = this.power;
      this.power = POWER.BASE;
      this.invulnTimer = 1.6;
      this.vy = -190;
      this.vx = -this.facing * 120;
      game.particles.burst(this.cx, this.cy, 14, ['#ffcf56', '#ffffff', '#ff6e7e'], 50, 140, {
        gravity: 220,
        life: 0.45,
      });
      game.particles.text(this.cx, this.y - 6, lostPower === POWER.TITAN ? 'SHIELD!' : 'POWER DOWN', '#ff8c66');
      return;
    }

    this.hp -= 1;
    this.invulnTimer = 1.65;
    this.vy = -210;
    this.vx = -this.facing * 130;
    game.particles.burst(this.cx, this.cy, 16, ['#ff4268', '#ffffff', '#ffcf56'], 50, 145, {
      gravity: 260,
      life: 0.48,
    });

    if (this.hp <= 0) {
      game.respawnPlayer();
    }
  }

  _updateScarf(dt, time) {
    const anchorX = this.cx - this.facing * 3;
    const anchorY = this.y + 8;
    this.scarf[0].x = anchorX;
    this.scarf[0].y = anchorY;
    for (let i = 1; i < this.scarf.length; i++) {
      const prev = this.scarf[i - 1];
      const cur = this.scarf[i];
      const windX = -this.facing * 3.2 - this.vx * 0.015;
      const flutter = Math.sin(time * 14 + i * 1.1) * 1.1;
      const targetX = prev.x + windX;
      const targetY = prev.y + 0.6 + flutter - this.vy * 0.008;
      cur.x += (targetX - cur.x) * Math.min(1, dt * 26);
      cur.y += (targetY - cur.y) * Math.min(1, dt * 26);
    }
  }

  getSprite(sprites) {
    const set = sprites.hero[this.power] || sprites.hero.base;
    const dirIdx = this.facing >= 0 ? 0 : 1;
    if (this.poundState > 0) return set.pound[dirIdx];
    if (!this.onGround) return this.vy < 0 ? set.jump[dirIdx] : set.fall[dirIdx];
    if (Math.abs(this.vx) > 15) {
      const f = Math.floor(this.animTimer) % set.run[dirIdx].length;
      return set.run[dirIdx][f];
    }
    const f = Math.floor(this.animTimer * 0.6) % set.idle[dirIdx].length;
    return set.idle[dirIdx][f];
  }

  render(ctx, sprites, camX, camY, time) {
    if (this.invulnTimer > 0 && Math.floor(time * 20) % 2 === 0) return;

    // Flowing pixel scarf behind hero!
    const scarfCol =
      this.power === POWER.FLAME
        ? '#ffcf56'
        : this.power === POWER.VOLT
        ? '#fff275'
        : this.power === POWER.TITAN
        ? '#67ffd2'
        : '#48dcff';
    for (let i = this.scarf.length - 1; i >= 1; i--) {
      const s = this.scarf[i];
      const sz = i === this.scarf.length - 1 ? 2 : 3;
      ctx.fillStyle = '#151026';
      ctx.fillRect(Math.round(s.x - camX - sz / 2) - 1, Math.round(s.y - camY - sz / 2) - 1, sz + 2, sz + 2);
      ctx.fillStyle = scarfCol;
      ctx.fillRect(Math.round(s.x - camX - sz / 2), Math.round(s.y - camY - sz / 2), sz, sz);
    }

    const spr = this.getSprite(sprites);
    const drawX = Math.round(this.cx - camX);
    const drawY = Math.round(this.y + this.h - camY);

    ctx.save();
    ctx.translate(drawX, drawY);
    ctx.scale(this.scaleX, this.scaleY);
    ctx.drawImage(spr, -8, -18);
    ctx.restore();

    // Titan crystalline shield aura
    if (this.power === POWER.TITAN) {
      ctx.save();
      ctx.strokeStyle = 'rgba(103, 255, 210, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(drawX, drawY - 8, 11 + Math.sin(time * 7) * 1.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

// Bouncing Fireballs, Parryable Orbs & Seismic Waves
export class Projectile {
  constructor(opts) {
    this.x = opts.x;
    this.y = opts.y;
    this.w = opts.size || 6;
    this.h = opts.size || 6;
    this.vx = opts.vx;
    this.vy = opts.vy || 0;
    this.type = opts.type; // 'fireball' | 'orb' | 'parried' | 'wave'
    this.life = opts.life || 3.2;
    this.bounces = 0;
    this.alive = true;
    this.owner = opts.owner || 'player';
  }

  get cx() {
    return this.x + this.w * 0.5;
  }
  get cy() {
    return this.y + this.h * 0.5;
  }

  update(dt, game) {
    this.life -= dt;
    if (this.life <= 0) {
      this.alive = false;
      return;
    }

    if (this.type === 'fireball') {
      this.vy += 760 * dt;
      this.x += this.vx * dt;
      if (game.isSolidRect(this.x, this.y, this.w, this.h)) {
        this.alive = false;
        game.particles.burst(this.cx, this.cy, 7, ['#ff7b3b', '#ffdf6b', '#ffffff'], 25, 90, { gravity: 150, life: 0.25 });
        return;
      }
      this.y += this.vy * dt;
      if (game.isSolidRect(this.x, this.y, this.w, this.h)) {
        this.y -= this.vy * dt;
        this.vy = -215;
        this.bounces++;
        if (this.bounces > 4) this.alive = false;
      }
      if (Math.random() < 0.6) {
        game.particles.spawn({
          x: this.cx,
          y: this.cy,
          vx: -this.vx * 0.15,
          vy: -20,
          gravity: 0,
          size: 2,
          color: Math.random() < 0.5 ? '#ff7b3b' : '#ffe27a',
          life: 0.18,
        });
      }
    } else if (this.type === 'orb' || this.type === 'parried') {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (game.isSolidRect(this.x, this.y, this.w, this.h)) {
        // Parried orb smashes cracked blocks!
        if (this.type === 'parried') {
          const c = Math.floor(this.cx / TILE_SIZE);
          const r = Math.floor(this.cy / TILE_SIZE);
          game.tryDashSmashTile(c, r);
        }
        this.alive = false;
        game.particles.burst(this.cx, this.cy, 8, this.type === 'parried' ? ['#ffcf56', '#ffffff'] : ['#ff4f7b', '#ff96b0'], 30, 100, { gravity: 100, life: 0.25 });
      }
    }
  }

  render(ctx, camX, camY, time) {
    const sx = Math.round(this.cx - camX);
    const sy = Math.round(this.cy - camY);
    if (this.type === 'fireball') {
      ctx.fillStyle = '#ff4b2b';
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff59c';
      ctx.beginPath();
      ctx.arc(sx, sy, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === 'orb') {
      const pulse = 4 + Math.sin(time * 18) * 0.8;
      ctx.fillStyle = '#ff3864';
      ctx.beginPath();
      ctx.arc(sx, sy, pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === 'parried') {
      ctx.fillStyle = '#ffcf56';
      ctx.beginPath();
      ctx.arc(sx, sy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Kickable Explosive Bomb Crate
export class BombCrate {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 13;
    this.h = 13;
    this.vx = 0;
    this.vy = 0;
    this.lit = false;
    this.fuse = 1.65;
    this.alive = true;
    this.spawnX = x;
    this.spawnY = y;
  }

  get cx() {
    return this.x + this.w * 0.5;
  }
  get cy() {
    return this.y + this.h * 0.5;
  }

  kick(dir, game) {
    this.lit = true;
    this.vx = dir * 215;
    this.vy = -135;
    game.audio.playKick();
    game.particles.burst(this.cx, this.cy, 6, ['#ffcf56', '#ff6e42'], 30, 80, { gravity: 150, life: 0.24 });
  }

  explode(game) {
    if (!this.alive) return;
    this.alive = false;
    game.shake(7.5, 0.28);
    game.hitstop = 0.05;
    game.audio.playExplosion();
    game.particles.ring(this.cx, this.cy, 52, '#ff8c42', 0.34, 3);
    game.particles.burst(this.cx, this.cy, 26, ['#ff4733', '#ffcf56', '#ffffff', '#635c75'], 45, 195, {
      gravity: 260,
      life: 0.55,
      size: 3,
    });

    // Blast radius shatters cracked blocks & bricks!
    const cr = Math.floor(this.cy / TILE_SIZE);
    const cc = Math.floor(this.cx / TILE_SIZE);
    for (let r = cr - 2; r <= cr + 2; r++) {
      for (let c = cc - 2; c <= cc + 2; c++) {
        const ch = game.getTile(c, r);
        if (ch === 'B' || ch === 'C') {
          game.shatterTile(c, r);
        }
      }
    }
    // Damage enemies & boss!
    for (const e of game.enemies) {
      if (e.alive && Math.hypot(e.cx - this.cx, e.cy - this.cy) < 56) {
        e.takeHit(game, 'bomb', Math.sign(e.cx - this.cx) || 1);
      }
    }
    if (game.boss && game.boss.alive && Math.hypot(game.boss.cx - this.cx, game.boss.cy - this.cy) < 64) {
      game.boss.tryDamage(game, 'bomb');
    }
  }

  update(dt, game) {
    if (!this.alive) return;
    this.vy += 820 * dt;
    this.x += this.vx * dt;
    if (game.isSolidRect(this.x, this.y, this.w, this.h)) {
      this.x -= this.vx * dt;
      if (this.lit && Math.abs(this.vx) > 60) {
        this.explode(game);
        return;
      }
      this.vx *= -0.5;
    }
    this.y += this.vy * dt;
    if (game.isSolidRect(this.x, this.y, this.w, this.h)) {
      this.y -= this.vy * dt;
      this.vy = Math.abs(this.vy) > 90 ? -this.vy * 0.35 : 0;
      this.vx *= 0.88;
    }

    if (this.lit) {
      this.fuse -= dt;
      if (Math.random() < 0.7) {
        game.particles.spawn({
          x: this.cx,
          y: this.y,
          vx: (Math.random() - 0.5) * 45,
          vy: -40 - Math.random() * 40,
          gravity: 160,
          size: 2,
          color: Math.random() < 0.5 ? '#ffcf56' : '#ff5533',
          life: 0.22,
        });
      }
      for (const e of game.enemies) {
        if (e.alive && aabb(this, e)) {
          this.explode(game);
          return;
        }
      }
      if (this.fuse <= 0) this.explode(game);
    }
  }

  render(ctx, sprites, camX, camY, time) {
    if (!this.alive) return;
    const sx = Math.round(this.x - camX);
    const sy = Math.round(this.y - camY);
    if (this.lit && Math.floor(time * 18) % 2 === 0) {
      ctx.save();
      ctx.filter = 'brightness(1.7)';
      ctx.drawImage(sprites.bomb, sx, sy);
      ctx.restore();
    } else {
      ctx.drawImage(sprites.bomb, sx, sy);
    }
  }
}
