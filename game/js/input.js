class DuelInput {
  constructor(onMenu, onStart) {
    this.keys = new Set();
    this.buffer = [new Map(), new Map()];
    this.controls = [
      { KeyA: 'left', KeyD: 'right', KeyW: 'jump', KeyS: 'block', KeyF: 'light', KeyG: 'heavy', KeyH: 'special' },
      { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'block', Numpad1: 'light', Numpad2: 'heavy', Numpad3: 'special', Digit1: 'light', Digit2: 'heavy', Digit3: 'special' },
    ];
    window.addEventListener('keydown', e => {
      if (e.metaKey || e.altKey || e.ctrlKey) return;
      if (document.querySelector('dialog[open]')) return;
      if (e.code === 'Escape' || e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        if (!e.repeat) (e.code === 'Escape' ? onMenu : onStart)();
        return;
      }
      this.controls.forEach((map, player) => {
        const action = map[e.code];
        if (!action) return;
        e.preventDefault();
        if (!this.keys.has(e.code) && !e.repeat) this.buffer[player].set(action, 7);
        this.keys.add(e.code);
      });
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.clear());
  }
  held(player, action) { return Object.keys(this.controls[player]).some(k => this.controls[player][k] === action && this.keys.has(k)); }
  take(player, action) { return this.buffer[player].delete(action); }
  tick() {
    for (const commands of this.buffer) for (const [action, frames] of commands) {
      if (frames <= 1) commands.delete(action);
      else commands.set(action, frames - 1);
    }
  }
  clear() { this.keys.clear(); this.buffer.forEach(queue => queue.clear()); }
}
