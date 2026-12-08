/** Frame loop with a clamped delta so a background tab cannot teleport cars. */
export class GameLoop {
  private raf = 0;
  private last = 0;
  private running = false;
  private frame: ((dt: number) => void) | null = null;

  start(frame: (dt: number) => void): void {
    if (this.running) return;
    this.running = true;
    this.frame = frame;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.frame = null;
  }

  private tick = (now: number): void => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.frame?.(dt);
  };
}
