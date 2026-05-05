import { Component } from '../ecs/Component.js';

/**
 * Health: survival stats for player or entities.
 */
export class Health extends Component {
  static readonly type = 'Health';

  hp: number = 100;
  maxHp: number = 100;
  hunger: number = 100;
  maxHunger: number = 100;
  /** Hunger drain per in-game second */
  hungerDrain: number = 0.1;

  alive: boolean = true;

  constructor(maxHp: number = 100, maxHunger: number = 100) {
    super();
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.maxHunger = maxHunger;
    this.hunger = maxHunger;
  }

  takeDamage(amount: number): void {
    if (!this.alive) return;
    this.hp = Math.max(0, this.hp - amount);
    if (this.hp <= 0) this.alive = false;
  }

  heal(amount: number): void {
    if (!this.alive) return;
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  eat(amount: number): void {
    this.hunger = Math.min(this.maxHunger, this.hunger + amount);
  }

  tickHunger(dt: number): void {
    if (!this.alive) return;
    this.hunger = Math.max(0, this.hunger - this.hungerDrain * dt);
    if (this.hunger <= 0) {
      this.takeDamage(1 * dt); // starving
    }
  }

  toJSON(): object {
    return {
      hp: this.hp, maxHp: this.maxHp,
      hunger: this.hunger, maxHunger: this.maxHunger,
      hungerDrain: this.hungerDrain,
      alive: this.alive,
    };
  }

  fromJSON(data: any): void {
    this.hp = data.hp ?? 100;
    this.maxHp = data.maxHp ?? 100;
    this.hunger = data.hunger ?? 100;
    this.maxHunger = data.maxHunger ?? 100;
    this.hungerDrain = data.hungerDrain ?? 0.1;
    this.alive = data.alive ?? true;
  }
}
