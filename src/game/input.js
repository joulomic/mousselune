const GAME_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyZ',
  'KeyQ',
  'KeyE',
  'KeyC',
  'KeyR',
  'KeyI',
  'KeyO',
  'Space',
  'Escape',
  'Digit1',
  'Digit2',
  'Digit3',
  'Digit4',
  'Digit5',
  'Digit6',
  'Digit7',
  'Digit8',
  'Digit9',
  'ShiftLeft',
  'ShiftRight',
]);

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressed = new Set();
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.clicked = false;
    this.pointerLocked = false;
    this.enabled = false;
    this.lookEnabled = false;
    this.pointerInside = true;
    this.pageFocused = true;
    this.ignoreNextMove = false;

    this.onKeyDown = (event) => {
      if (!this.enabled) return;
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (GAME_KEYS.has(event.code)) event.preventDefault();
      if (!this.keys.has(event.code)) this.justPressed.add(event.code);
      this.keys.add(event.code);
    };
    this.onKeyUp = (event) => {
      this.keys.delete(event.code);
    };
    this.onClear = () => {
      this.clearKeys();
      if (document.hidden) {
        this.pageFocused = false;
        this.syncCursor();
      } else {
        this.pageFocused = true;
        this.resumeLook();
      }
    };
    this.onBlur = () => {
      this.pageFocused = false;
      this.clearKeys();
      this.mouseDX = 0;
      this.mouseDY = 0;
      this.syncCursor();
    };
    this.onFocus = () => {
      this.pageFocused = true;
      this.resumeLook();
    };
    this.onPointerEnter = () => {
      this.pointerInside = true;
      this.resumeLook();
    };
    this.onPointerLeave = (event) => {
      if (this.pointerLocked) return;
      if (event.relatedTarget) return;
      this.pointerInside = false;
      this.mouseDX = 0;
      this.mouseDY = 0;
      this.syncCursor();
    };
    this.onMouseMove = (event) => {
      if (!this.canLook()) return;
      if (this.ignoreNextMove) {
        this.ignoreNextMove = false;
        return;
      }
      this.mouseDX += event.movementX;
      this.mouseDY += event.movementY;
    };
    this.onPointerLock = () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
      this.mouseDX = 0;
      this.mouseDY = 0;
      this.syncCursor();
    };
    this.onCanvasPointerDown = () => {
      const alreadyLooking = this.canLook();
      this.resumeLook();
      this.lockPointer();
      if (alreadyLooking) this.clicked = true;
    };

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('focus', this.onFocus);
    window.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('visibilitychange', this.onClear);
    document.addEventListener('pointerlockchange', this.onPointerLock);
    document.documentElement.addEventListener('mouseenter', this.onPointerEnter);
    document.documentElement.addEventListener('mouseleave', this.onPointerLeave);
    canvas.addEventListener('pointerdown', this.onCanvasPointerDown);
  }

  clearKeys() {
    this.keys.clear();
    this.justPressed.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.clicked = false;
  }

  canLook() {
    return this.enabled && this.lookEnabled && this.pageFocused && (this.pointerLocked || this.pointerInside);
  }

  resumeLook() {
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.ignoreNextMove = true;
    if (this.enabled && this.lookEnabled) this.lockPointer();
    this.syncCursor();
  }

  syncCursor() {
    const hide = this.canLook();
    this.canvas.style.cursor = hide ? 'none' : '';
    document.body.style.cursor = hide ? 'none' : '';
    document.body.classList.toggle('looking', hide);
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    this.lookEnabled = enabled;
    if (!enabled) {
      this.clearKeys();
      if (document.pointerLockElement) document.exitPointerLock();
    } else {
      this.resumeLook();
    }
    this.syncCursor();
  }

  setLookEnabled(enabled) {
    this.lookEnabled = Boolean(enabled) && this.enabled;
    if (!this.lookEnabled) {
      this.mouseDX = 0;
      this.mouseDY = 0;
      if (document.pointerLockElement) document.exitPointerLock();
    } else {
      this.resumeLook();
    }
    this.syncCursor();
  }

  lockPointer() {
    if (!this.enabled || !this.lookEnabled || document.pointerLockElement === this.canvas) return;
    const request = this.canvas.requestPointerLock();
    if (request && typeof request.catch === 'function') request.catch(() => {});
  }

  down(code) {
    return this.keys.has(code);
  }

  pressed(code) {
    return this.justPressed.has(code);
  }

  axis() {
    const left = this.down('ArrowLeft') || this.down('KeyA') || this.down('KeyQ');
    const right = this.down('ArrowRight') || this.down('KeyD');
    const forward = this.down('ArrowUp') || this.down('KeyW') || this.down('KeyZ');
    const back = this.down('ArrowDown') || this.down('KeyS');
    const x = (right ? 1 : 0) - (left ? 1 : 0);
    const z = (back ? 1 : 0) - (forward ? 1 : 0);
    const length = Math.hypot(x, z) || 1;
    return { x: x / length, z: z / length, moving: x !== 0 || z !== 0 };
  }

  consumeMouse() {
    const delta = { x: this.mouseDX, y: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return delta;
  }

  consumeClick() {
    const clicked = this.clicked;
    this.clicked = false;
    return clicked;
  }

  endFrame() {
    this.justPressed.clear();
    this.clicked = false;
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('focus', this.onFocus);
    window.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('visibilitychange', this.onClear);
    document.removeEventListener('pointerlockchange', this.onPointerLock);
    document.documentElement.removeEventListener('mouseenter', this.onPointerEnter);
    document.documentElement.removeEventListener('mouseleave', this.onPointerLeave);
    this.canvas.removeEventListener('pointerdown', this.onCanvasPointerDown);
    this.canvas.style.cursor = '';
    document.body.style.cursor = '';
    document.body.classList.remove('looking');
  }
}
