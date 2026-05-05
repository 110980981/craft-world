import type { GameDuration } from '../types/index.js';

/**
 * Manages in-game time. Supports variable speed (pause, fast-forward)
 * so the engine can support both real-time and time-step simulation.
 */
export class GameTime {
  /** Accumulated in-game seconds */
  private _elapsed: GameDuration = 0;
  /** Real ms per in-game second (1000 = real-time) */
  private _timeScale: number = 1000;
  private _paused: boolean = false;
  private _lastRealTime: number = 0;

  get elapsed(): GameDuration {
    return this._elapsed;
  }

  get timeScale(): number {
    return this._timeScale;
  }

  get paused(): boolean {
    return this._paused;
  }

  set timeScale(scale: number) {
    this._timeScale = Math.max(0, scale);
  }

  togglePause(): void {
    this._paused = !this._paused;
  }

  /** Advance time by a delta. Returns the in-game seconds advanced. */
  advance(dtMs: number): GameDuration {
    if (this._paused) return 0;
    const scaled = (dtMs / this._timeScale);
    this._elapsed += scaled;
    return scaled;
  }

  /** Directly add time (for save/load or time-skip cheats) */
  add(seconds: GameDuration): void {
    this._elapsed += seconds;
  }

  reset(): void {
    this._elapsed = 0;
    this._paused = false;
  }

  toJSON(): object {
    return { elapsed: this._elapsed, timeScale: this._timeScale, paused: this._paused };
  }

  fromJSON(data: any): void {
    this._elapsed = data.elapsed ?? 0;
    this._timeScale = data.timeScale ?? 1000;
    this._paused = data.paused ?? false;
  }
}
