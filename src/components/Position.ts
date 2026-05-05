import { Component } from '../ecs/Component.js';
import type { Vec2 } from '../types/index.js';

export class Position extends Component {
  static readonly type = 'Position';

  constructor(
    public x: number = 0,
    public y: number = 0,
  ) {
    super();
  }

  toJSON(): object {
    return { x: this.x, y: this.y };
  }

  fromJSON(data: any): void {
    this.x = data.x ?? 0;
    this.y = data.y ?? 0;
  }
}
