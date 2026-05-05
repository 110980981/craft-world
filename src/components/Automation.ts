import { Component } from '../ecs/Component.js';
import type { ResourceAmount } from '../types/index.js';

/**
 * Automation: marks an entity that can auto-collect or auto-process
 * resources within a range. The core of the automation layer.
 */
export class Automation extends Component {
  static readonly type = 'Automation';

  /** Collection/processing range in game units */
  range: number = 10;
  /** Resources collected per operation */
  rate: ResourceAmount = 1;
  /** Cooldown between auto-ops (in-game seconds) */
  interval: number = 1;
  /** Cooldown remaining */
  cooldown: number = 0;
  /** Filter: only collect/process these resource types (empty = any) */
  resourceFilter: string[] = [];

  constructor(
    range: number = 10,
    rate: ResourceAmount = 1,
    interval: number = 1,
  ) {
    super();
    this.range = range;
    this.rate = rate;
    this.interval = interval;
  }

  tick(dt: number): boolean {
    this.cooldown -= dt;
    if (this.cooldown <= 0) {
      this.cooldown = this.interval;
      return true; // ready to act
    }
    return false;
  }

  toJSON(): object {
    return {
      range: this.range,
      rate: this.rate,
      interval: this.interval,
      cooldown: this.cooldown,
      resourceFilter: [...this.resourceFilter],
    };
  }

  fromJSON(data: any): void {
    this.range = data.range ?? 10;
    this.rate = data.rate ?? 1;
    this.interval = data.interval ?? 1;
    this.cooldown = data.cooldown ?? 0;
    this.resourceFilter = data.resourceFilter ?? [];
  }
}
