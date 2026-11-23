import { VIRTUAL_W, VIRTUAL_H, TILE_SIZE, REALM, POWER, PHYSICS, I18N } from './config.js';
import { InputManager } from './input.js';
import { SoundEngine } from './audio.js';
import { SpriteAtlas } from './sprites.js';
import { ParticleSystem } from './particles.js';
import { LightingEngine } from './lighting.js';
import { EnvironmentSystem } from './environment.js';
import { Player, Projectile, aabb } from './entities.js';
import { loadLevel } from './levels.js';
import { GameRenderer } from './renderer.js';
import { UIController } from './ui.js';

class ChronoHopGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.input = new InputManager();
    this.audio = new SoundEngine();
    this.sprites = new SpriteAtlas();
    this.particles = new ParticleSystem();
    this.lighting = new LightingEngine();
    this.env = new EnvironmentSystem();
    this.renderer = new GameRenderer(this.canvas, this.sprites, this.lighting);

    this.lang = 'zh';
    this.state = 'title'; // 'title' | 'playing' | 'paused' | 'clear'
    this.stageIndex = 0;
    this.realm = REALM.SUN;
    this.level = null;
    this.player = new Player(64, 180);
    this.enemies = [];
    this.projectiles = [];
    this.respawnPoint = { x: 64, y: 180 };

    this.score = 0;
    this.coins = 0;
    this.coinCombo = 0;
    this.coinComboTimer = 0;
    this.stageTime = 0;
    this.bestRelics = [0, 0, 0, 0];

    this.camX = 0;
    this.camY = 0;
    this.shakeTimer = 0;
    this.shakeMag = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.hitstop = 0;
    this.time = 0;
    this.timeScale = 1.0;
    this.showHitboxes = false;
    this.godMode = false;

    this.bannerText = '';
    this.bannerTimer = 0;
    this.boss = null;
    this.fireworkTimer = 0;

    this.fpsFrames = 0;
    this.fpsTimer = 0;
    this.fps = 60;

    this.ui = new UIController(this);
    this._loadStageData(0, true);
    this.ui.showOverlay('title');

    this._lastTs = performance.now();
    this._acc = 0;
    requestAnimationFrame((ts) => this._loop(ts));
  }

  t(key) {
    return (I18N[this.lang] || I18N.zh)[key] || key;
  }

  _loadStageData(index, isTitlePreview = false) {
    this.stageIndex = index;
    this.level = loadLevel(index);
    this.enemies = this.level.enemies;
    this.boss = this.level.boss;
    this.projectiles = [];
    this.realm = REALM.SUN;
    this.audio.setRealm(REALM.SUN);
    this.env.buildFromLevel(this.level);
    this.particles.clear();
    this.particles.seedAmbient(this.level.biome, VIRTUAL_W, VIRTUAL_H);

    this.respawnPoint = { x: this.level.spawn.x, y: this.level.spawn.y };
    this.player.resetAt(this.level.spawn.x, this.level.spawn.y, !isTitlePreview && index > 0);
    this.camX = Math.max(0, this.player.x - VIRTUAL_W * 0.35);
    this.camY = Math.max(0, this.level.rows * TILE_SIZE - VIRTUAL_H);
    this.stageTime = 0;
    this.bannerTimer = 0;
    this.fireworkTimer = 0;
  }

  startStage(index) {
    this._loadStageData(index, false);
    this.state = 'playing';
    this.ui.hideAllOverlays();
    this.audio.playMusic(this.level.meta.music);
  }

  returnToTitle() {
    this.state = 'title';
    this._loadStageData(0, true);
    this.ui.showOverlay('title');
    this.audio.playMusic('title');
  }

  setPaused(paused) {
    if (this.state !== 'playing' && this.state !== 'paused') return;
    this.state = paused ? 'paused' : 'playing';
    if (paused) this.ui.showOverlay('pause');
    else this.ui.hideAllOverlays();
  }

  respawnPlayer() {
    this.player.resetAt(this.respawnPoint.x, this.respawnPoint.y, false);
    this.realm = REALM.SUN;
    this.audio.setRealm(REALM.SUN);
    this.particles.ring(this.player.cx, this.player.cy, 36, '#5ce8ff', 0.3, 2);
    this.shake(4, 0.16);
  }

  toggleRealm(originX, originY) {
    this.realm = this.realm === REALM.SUN ? REALM.MOON : REALM.SUN;
    this.audio.setRealm(this.realm);
    this.audio.playPhase(this.realm);
    this.lighting.triggerPhaseWave(originX - this.camX, originY - this.camY, this.realm);
    this.particles.burst(
      originX,
      originY,
      14,
      this.realm === REALM.MOON ? ['#5ce8ff', '#ffffff', '#7ea8ff'] : ['#ffcf56', '#ff8c42', '#ffffff'],
      40,
      135,
      { gravity: 40, life: 0.3 }
    );
    this.player.resolvePhaseOverlap(this);
  }

  shake(mag, dur) {
    if (mag >= this.shakeMag || this.shakeTimer <= 0) {
      this.shakeMag = mag;
      this.shakeTimer = dur;
    }
  }

  addScore(pts, x, y, color = '#ffcf56') {
    this.score += pts;
    if (x !== undefined) this.particles.text(x, y, `+${pts}`, color);
  }

  showBanner(text) {
    this.bannerText = text;
    this.bannerTimer = 2.0;
  }

  getTile(c, r) {
    if (r < 0 || r >= this.level.rows || c < 0 || c >= this.level.cols) return '.';
    return this.level.grid[r][c];
  }

  isTileSolid(c, r, entity = null) {
    if (c < 0 || c >= this.level.cols) return true;
    if (r < 0) return false;
    if (r >= this.level.rows) return false;
    const ch = this.level.grid[r][c];
    if (ch === '#' || ch === 'B' || ch === 'C' || ch === '?' || ch === 'F' || ch === 'V' || ch === 'T' || ch === 'U' || ch === 'X') {
      return true;
    }
    if (ch === 'S') {
      if (entity && entity.ghostedTiles && entity.ghostedTiles.has(`${c},${r}`)) return false;
      return this.realm === REALM.SUN;
    }
    if (ch === 'M') {
      if (entity && entity.ghostedTiles && entity.ghostedTiles.has(`${c},${r}`)) return false;
      return this.realm === REALM.MOON;
    }
    return false;
  }

  isSolidRect(x, y, w, h, entity = null) {
    const c0 = Math.floor(x / TILE_SIZE);
    const c1 = Math.floor((x + w - 0.01) / TILE_SIZE);
    const r0 = Math.floor(y / TILE_SIZE);
    const r1 = Math.floor((y + h - 0.01) / TILE_SIZE);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (this.isTileSolid(c, r, entity)) return true;
      }
    }
    return false;
  }

  shatterTile(c, r) {
    const ch = this.getTile(c, r);
    if (ch !== 'B' && ch !== 'C') return false;
    this.level.grid[r][c] = '.';
    const wx = c * TILE_SIZE + 8;
    const wy = r * TILE_SIZE + 8;
    if (ch === 'C') {
      this.particles.brickShatter(wx, wy, '#626885', '#ffcf56');
    } else {
      this.particles.brickShatter(wx, wy);
    }
    this.audio.playBrickBreak();
    this.addScore(50);
    return true;
  }

  tryDashSmashTile(c, r) {
    const ch = this.getTile(c, r);
    if (ch === 'B' || ch === 'C') {
      this.shatterTile(c, r);
      this.hitstop = 0.03;
      this.shake(3.2, 0.12);
      return true;
    }
    return false;
  }

  hitTileFromAbove(c, r, isTitan = false) {
    const ch = this.getTile(c, r);
    if (ch === 'B' || ch === 'C') {
      this.shatterTile(c, r);
    } else if (ch === '?' || ch === 'F' || ch === 'V' || ch === 'T') {
      this.hitTileFromBelow(c, r);
    } else if (isTitan && ch === '#') {
      this.particles.burst(c * TILE_SIZE + 8, r * TILE_SIZE, 6, ['#c49bff', '#ffffff'], 25, 80, { gravity: 240, life: 0.25 });
    }
  }

  hitTileFromBelow(c, r) {
    const ch = this.getTile(c, r);
    const key = `${c},${r}`;
    const wx = c * TILE_SIZE + 8;
    const wy = r * TILE_SIZE;

    if (ch === 'B') {
      this.shatterTile(c, r);
      this.shake(2.5, 0.1);
      return;
    }
    if (ch === '?' || ch === 'F' || ch === 'V' || ch === 'T') {
      this.level.grid[r][c] = 'U';
      this.level.bumpOffsets.set(key, 6);
      this.audio.playBlockBump();

      // Bounce enemies standing on top of the bumped block!
      for (const e of this.enemies) {
        if (e.alive && Math.abs(e.cx - wx) < 16 && Math.abs(e.y + e.h - wy) < 10) {
          e.takeHit(this, 'bump', 1);
        }
      }

      if (ch === '?') {
        this.coins++;
        this.audio.playCoin(this.coinCombo);
        this.addScore(100, wx, wy - 8, '#ffcf56');
        this.particles.burst(wx, wy - 4, 8, ['#ffcf56', '#fff8c2'], 30, 95, {
          angle: -Math.PI / 2,
          spread: 1.1,
          gravity: 260,
          life: 0.35,
        });
      } else {
        const kind = ch === 'F' ? 'flame' : ch === 'V' ? 'volt' : 'titan';
        this.level.powerups.push({
          x: wx - 7,
          y: wy - 14,
          w: 14,
          h: 14,
          vy: -95,
          kind,
          collected: false,
        });
        this.audio.playPowerUp();
        this.particles.ring(wx, wy - 8, 22, '#ffcf56', 0.28, 2);
      }
    } else if (ch === 'U' || ch === 'S' || ch === 'M' || ch === 'X' || ch === 'C') {
      this.level.bumpOffsets.set(key, 3);
      this.audio.playBlockBump();
    }
  }

  spawnFireball(x, y, dir) {
    this.projectiles.push(
      new Projectile({
        x: x - 3,
        y: y - 3,
        vx: dir * 225,
        vy: -50,
        type: 'fireball',
        owner: 'player',
        life: 2.6,
      })
    );
  }

  spawnHeartPickup(x, y) {
    this.level.powerups.push({
      x: x - 5,
      y: y - 5,
      w: 10,
      h: 10,
      vy: -130,
      kind: 'heart',
      collected: false,
    });
  }

  onBossDefeated() {
    if (this.level.goal) this.level.goal.active = true;
    this.triggerStageClear(true);
  }

  triggerStageClear(isFinalBoss = false) {
    this.state = 'clear';
    const relFound = this.level.relics.filter((r) => r.collected).length;
    this.bestRelics[this.stageIndex] = Math.max(this.bestRelics[this.stageIndex], relFound);
    this.audio.playVictory();
    this.ui.showStageClear(isFinalBoss);
    for (let i = 0; i < 4; i++) {
      this.particles.firework(
        this.camX + 80 + Math.random() * (VIRTUAL_W - 160),
        this.camY + 40 + Math.random() * 110
      );
    }
  }

  _loop(ts) {
    const rawDt = Math.min(0.05, (ts - this._lastTs) / 1000);
    this._lastTs = ts;

    // FPS telemetry
    this.fpsFrames++;
    this.fpsTimer += rawDt;
    if (this.fpsTimer >= 0.5) {
      this.fps = Math.round(this.fpsFrames / this.fpsTimer);
      this.fpsFrames = 0;
      this.fpsTimer = 0;
      this.ui.updateMetrics(this.fps, this.lighting.lastLightCount, this.particles.particles.length);
    }

    // Global hotkeys
    if (this.input.justPressed('Tab')) {
      this.ui.toggleDrawer();
    }
    if (this.input.justPressed('KeyM')) {
      this.audio.unlock();
      this.audio.toggleMute();
    }
    if (this.state === 'playing' && (this.input.justPressed('Escape') || this.input.justPressed('KeyP'))) {
      this.setPaused(true);
    } else if (this.state === 'paused' && (this.input.justPressed('Escape') || this.input.justPressed('KeyP'))) {
      this.setPaused(false);
    }
    if (this.state === 'playing' && this.input.justPressed('KeyR')) {
      this.startStage(this.stageIndex);
    }

    // Fixed 60Hz timestep with accumulator
    const step = 1 / 60;
    this._acc += rawDt * this.timeScale;
    let steps = 0;
    while (this._acc >= step && steps < 4) {
      this._fixedUpdate(step);
      this._acc -= step;
      steps++;
    }

    this.renderer.render(this);
    this.ui.syncHUD(this);
    this.input.endFrame();
    requestAnimationFrame((t) => this._loop(t));
  }

  _fixedUpdate(dt) {
    this.time += dt;
    this.input.update(dt);
    this.lighting.update(dt);

    // Scenic live animation on Title / Clear screens!
    if (this.state === 'title') {
      this.env.update(dt, this.time, this.realm);
      this.particles.update(dt, this.camX, this.camY, VIRTUAL_W, VIRTUAL_H);
      this.player.animTimer += dt * 3;
      this.player._updateScarf(dt, this.time);
      // Gentle scenic camera drift + occasional realm shimmer preview
      this.camX = 12 + Math.sin(this.time * 0.25) * 42;
      return;
    }

    if (this.state === 'clear') {
      this.env.update(dt, this.time, this.realm);
      this.particles.update(dt, this.camX, this.camY, VIRTUAL_W, VIRTUAL_H);
      this.fireworkTimer -= dt;
      if (this.fireworkTimer <= 0) {
        this.fireworkTimer = 0.55;
        this.particles.firework(
          this.camX + 60 + Math.random() * (VIRTUAL_W - 120),
          this.camY + 35 + Math.random() * 115
        );
      }
      return;
    }

    if (this.state === 'paused') return;

    // Hitstop freeze frames for punchy combat impact!
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      this._updateShake(dt);
      return;
    }

    this.stageTime += dt;
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.coinComboTimer > 0) {
      this.coinComboTimer -= dt;
      if (this.coinComboTimer <= 0) this.coinCombo = 0;
    }

    // Decay block bump animations
    for (const [k, v] of this.level.bumpOffsets.entries()) {
      const nv = v - dt * 38;
      if (nv <= 0) this.level.bumpOffsets.delete(k);
      else this.level.bumpOffsets.set(k, nv);
    }

    // Moving Platforms
    for (const plat of this.level.platforms) {
      const oldX = plat.x;
      plat.x += plat.dir * plat.speed * dt;
      if (plat.x >= plat.endX) {
        plat.x = plat.endX;
        plat.dir = -1;
      } else if (plat.x <= plat.startX) {
        plat.x = plat.startX;
        plat.dir = 1;
      }
      plat.dx = plat.x - oldX;
    }

    // Update Player
    this.player.update(dt, this);

    // Pit fall check
    if (this.player.y > this.level.rows * TILE_SIZE + 20) {
      this.player.takeDamage(this, true);
      if (this.player.hp > 0) {
        this.player.x = this.respawnPoint.x;
        this.player.y = this.respawnPoint.y;
        this.player.vx = 0;
        this.player.vy = 0;
      }
    }

    // Spike tile check
    const sc = Math.floor(this.player.cx / TILE_SIZE);
    const sr = Math.floor((this.player.y + this.player.h - 2) / TILE_SIZE);
    if (this.getTile(sc, sr) === '^') {
      this.player.takeDamage(this);
    }

    // Springs!
    for (const sp of this.level.springs) {
      if (sp.animTimer > 0) sp.animTimer -= dt;
      if (aabb(this.player.hurtbox, sp) && this.player.vy >= -20) {
        const superBounce = this.player.poundState === 2;
        this.player.poundState = 0;
        this.player.vy = superBounce ? PHYSICS.SPRING_POUND_VEL : PHYSICS.SPRING_VEL;
        this.player.onGround = false;
        this.player.canAirDash = true;
        this.player.squash(0.68, 1.42);
        sp.animTimer = 0.25;
        this.audio.playSpring();
        this.shake(superBounce ? 3.5 : 1.8, 0.1);
        this.particles.ring(sp.x + 8, sp.y + 4, superBounce ? 34 : 20, '#ffcf56', 0.24, 2);
      }
    }

    // Checkpoints
    for (const cp of this.level.checkpoints) {
      if (!cp.active && aabb(this.player.hurtbox, cp)) {
        cp.active = true;
        this.respawnPoint = { x: cp.x, y: cp.y + 6 };
        this.player.hp = this.player.maxHp;
        this.audio.playCheckpoint();
        this.showBanner(this.t('checkpoint'));
        this.particles.burst(cp.x + 6, cp.y + 6, 18, ['#67ffd2', '#ffcf56', '#ffffff'], 35, 120, {
          gravity: 80,
          life: 0.55,
        });
      }
    }

    // Coins (with Volt-Wing Magnetic Pull!)
    for (const c of this.level.coins) {
      if (c.collected) continue;
      if (this.player.power === POWER.VOLT) {
        const dx = this.player.cx - (c.x + 4);
        const dy = this.player.cy - (c.y + 4);
        const d = Math.hypot(dx, dy);
        if (d < 68 && d > 1) {
          c.x += (dx / d) * 190 * dt;
          c.y += (dy / d) * 190 * dt;
        }
      }
      if (aabb(this.player.hurtbox, c)) {
        c.collected = true;
        this.coins++;
        this.coinCombo = Math.min(12, this.coinCombo + 1);
        this.coinComboTimer = 1.4;
        this.audio.playCoin(this.coinCombo);
        this.addScore(50);
        this.particles.burst(c.x + 4, c.y + 4, 6, ['#ffcf56', '#fff9c4'], 25, 75, { gravity: 100, life: 0.24 });
      }
    }

    // Star Relics
    for (const rel of this.level.relics) {
      if (!rel.collected && aabb(this.player.hurtbox, rel)) {
        rel.collected = true;
        this.audio.playRelic();
        this.addScore(1000, rel.x + 7, rel.y, '#5ce8ff');
        this.hitstop = 0.04;
        this.particles.ring(rel.x + 7, rel.y + 7, 38, '#ffcf56', 0.35, 2.5);
        this.particles.burst(rel.x + 7, rel.y + 7, 20, ['#ffcf56', '#5ce8ff', '#ffffff'], 45, 145, {
          gravity: 110,
          life: 0.5,
        });
      }
    }

    // Power-Up Pickups
    for (const pu of this.level.powerups) {
      if (pu.collected) continue;
      pu.vy += 520 * dt;
      pu.y += pu.vy * dt;
      if (this.isSolidRect(pu.x, pu.y, pu.w, pu.h)) {
        pu.y -= pu.vy * dt;
        pu.vy = 0;
      }
      if (aabb(this.player.hurtbox, pu)) {
        pu.collected = true;
        if (pu.kind === 'heart') {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
          this.particles.text(pu.x + 5, pu.y - 4, '+1 HP', '#ff6e91');
        } else {
          this.player.power = pu.kind;
          this.particles.text(
            pu.x + 7,
            pu.y - 6,
            pu.kind === 'flame' ? 'SUNFLAME!' : pu.kind === 'volt' ? 'VOLTWING!' : 'TITANCORE!',
            '#ffcf56'
          );
        }
        this.audio.playPowerUp();
        this.addScore(300);
        this.particles.ring(this.player.cx, this.player.cy, 34, '#ffcf56', 0.3, 2.5);
      }
    }

    // Kickable Bomb Crates
    for (const b of this.level.bombs) {
      b.update(dt, this);
      if (b.alive && !b.lit && aabb(this.player.hurtbox, b)) {
        b.kick(this.player.cx < b.cx ? 1 : -1, this);
      }
    }

    // Enemies & Combat Interactions
    for (const e of this.enemies) {
      e.update(dt, this);
      if (!e.alive) continue;
      if (e.type === 'wisp' && !e.isSolidInRealm(this.realm)) continue;

      if (aabb(this.player.hurtbox, e)) {
        if (e.type === 'beetle' && e.state === 'shell_idle') {
          if (e.kickGrace <= 0) {
            e.kickShell(this.player.cx < e.cx ? 1 : -1, this);
          }
          continue;
        }
        // Stomp check (generous top-half forgiving hitbox!)
        const fallingOnto =
          this.player.vy > 0 && this.player.y + this.player.h - this.player.vy * dt <= e.y + e.h * 0.58;
        if (fallingOnto || this.player.poundState === 2) {
          if (e.onStomped(this, this.player)) {
            this.player.poundState = 0;
            this.player.vy = this.input.jumpHeld ? PHYSICS.BOUNCE_STOMP_HOLD_VEL : PHYSICS.BOUNCE_STOMP_VEL;
            this.player.canAirDash = true;
            this.player.squash(1.25, 0.78);
          }
        } else if (this.player.dashTimer > 0) {
          e.takeHit(this, 'dash', this.player.facing);
          this.hitstop = 0.035;
          this.shake(3, 0.1);
        } else if (!(e.type === 'beetle' && e.kickGrace > 0)) {
          this.player.takeDamage(this);
        }
      }
    }

    // Boss Update
    if (this.boss) this.boss.update(dt, this);

    // Projectiles + Dash-Parry System!
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.update(dt, this);
      if (!pr.alive) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.owner === 'player') {
        for (const e of this.enemies) {
          if (e.alive && aabb(pr, e)) {
            e.takeHit(this, pr.type, Math.sign(pr.vx) || 1);
            pr.alive = false;
            break;
          }
        }
        // Fireballs ignite Bomb Crates!
        for (const b of this.level.bombs) {
          if (b.alive && aabb(pr, b)) {
            b.explode(this);
            pr.alive = false;
            break;
          }
        }
        if (pr.alive && this.boss && this.boss.alive && aabb(pr, this.boss)) {
          this.boss.tryDamage(this, pr.type === 'parried' ? 'parry' : 'fireball');
          pr.alive = false;
        }
      } else {
        // Enemy orb -> Dash or Stomp PARRY!
        const parryBox = {
          x: this.player.x - 4,
          y: this.player.y - 4,
          w: this.player.w + 8,
          h: this.player.h + 8,
        };
        if (this.player.dashTimer > 0 && aabb(parryBox, pr)) {
          pr.owner = 'player';
          pr.type = 'parried';
          pr.vx = -pr.vx * 1.9;
          pr.vy = -pr.vy * 1.9;
          if (Math.hypot(pr.vx, pr.vy) < 220) pr.vx = this.player.facing * 260;
          pr.life = 2.5;
          this.hitstop = 0.055;
          this.shake(4, 0.14);
          this.audio.playParry();
          this.particles.ring(pr.cx, pr.cy, 28, '#ffcf56', 0.25, 2.5);
          this.particles.text(pr.cx, pr.y - 6, 'PARRY!', '#ffcf56');
          this.addScore(250);
        } else if (aabb(this.player.hurtbox, pr)) {
          pr.alive = false;
          this.player.takeDamage(this);
        }
      }
    }

    // Goal Star-Gate Check
    if (this.level.goal && this.level.goal.active && aabb(this.player.hurtbox, this.level.goal)) {
      this.triggerStageClear(false);
    }

    // Smooth Camera with Velocity Look-Ahead!
    const lookAhead = this.player.facing * 28 + this.player.vx * 0.14;
    let targetCamX = this.player.cx + lookAhead - VIRTUAL_W * 0.44;
    let targetCamY = this.player.cy - VIRTUAL_H * 0.56;
    const maxCamX = Math.max(0, this.level.cols * TILE_SIZE - VIRTUAL_W);
    const maxCamY = Math.max(0, this.level.rows * TILE_SIZE - VIRTUAL_H);
    targetCamX = Math.max(0, Math.min(maxCamX, targetCamX));
    targetCamY = Math.max(0, Math.min(maxCamY, targetCamY));

    // Lock camera gracefully in Boss Arena once active
    if (this.boss && this.boss.active && this.boss.alive) {
      targetCamX = Math.max(this.boss.arenaLeft - 14, Math.min(maxCamX, targetCamX));
    }

    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 7.5);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 6.5);

    this._updateShake(dt);
    this.env.update(dt, this.time, this.realm);
    this.particles.update(dt, this.camX, this.camY, VIRTUAL_W, VIRTUAL_H);
  }

  _updateShake(dt) {
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      const mag = this.shakeMag * Math.max(0, this.shakeTimer * 4);
      this.shakeX = (Math.random() - 0.5) * 2 * Math.min(this.shakeMag, mag);
      this.shakeY = (Math.random() - 0.5) * 2 * Math.min(this.shakeMag, mag);
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
      this.shakeMag = 0;
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__CHRONO_HOP__ = new ChronoHopGame();
});
