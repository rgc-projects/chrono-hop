import { I18N, POWER, POWER_META, REALM, VIRTUAL_W, VIRTUAL_H } from './config.js';
import { STAGE_META } from './levels.js';

export class UIController {
  constructor(game) {
    this.game = game;
    this.overlays = {
      title: document.getElementById('overlay-title'),
      stages: document.getElementById('overlay-stages'),
      howto: document.getElementById('overlay-howto'),
      pause: document.getElementById('overlay-pause'),
      clear: document.getElementById('overlay-clear'),
    };
    this.drawer = document.getElementById('showcase-drawer');
    this.scanlines = document.getElementById('scanline-overlay');
    this.metricsEl = document.getElementById('lab-metrics');

    // Crisp Native-DPI HUD elements
    this.hud = {
      layer: document.getElementById('hud-layer'),
      hearts: document.getElementById('hud-hearts'),
      realm: document.getElementById('hud-realm'),
      power: document.getElementById('hud-power'),
      coinVal: document.getElementById('hud-coin-val'),
      relics: document.getElementById('hud-relics'),
      score: document.getElementById('hud-score'),
      stage: document.getElementById('hud-stage'),
      banner: document.getElementById('hud-banner'),
      sign: document.getElementById('hud-sign'),
      signText: document.getElementById('hud-sign-text'),
      boss: document.getElementById('hud-boss'),
      bossName: document.getElementById('hud-boss-name'),
      bossFill: document.getElementById('hud-boss-fill'),
    };
    this._hudCache = {};

    this._bindEvents();
    this.renderStageCards();
    this.applyLanguage();
  }

  _bindEvents() {
    const g = this.game;

    document.getElementById('btn-start').addEventListener('click', () => {
      g.audio.unlock();
      g.startStage(0);
    });
    document.getElementById('btn-stages').addEventListener('click', () => {
      g.audio.unlock();
      this.showOverlay('stages');
    });
    document.getElementById('btn-stages-back').addEventListener('click', () => {
      this.showOverlay(g.state === 'paused' ? 'pause' : 'title');
    });
    document.getElementById('btn-howto').addEventListener('click', () => {
      g.audio.unlock();
      this.showOverlay('howto');
    });
    document.getElementById('btn-howto-back').addEventListener('click', () => {
      this.showOverlay('title');
    });

    document.getElementById('btn-resume').addEventListener('click', () => g.setPaused(false));
    document.getElementById('btn-restart').addEventListener('click', () => g.startStage(g.stageIndex));
    document.getElementById('btn-pause-stages').addEventListener('click', () => this.showOverlay('stages'));
    document.getElementById('btn-to-title').addEventListener('click', () => g.returnToTitle());

    document.getElementById('btn-next-stage').addEventListener('click', () => {
      const next = (g.stageIndex + 1) % STAGE_META.length;
      g.startStage(next);
    });
    document.getElementById('btn-replay-stage').addEventListener('click', () => g.startStage(g.stageIndex));
    document.getElementById('btn-clear-title').addEventListener('click', () => g.returnToTitle());

    // Top quick pills
    const btnAudio = document.getElementById('btn-audio');
    btnAudio.addEventListener('click', () => {
      g.audio.unlock();
      const on = g.audio.toggleMute();
      btnAudio.innerHTML = `${on ? '🔊' : '🔇'} <span data-i18n="sound">${g.t('sound')}</span>`;
    });

    document.getElementById('btn-lang').addEventListener('click', () => {
      g.lang = g.lang === 'zh' ? 'en' : 'zh';
      this.applyLanguage();
      this.renderStageCards();
    });

    const btnCrt = document.getElementById('btn-crt');
    btnCrt.addEventListener('click', () => {
      const active = this.scanlines.classList.toggle('hidden');
      btnCrt.classList.toggle('active', !active);
    });

    document.getElementById('btn-showcase').addEventListener('click', () => this.toggleDrawer());
    document.getElementById('btn-drawer-close').addEventListener('click', () => this.toggleDrawer(false));

    // Showcase Lab Power-Up Switchers
    document.querySelectorAll('[data-power]').forEach((btn) => {
      btn.addEventListener('click', () => {
        g.audio.unlock();
        if (g.state === 'title') g.startStage(0);
        const p = btn.getAttribute('data-power');
        g.player.power = POWER[p.toUpperCase()] || POWER.BASE;
        g.audio.playPowerUp();
        g.particles.ring(g.player.cx, g.player.cy, 28, '#ffcf56', 0.28, 2);
      });
    });

    // Showcase Lab Stage Warps
    document.querySelectorAll('[data-warp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        g.audio.unlock();
        g.startStage(Number(btn.getAttribute('data-warp')));
      });
    });

    // Engine toggles
    document.getElementById('chk-slowmo').addEventListener('change', (e) => {
      g.timeScale = e.target.checked ? 0.5 : 1.0;
    });
    document.getElementById('chk-hitboxes').addEventListener('change', (e) => {
      g.showHitboxes = e.target.checked;
    });
    document.getElementById('chk-lights').addEventListener('change', (e) => {
      g.lighting.enabled = e.target.checked;
    });
    document.getElementById('chk-godmode').addEventListener('change', (e) => {
      g.godMode = e.target.checked;
    });
  }

  toggleDrawer(force) {
    const show = force !== undefined ? force : this.drawer.classList.contains('hidden');
    this.drawer.classList.toggle('hidden', !show);
    document.getElementById('btn-showcase').classList.toggle('active', show);
  }

  showOverlay(name) {
    for (const [k, el] of Object.entries(this.overlays)) {
      el.classList.toggle('hidden', k !== name);
    }
  }

  hideAllOverlays() {
    for (const el of Object.values(this.overlays)) el.classList.add('hidden');
  }

  renderStageCards() {
    const grid = document.getElementById('stage-grid');
    grid.innerHTML = '';
    const zh = this.game.lang === 'zh';
    for (const st of STAGE_META) {
      const bestRelics = this.game.bestRelics[st.id] || 0;
      const stars = '★'.repeat(bestRelics) + '☆'.repeat(3 - bestRelics);
      const card = document.createElement('button');
      card.className = 'stage-card';
      card.innerHTML = `
        <div class="sc-top"><span>STAGE ${st.code}</span><span style="color:#ffcf56">${stars}</span></div>
        <div class="sc-name">${zh ? st.nameCn : st.nameEn}</div>
        <div class="sc-desc">${zh ? st.descCn : st.descEn}</div>
      `;
      card.addEventListener('click', () => {
        this.game.audio.unlock();
        this.game.startStage(st.id);
      });
      grid.appendChild(card);
    }
  }

  showStageClear(isFinalBoss) {
    const g = this.game;
    const badge = document.getElementById('clear-badge');
    const title = document.getElementById('clear-title');
    const stats = document.getElementById('clear-stats');
    const nextBtn = document.getElementById('btn-next-stage');

    badge.textContent = isFinalBoss ? 'GRAND FINALE VICTORY!' : `STAGE ${g.level.meta.code} CLEAR!`;
    title.textContent = isFinalBoss ? g.t('grandVictory') : g.t('stageClear');
    nextBtn.style.display = isFinalBoss ? 'none' : '';

    const relFound = g.level.relics.filter((r) => r.collected).length;
    stats.innerHTML = `
      <div>${g.t('score')}: <span class="stat-val">${g.score}</span></div>
      <div>${g.t('coins')}: <span class="stat-val">${g.coins}</span></div>
      <div>${g.t('relics')}: <span class="stat-val">${'★'.repeat(relFound)}${'☆'.repeat(3 - relFound)}</span></div>
      <div>${g.t('time')}: <span class="stat-val">${g.stageTime.toFixed(1)}s</span></div>
    `;
    this.renderStageCards();
    this.showOverlay('clear');
  }

  applyLanguage() {
    const dict = I18N[this.game.lang] || I18N.zh;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
  }

  updateMetrics(fps, lights, particles) {
    if (!this.drawer.classList.contains('hidden')) {
      this.metricsEl.textContent = `FPS: ${fps} · Lights: ${lights} · Particles: ${particles}`;
    }
  }

  syncHUD(game) {
    const showHud = game.state === 'playing' || game.state === 'paused';
    this.hud.layer.classList.toggle('hidden', !showHud);
    if (!showHud) return;

    const { player, realm, level } = game;
    const cache = this._hudCache;

    // Hearts
    const hpKey = `${player.hp}/${player.maxHp}`;
    if (cache.hpKey !== hpKey) {
      cache.hpKey = hpKey;
      let html = '';
      for (let i = 0; i < player.maxHp; i++) {
        html += i < player.hp
          ? '<span class="hud-heart-full">♥</span>'
          : '<span class="hud-heart-empty">♥</span>';
      }
      this.hud.hearts.innerHTML = html;
    }

    // Realm pill
    const isMoon = realm === REALM.MOON;
    const realmText = isMoon ? game.t('moonRealm') : game.t('sunRealm');
    if (cache.realmKey !== `${realm}:${realmText}`) {
      cache.realmKey = `${realm}:${realmText}`;
      this.hud.realm.textContent = realmText;
      this.hud.realm.className = `hud-realm ${isMoon ? 'moon' : 'sun'}`;
    }

    // Power-up badge
    const pm = POWER_META[player.power];
    const powerLabel = `${pm.icon} ${game.lang === 'zh' ? pm.cn : pm.en}`;
    if (cache.powerLabel !== powerLabel) {
      cache.powerLabel = powerLabel;
      this.hud.power.textContent = powerLabel;
      this.hud.power.style.color = pm.color;
    }

    // Coins
    const coinStr = String(game.coins).padStart(2, '0');
    if (cache.coinStr !== coinStr) {
      cache.coinStr = coinStr;
      this.hud.coinVal.textContent = coinStr;
    }

    // Star Relics
    const relFound = level.relics.filter((r) => r.collected).length;
    if (cache.relFound !== relFound) {
      cache.relFound = relFound;
      let html = '';
      for (let i = 0; i < 3; i++) {
        html += i < relFound ? '<span>★</span>' : '<span class="dim">★</span>';
      }
      this.hud.relics.innerHTML = html;
    }

    // Score
    const scoreStr = String(game.score).padStart(6, '0');
    if (cache.scoreStr !== scoreStr) {
      cache.scoreStr = scoreStr;
      this.hud.score.textContent = scoreStr;
    }

    // Stage Badge
    const stageStr = game.lang === 'zh'
      ? `${level.meta.code} ${level.meta.nameCn}`
      : `${level.meta.code} ${level.meta.nameEn}`;
    if (cache.stageStr !== stageStr) {
      cache.stageStr = stageStr;
      this.hud.stage.textContent = stageStr;
    }

    // Checkpoint / Boss Intro Banner
    if (game.bannerTimer > 0) {
      this.hud.banner.classList.remove('hidden');
      if (cache.bannerText !== game.bannerText) {
        cache.bannerText = game.bannerText;
        this.hud.banner.textContent = game.bannerText;
      }
      this.hud.banner.style.opacity = String(Math.min(1, game.bannerTimer * 2));
    } else {
      this.hud.banner.classList.add('hidden');
    }

    // Boss HP Bar
    const showBoss = !!(game.boss && game.boss.alive && game.boss.active);
    this.hud.boss.classList.toggle('hidden', !showBoss);
    if (showBoss) {
      const bName = game.t('bossName');
      if (cache.bName !== bName) {
        cache.bName = bName;
        this.hud.bossName.textContent = bName;
      }
      const pct = Math.max(0, Math.min(100, (game.boss.hp / game.boss.maxHp) * 100));
      this.hud.bossFill.style.width = `${pct}%`;
      this.hud.bossFill.classList.toggle('phase3', game.boss.phase === 3);
    }

    // Nearby In-World Signpost Tooltip (Crisp Native-DPI Speech Bubble!)
    const camX = game.camX + game.shakeX;
    const camY = game.camY + game.shakeY;
    let activeSign = null;
    for (const s of level.signs) {
      if (Math.hypot(player.cx - (s.x + 7), player.cy - (s.y + 8)) < 48) {
        activeSign = s;
        break;
      }
    }
    if (activeSign) {
      const text = game.lang === 'zh' ? activeSign.cn : activeSign.en;
      if (cache.signText !== text) {
        cache.signText = text;
        this.hud.signText.textContent = text;
      }
      const rawLeftPct = ((activeSign.x + 7 - camX) / VIRTUAL_W) * 100;
      const clampedLeftPct = Math.max(18, Math.min(82, rawLeftPct));
      const topPct = Math.max(19, ((activeSign.y - 12 - camY) / VIRTUAL_H) * 100);
      this.hud.sign.style.left = `${clampedLeftPct.toFixed(2)}%`;
      this.hud.sign.style.top = `${topPct.toFixed(2)}%`;
      this.hud.sign.classList.remove('hidden');
    } else {
      this.hud.sign.classList.add('hidden');
    }
  }
}
