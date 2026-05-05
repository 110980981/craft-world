import { Component } from '../ecs/Component.js';
import type { GameDuration } from '../types/index.js';

/**
 * Crafting: an entity capable of processing recipes.
 * Works with crafting queue — items are consumed at start,
 * results are produced after duration.
 */
export class Crafting extends Component {
  static readonly type = 'Crafting';

  /** Currently queued recipes */
  queue: CraftingJob[] = [];
  /** Max concurrent jobs */
  maxQueue: number = 1;

  constructor(maxQueue: number = 1) {
    super();
    this.maxQueue = maxQueue;
  }

  canEnqueue(): boolean {
    return this.queue.length < this.maxQueue;
  }

  enqueue(recipeId: string, duration: GameDuration): boolean {
    if (!this.canEnqueue()) return false;
    this.queue.push({ recipeId, remaining: duration, total: duration, progress: 0 });
    return true;
  }

  /** Process the current job. Returns the completed job or null. */
  tick(dt: number): CraftingJob | null {
    if (this.queue.length === 0) return null;
    const job = this.queue[0];
    job.remaining -= dt;
    job.progress = 1 - (job.remaining / job.total);
    if (job.remaining <= 0) {
      this.queue.shift();
      return job;
    }
    return null;
  }

  clear(): void {
    this.queue = [];
  }

  toJSON(): object {
    return {
      maxQueue: this.maxQueue,
      queue: this.queue.map(j => ({ ...j })),
    };
  }

  fromJSON(data: any): void {
    this.maxQueue = data.maxQueue ?? 1;
    this.queue = data.queue ?? [];
  }
}

export interface CraftingJob {
  recipeId: string;
  remaining: GameDuration;
  total: GameDuration;
  progress: number;
}
