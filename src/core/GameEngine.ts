import { World } from '../ecs/World.js';
import { Component } from '../ecs/Component.js';
import { EventBus, GameEvents } from './EventBus.js';
import { GameTime } from './GameTime.js';
import { PluginSystem } from '../plugins/PluginSystem.js';
import type { LifecycleHook } from '../types/index.js';

/**
 * Central game orchestrator. Owns the ECS World, event bus, time,
 * and plugin system. Coordinates the update loop.
 *
 * Extensibility: plugins register via `engine.plugins.register()`
 * and get full access to all systems.
 */
export class GameEngine {
  readonly events: EventBus;
  readonly time: GameTime;
  readonly world: World;
  readonly plugins: PluginSystem;
  readonly componentRegistry = new Map<string, new (...args: any[]) => Component>();

  private _running = false;
  private _lastTick = 0;
  private _tickRate: number = 60; // updates per second
  private _tickAccumulator = 0;
  private _timerId: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.events = new EventBus();
    this.time = new GameTime();
    this.world = new World();
    this.plugins = new PluginSystem(this);
  }

  get running(): boolean {
    return this._running;
  }

  get tickRate(): number {
    return this._tickRate;
  }

  set tickRate(hz: number) {
    this._tickRate = Math.max(1, hz);
  }

  /** Register a component type so it survives serialization */
  registerComponent(typeName: string, ctor: new (...args: any[]) => Component): void {
    this.componentRegistry.set(typeName, ctor);
  }

  // ── Lifecycle ──

  async init(): Promise<void> {
    await this.runHook('beforeInit');
    this.world.init();
    this._lastTick = Date.now();
    await this.runHook('init');
    await this.runHook('afterInit');
  }

  start(): void {
    if (this._running) return;
    this._running = true;
    this._lastTick = Date.now();
    this._tickAccumulator = 0;
    this.loop();
  }

  stop(): void {
    this._running = false;
    if (this._timerId !== null) {
      clearTimeout(this._timerId);
      this._timerId = null;
    }
  }

  private loop = (): void => {
    if (!this._running) return;
    const now = Date.now();
    const rawDt = now - this._lastTick;
    this._lastTick = now;

    // Fixed time-step with accumulator
    const step = 1000 / this._tickRate;
    this._tickAccumulator += rawDt;
    const maxSteps = 10;
    let steps = 0;

    while (this._tickAccumulator >= step && steps < maxSteps) {
      const gameDt = this.time.advance(step);
      this.events.emit(GameEvents.GAME_TICK, { dt: gameDt, realDt: step });
      this.world.update(gameDt);
      this._tickAccumulator -= step;
      steps++;
    }

    this._timerId = setTimeout(this.loop, 0);
  };

  async destroy(): Promise<void> {
    this.stop();
    this.plugins.unloadAll();
    this.world.destroy();
    this.events.clearAll();
    await this.runHook('afterDestroy');
  }

  // ── Hooks ──

  private hookHandlers = new Map<LifecycleHook, Array<() => void | Promise<void>>>();

  onHook(hook: LifecycleHook, handler: () => void | Promise<void>): void {
    if (!this.hookHandlers.has(hook)) {
      this.hookHandlers.set(hook, []);
    }
    this.hookHandlers.get(hook)!.push(handler);
  }

  private async runHook(hook: LifecycleHook): Promise<void> {
    for (const h of this.hookHandlers.get(hook) ?? []) {
      await h();
    }
  }

  // ── Save/Load ──

  toJSON(): object {
    return {
      time: this.time.toJSON(),
      world: this.world.toJSON(),
    };
  }

  fromJSON(data: any): void {
    this.time.fromJSON(data.time ?? {});
    this.world.fromJSON(data.world ?? {}, this.componentRegistry);
  }
}
