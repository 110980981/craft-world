import { Component } from '../ecs/Component.js';
import type { ResourceMap, ResourceAmount } from '../types/index.js';

/**
 * Inventory: stores resources by ID.
 * Can represent a player inventory, chest, or machine buffer.
 */
export class Inventory extends Component {
  static readonly type = 'Inventory';

  /** Max slot count (0 = unlimited) */
  maxSlots: number = 0;
  /** Max amount per slot */
  maxPerSlot: ResourceAmount = 9999;
  private _items: ResourceMap = {};

  constructor(maxSlots: number = 0, maxPerSlot: ResourceAmount = 9999) {
    super();
    this.maxSlots = maxSlots;
    this.maxPerSlot = maxPerSlot;
  }

  get items(): Readonly<ResourceMap> {
    return this._items;
  }

  count(resourceId: string): ResourceAmount {
    return this._items[resourceId] ?? 0;
  }

  add(resourceId: string, amount: ResourceAmount): ResourceAmount {
    const current = this._items[resourceId] ?? 0;
    const maxAdd = this.maxPerSlot - current;
    const actual = Math.min(amount, maxAdd);
    if (actual > 0) {
      this._items[resourceId] = current + actual;
    }
    return actual;
  }

  remove(resourceId: string, amount: ResourceAmount): ResourceAmount {
    const current = this._items[resourceId] ?? 0;
    const actual = Math.min(amount, current);
    if (actual > 0) {
      this._items[resourceId] = current - actual;
      if (this._items[resourceId] <= 0) delete this._items[resourceId];
    }
    return actual;
  }

  has(resourceId: string, amount: ResourceAmount): boolean {
    return (this._items[resourceId] ?? 0) >= amount;
  }

  /** Transfer from this inventory to another */
  transferTo(target: Inventory, resourceId: string, amount: ResourceAmount): ResourceAmount {
    const removed = this.remove(resourceId, amount);
    if (removed <= 0) return 0;
    return target.add(resourceId, removed);
  }

  isEmpty(): boolean {
    return Object.keys(this._items).length === 0;
  }

  total(): ResourceAmount {
    return Object.values(this._items).reduce((a, b) => a + b, 0);
  }

  toJSON(): object {
    return {
      maxSlots: this.maxSlots,
      maxPerSlot: this.maxPerSlot,
      items: { ...this._items },
    };
  }

  fromJSON(data: any): void {
    this.maxSlots = data.maxSlots ?? 0;
    this.maxPerSlot = data.maxPerSlot ?? 9999;
    this._items = data.items ?? {};
  }
}
