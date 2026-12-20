// input.js — keyboard and mouse, translated into pilot intentions.
// One job: own the listeners; the game reads plain numbers and key taps.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.taps = [];
    this.mouseSteer = false;
    this.mouseX = 0; this.mouseY = 0;
    this.wheelThrottle = 0;
    this.clicked = null;
    addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.taps.push(e.code);
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.clicked = {
        x: (e.clientX - r.left) / r.width * canvas.width,
        y: (e.clientY - r.top) / r.height * canvas.height,
      };
      this.mouseSteer = true;
      this.setMouse(e, canvas);
    });
    addEventListener('pointerup', () => { this.mouseSteer = false; });
    canvas.addEventListener('pointermove', (e) => this.setMouse(e, canvas));
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.wheelThrottle += e.deltaY < 0 ? 0.06 : -0.06;
    }, { passive: false });
  }

  setMouse(e, canvas) {
    const r = canvas.getBoundingClientRect();
    this.mouseX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    this.mouseY = ((e.clientY - r.top) / r.height - 0.5) * 2;
  }

  down(...codes) { return codes.some((c) => this.keys.has(c)); }

  takeTaps() { const t = this.taps; this.taps = []; return t; }
  takeClick() { const c = this.clicked; this.clicked = null; return c; }

  // The four control axes, keyboard first, held mouse as a gentle stick.
  controls() {
    let pitch = 0, roll = 0, yaw = 0, throttleDelta = 0;
    if (this.down('ArrowUp')) pitch += 1;
    if (this.down('ArrowDown')) pitch -= 1;
    if (this.down('ArrowLeft', 'KeyA')) roll -= 1;
    if (this.down('ArrowRight', 'KeyD')) roll += 1;
    if (this.down('KeyQ')) yaw -= 1;
    if (this.down('KeyE')) yaw += 1;
    if (this.down('KeyW', 'ShiftLeft', 'ShiftRight')) throttleDelta += 1;
    if (this.down('KeyS', 'ControlLeft', 'ControlRight')) throttleDelta -= 1;
    if (this.mouseSteer) {
      roll += Math.max(-1, Math.min(1, this.mouseX * 1.4));
      pitch += Math.max(-1, Math.min(1, -this.mouseY * 1.2));
    }
    if (this.wheelThrottle !== 0) {
      throttleDelta += Math.sign(this.wheelThrottle) * 2.2;
      this.wheelThrottle *= 0.6;
      if (Math.abs(this.wheelThrottle) < 0.004) this.wheelThrottle = 0;
    }
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    return {
      pitch: clamp(pitch), roll: clamp(roll), yaw: clamp(yaw),
      throttleDelta, brake: this.down('KeyB', 'Space'),
    };
  }
}
