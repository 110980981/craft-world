import { Component } from '../ecs/Component.js';

/**
 * Building: a placed structure in the world.
 * Buildings can be machines, walls, chests, etc.
 * The `blueprintId` links to a BuildingDef for stats.
 */
export class Building extends Component {
  static readonly type = 'Building';

  blueprintId: string = '';
  /** Current health of the building */
  hp: number = 100;
  maxHp: number = 100;
  /** Is the building actively operating? */
  active: boolean = true;
  /** Can it take damage / be destroyed? */
  destructible: boolean = true;

  constructor(
    blueprintId: string = '',
    maxHp: number = 100,
  ) {
    super();
    this.blueprintId = blueprintId;
    this.maxHp = maxHp;
    this.hp = maxHp;
  }

  takeDamage(amount: number): boolean {
    if (!this.destructible) return false;
    this.hp = Math.max(0, this.hp - amount);
    return this.hp <= 0;
  }

  repair(amount: number): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  toJSON(): object {
    return {
      blueprintId: this.blueprintId,
      hp: this.hp,
      maxHp: this.maxHp,
      active: this.active,
      destructible: this.destructible,
    };
  }

  fromJSON(data: any): void {
    this.blueprintId = data.blueprintId ?? '';
    this.hp = data.hp ?? 100;
    this.maxHp = data.maxHp ?? 100;
    this.active = data.active ?? true;
    this.destructible = data.destructible ?? true;
  }
}
