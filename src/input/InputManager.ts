import { clamp } from '../utils/MathUtils';

export interface DriveControls {
  throttle: number;
  brake: number;
  steer: number;
  handbrake: boolean;
}

export type InputAction = 'pause' | 'camera' | 'reset' | 'mute';

const EMPTY: DriveControls = { throttle: 0, brake: 0, steer: 0, handbrake: false };

/**
 * Merges keyboard, gamepad and touch input into one normalized control state.
 * Discrete actions (pause / camera / reset) are emitted as events.
 */
export class InputManager {
  private keys = new Set<string>();
  private touch = {
    left: false,
    right: false,
    throttle: false,
    brake: false,
    handbrake: false,
  };
  private actionListeners = new Map<InputAction, Set<() => void>>();
  private enabled = true;
  private attached = false;
  private gamepadIndex: number | null = null;
  private previousButtons: boolean[] = [];

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (event.repeat) {
      if (this.shouldPrevent(event.code)) event.preventDefault();
      return;
    }
    if (this.shouldPrevent(event.code)) event.preventDefault();
    this.keys.add(event.code);

    if (!this.enabled) return;
    if (event.code === 'Escape' || event.code === 'KeyP') this.emit('pause');
    if (event.code === 'KeyC') this.emit('camera');
    if (event.code === 'KeyR') this.emit('reset');
    if (event.code === 'KeyM') this.emit('mute');
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
    if (this.shouldPrevent(event.code)) event.preventDefault();
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.touch = { left: false, right: false, throttle: false, brake: false, handbrake: false };
  };

  private shouldPrevent(code: string): boolean {
    return [
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Space',
      'Tab',
    ].includes(code);
  }

  attach(): void {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp, { passive: false });
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('gamepadconnected', this.handleGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.handleGamepadDisconnected);
  }

  detach(): void {
    if (!this.attached) return;
    this.attached = false;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('gamepadconnected', this.handleGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.handleGamepadDisconnected);
  }

  private handleGamepadConnected = (event: Event): void => {
    const gamepadEvent = event as GamepadEvent;
    this.gamepadIndex = gamepadEvent.gamepad.index;
  };

  private handleGamepadDisconnected = (event: Event): void => {
    const gamepadEvent = event as GamepadEvent;
    if (this.gamepadIndex === gamepadEvent.gamepad.index) this.gamepadIndex = null;
  };

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.handleBlur();
  }

  onAction(action: InputAction, handler: () => void): () => void {
    let set = this.actionListeners.get(action);
    if (!set) {
      set = new Set();
      this.actionListeners.set(action, set);
    }
    set.add(handler);
    return () => set?.delete(handler);
  }

  private emit(action: InputAction): void {
    const set = this.actionListeners.get(action);
    if (!set) return;
    for (const handler of set) handler();
  }

  setTouch(control: keyof typeof this.touch, active: boolean): void {
    this.touch[control] = active;
  }

  clearTouch(): void {
    this.touch = { left: false, right: false, throttle: false, brake: false, handbrake: false };
  }

  private getGamepad(): Gamepad | null {
    if (this.gamepadIndex === null && typeof navigator.getGamepads === 'function') {
      const pads = Array.from(navigator.getGamepads()).filter((p): p is Gamepad => p !== null);
      if (pads.length > 0) this.gamepadIndex = pads[0].index;
    }
    if (this.gamepadIndex === null || typeof navigator.getGamepads !== 'function') return null;
    return navigator.getGamepads()[this.gamepadIndex] ?? null;
  }

  /** Polls the gamepad and emits action edges. Call once per frame. */
  update(): void {
    const pad = this.getGamepad();
    if (!pad) return;

    const pressed = pad.buttons.map((button) => button.pressed || button.value > 0.5);
    const edges: Array<[number, InputAction]> = [
      [9, 'pause'],
      [2, 'camera'],
      [3, 'reset'],
      [8, 'mute'],
    ];
    for (const [index, action] of edges) {
      if (pressed[index] && !this.previousButtons[index]) this.emit(action);
    }
    this.previousButtons = pressed;
  }

  get controls(): DriveControls {
    if (!this.enabled) return { ...EMPTY };

    const forward = this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.touch.throttle;
    const backward = this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.touch.brake;
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.touch.left;
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.touch.right;
    const handbrake = this.keys.has('Space') || this.touch.handbrake;

    let steer = (right ? 1 : 0) - (left ? 1 : 0);
    let throttle = forward ? 1 : 0;
    let brake = backward ? 1 : 0;
    let padHandbrake = false;

    const pad = this.getGamepad();
    if (pad) {
      const axis = pad.axes[0] ?? 0;
      if (Math.abs(axis) > 0.12) steer += axis;
      const rt = pad.buttons[7]?.value ?? 0;
      const lt = pad.buttons[6]?.value ?? 0;
      throttle = Math.max(throttle, rt);
      brake = Math.max(brake, lt);
      padHandbrake = pad.buttons[0]?.pressed ?? false;
      // Fallback for pads that expose triggers as digital buttons.
      if (pad.buttons[7]?.pressed) throttle = 1;
      if (pad.buttons[6]?.pressed) brake = 1;
    }

    return {
      throttle: clamp(throttle, 0, 1),
      brake: clamp(brake, 0, 1),
      steer: clamp(steer, -1, 1),
      handbrake: handbrake || padHandbrake,
    };
  }

  get connectedGamepad(): boolean {
    return this.getGamepad() !== null;
  }
}
