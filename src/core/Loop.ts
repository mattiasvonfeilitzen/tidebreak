/**
 * Game loop with a fixed simulation step and variable-rate rendering.
 *
 * - `update(dt)` runs at a fixed rate (default 60 Hz) for stable physics.
 *   dt is already scaled by `timeScale` (used by Fokus-läge / slow motion).
 * - `render(alpha, frameDt)` runs once per animation frame.
 * The accumulator is clamped so a long tab-switch cannot cause a spiral of death.
 */
export interface LoopCallbacks {
  update(dt: number): void;
  render(alpha: number, frameDt: number): void;
}

export class Loop {
  readonly step: number;
  timeScale = 1;
  private acc = 0;
  private last = 0;
  private raf = 0;
  private running = false;
  /** Smoothed frames per second, for the debug overlay and auto quality. */
  fps = 60;
  /**
   * Draw at most this many frames a second (0 = every animation frame).
   * Without a cap a 120–144 Hz display makes the GPU do two to three times
   * the work of 60 fps for little visible gain.
   */
  maxFps = 0;
  private lastDraw = 0;

  constructor(
    private cb: LoopCallbacks,
    hz = 60,
    private maxSteps = 5,
  ) {
    this.step = 1 / hz;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const tick = (now: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(tick);
      // Skip this vsync if the cap says it is too early (1 ms slack for timer jitter).
      if (this.maxFps > 0 && now - this.lastDraw < 1000 / this.maxFps - 1) return;
      this.lastDraw = now;
      this.frame(now);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  /** Advance the loop manually (used by tests and by `frame`). Returns number of sim steps run. */
  advance(frameDt: number): number {
    const clamped = Math.min(frameDt, this.step * this.maxSteps);
    this.acc += clamped * this.timeScale;
    let steps = 0;
    while (this.acc >= this.step && steps < this.maxSteps) {
      this.cb.update(this.step);
      this.acc -= this.step;
      steps++;
    }
    if (steps === this.maxSteps) this.acc = 0;
    return steps;
  }

  private frame(now: number): void {
    const frameDt = Math.max(0, (now - this.last) / 1000);
    this.last = now;
    if (frameDt > 0) this.fps += (1 / frameDt - this.fps) * 0.05;
    this.advance(frameDt);
    this.cb.render(this.acc / this.step, frameDt);
  }
}
