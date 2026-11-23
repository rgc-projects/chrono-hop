export class InputManager {
  constructor() {
    this.keys = new Set();
    this.prevKeys = new Set();
    this.jumpBufferTimer = 0;
    this.phaseBufferTimer = 0;
    this.dashBufferTimer = 0;
    this.downBufferTimer = 0;
    this.anyKeyPressed = false;

    this._onKeyDown = (e) => {
      const code = e.code;
      if (
        code === 'Space' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Tab'
      ) {
        e.preventDefault();
      }
      if (!this.keys.has(code)) {
        this.anyKeyPressed = true;
        if (this._isJumpCode(code)) this.jumpBufferTimer = 0.13;
        if (this._isPhaseCode(code)) this.phaseBufferTimer = 0.13;
        if (this._isDashCode(code)) this.dashBufferTimer = 0.13;
        if (this._isDownCode(code)) this.downBufferTimer = 0.12;
      }
      this.keys.add(code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onBlur = () => {
      this.keys.clear();
    };

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  _isJumpCode(c) {
    return c === 'Space' || c === 'KeyW' || c === 'ArrowUp' || c === 'KeyZ';
  }
  _isPhaseCode(c) {
    return c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyE' || c === 'KeyK' || c === 'KeyC';
  }
  _isDashCode(c) {
    return c === 'KeyX' || c === 'KeyJ' || c === 'Enter';
  }
  _isDownCode(c) {
    return c === 'KeyS' || c === 'ArrowDown';
  }

  update(dt) {
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    if (this.phaseBufferTimer > 0) this.phaseBufferTimer = Math.max(0, this.phaseBufferTimer - dt);
    if (this.dashBufferTimer > 0) this.dashBufferTimer = Math.max(0, this.dashBufferTimer - dt);
    if (this.downBufferTimer > 0) this.downBufferTimer = Math.max(0, this.downBufferTimer - dt);
    this._pollGamepad();
  }

  endFrame() {
    this.prevKeys = new Set(this.keys);
    this.anyKeyPressed = false;
  }

  _pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads[0];
    if (!gp) return;
    const setVirtual = (code, active, bufName) => {
      if (active) {
        if (!this.keys.has(code) && bufName) this[bufName] = 0.13;
        this.keys.add(code);
      } else {
        this.keys.delete(code);
      }
    };
    setVirtual('GP_LEFT', gp.axes[0] < -0.35 || gp.buttons[14]?.pressed);
    setVirtual('GP_RIGHT', gp.axes[0] > 0.35 || gp.buttons[15]?.pressed);
    setVirtual('GP_DOWN', gp.axes[1] > 0.45 || gp.buttons[13]?.pressed, 'downBufferTimer');
    setVirtual('GP_UP', gp.axes[1] < -0.45 || gp.buttons[12]?.pressed);
    setVirtual('GP_JUMP', gp.buttons[0]?.pressed, 'jumpBufferTimer');
    setVirtual('GP_DASH', gp.buttons[2]?.pressed || gp.buttons[1]?.pressed, 'dashBufferTimer');
    setVirtual('GP_PHASE', gp.buttons[4]?.pressed || gp.buttons[5]?.pressed || gp.buttons[3]?.pressed, 'phaseBufferTimer');
  }

  isDown(code) {
    return this.keys.has(code);
  }

  justPressed(code) {
    return this.keys.has(code) && !this.prevKeys.has(code);
  }

  get moveX() {
    const l = this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.keys.has('GP_LEFT') ? 1 : 0;
    const r = this.keys.has('ArrowRight') || this.keys.has('KeyD') || this.keys.has('GP_RIGHT') ? 1 : 0;
    return r - l;
  }

  get moveY() {
    const u = this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.keys.has('GP_UP') ? 1 : 0;
    const d = this.keys.has('ArrowDown') || this.keys.has('KeyS') || this.keys.has('GP_DOWN') ? 1 : 0;
    return d - u;
  }

  get jumpHeld() {
    return (
      this.keys.has('Space') ||
      this.keys.has('KeyW') ||
      this.keys.has('ArrowUp') ||
      this.keys.has('KeyZ') ||
      this.keys.has('GP_JUMP')
    );
  }

  get downHeld() {
    return this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.keys.has('GP_DOWN');
  }

  consumeJump() {
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = 0;
      return true;
    }
    return false;
  }

  consumePhase() {
    if (this.phaseBufferTimer > 0) {
      this.phaseBufferTimer = 0;
      return true;
    }
    return false;
  }

  consumeDash() {
    if (this.dashBufferTimer > 0) {
      this.dashBufferTimer = 0;
      return true;
    }
    return false;
  }

  consumeDown() {
    if (this.downBufferTimer > 0) {
      this.downBufferTimer = 0;
      return true;
    }
    return false;
  }
}
