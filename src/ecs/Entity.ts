import type { EntityId } from '../types/index.js';
import { Component } from './Component.js';

/**
 * Entity: an ID bag of components. Components are stored by their constructor
 * for fast O(1) lookups in systems via `entity.get(ComponentClass)`.
 */
export class Entity {
  public readonly id: EntityId;
  private components = new Map<Function, Component>();

  constructor(id: EntityId) {
    this.id = id;
  }

  add<T extends Component>(component: T): this {
    this.components.set(component.constructor as Function, component);
    return this;
  }

  remove<T extends Component>(ctor: new (...args: any[]) => T): void {
    this.components.delete(ctor);
  }

  get<T extends Component>(ctor: new (...args: any[]) => T): T | undefined {
    return this.components.get(ctor) as T | undefined;
  }

  has<T extends Component>(ctor: new (...args: any[]) => T): boolean {
    return this.components.has(ctor);
  }

  hasAll(...ctors: (new (...args: any[]) => Component)[]): boolean {
    return ctors.every(c => this.components.has(c));
  }

  /** Iterate all components (for serialization) */
  *allComponents(): IterableIterator<[string, Component]> {
    for (const [ctor, comp] of this.components) {
      yield [(ctor as any).type ?? ctor.name, comp];
    }
  }

  toJSON(): object {
    const comps: Record<string, object> = {};
    for (const [typeName, comp] of this.allComponents()) {
      comps[typeName] = comp.toJSON();
    }
    return { id: this.id, components: comps };
  }
}
