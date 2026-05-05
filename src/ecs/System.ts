import type { World } from './World.js';

/**
 * System: contains the logic that operates on entities.
 * Override `update(dt)` to process entities each tick.
 * Systems filter entities by required components in `init()`.
 *
 * To add new behaviour: create a new System, register it in the World.
 * No existing system needs to change.
 */
export abstract class System {
  /** World reference — set when registered */
  public world!: World;
  /** Execution priority (lower = runs first) */
  priority: number = 100;
  /** Can be toggled off at runtime */
  enabled: boolean = true;

  /** Called once when the system is registered in a world */
  init?(): void;

  /** Called every tick with delta-time in game-seconds */
  abstract update(dt: number): void;

  /** Cleanup when the world is destroyed */
  destroy?(): void;
}
