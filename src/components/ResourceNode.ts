import { Component } from '../ecs/Component.js';
import type { ResourceAmount } from '../types/index.js';

/**
 * ResourceNode: a collectable resource in the world.
 * Has a resource type ID, remaining amount, and regen rate.
 */
export class ResourceNode extends Component {
  static readonly type = 'ResourceNode';

  resourceId: string = '';
  amount: ResourceAmount = 0;
  maxAmount: ResourceAmount = 0;
  /** Amount regenerated per in-game second */
  regenRate: ResourceAmount = 0;
  /** Is this node infinite? */
  infinite: boolean = false;

  constructor(
    resourceId: string = '',
    amount: ResourceAmount = 0,
    maxAmount?: ResourceAmount,
    regenRate: ResourceAmount = 0,
    infinite: boolean = false,
  ) {
    super();
    this.resourceId = resourceId;
    this.amount = amount;
    this.maxAmount = maxAmount ?? amount;
    this.regenRate = regenRate;
    this.infinite = infinite;
  }

  collect(amount: ResourceAmount): ResourceAmount {
    const actual = Math.min(amount, this.amount);
    if (!this.infinite) {
      this.amount -= actual;
    }
    return actual;
  }

  regen(dt: number): void {
    if (this.regenRate <= 0 || this.amount >= this.maxAmount) return;
    this.amount = Math.min(this.maxAmount, this.amount + this.regenRate * dt);
  }

  isDepleted(): boolean {
    return !this.infinite && this.amount <= 0;
  }

  toJSON(): object {
    return {
      resourceId: this.resourceId,
      amount: this.amount,
      maxAmount: this.maxAmount,
      regenRate: this.regenRate,
      infinite: this.infinite,
    };
  }

  fromJSON(data: any): void {
    this.resourceId = data.resourceId ?? '';
    this.amount = data.amount ?? 0;
    this.maxAmount = data.maxAmount ?? this.amount;
    this.regenRate = data.regenRate ?? 0;
    this.infinite = data.infinite ?? false;
  }
}
