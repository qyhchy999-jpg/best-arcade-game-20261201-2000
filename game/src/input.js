// Keyboard and pointer input, translated into one small state object the
// game loop reads: where the lantern should go, and which buttons were
// pressed this frame.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.pointerX = null; // world coordinates of the pointer, or null
    this.pointerY = null;
    this.pointerActive = false;
    this.keys = new Set();
    this.pressed = new Set(); // keys pressed since the last consume()
    this.clicked = false; // pointer pressed since the last consume()

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.keys.add(event.key.toLowerCase());
      this.pressed.add(event.key.toLowerCase());
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(event.key.toLowerCase())) {
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointerActive = true;
      this.pointerX = event.clientX - rect.left;
      this.pointerY = event.clientY - rect.top;
    });
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointerActive = true;
      this.pointerX = event.clientX - rect.left;
      this.pointerY = event.clientY - rect.top;
      this.clicked = true;
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });
  }

  // Was this key pressed since the last consume? Clears on read.
  wasPressed(key) {
    const hit = this.pressed.has(key.toLowerCase());
    if (hit) this.pressed.delete(key.toLowerCase());
    return hit;
  }

  wasClicked() {
    const hit = this.clicked;
    this.clicked = false;
    return hit;
  }

  // Movement axes from arrow keys / WASD, each in [-1, 1].
  axes() {
    let x = 0;
    let y = 0;
    if (this.keys.has('arrowleft') || this.keys.has('a')) x -= 1;
    if (this.keys.has('arrowright') || this.keys.has('d')) x += 1;
    if (this.keys.has('arrowup') || this.keys.has('w')) y -= 1;
    if (this.keys.has('arrowdown') || this.keys.has('s')) y += 1;
    return { x, y };
  }

  clearPresses() {
    this.pressed.clear();
    this.clicked = false;
  }
}
