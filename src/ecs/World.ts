import { Entity } from './Entity.js';
import { Component } from './Component.js';
import { System } from './System.js';
import type { EntityId } from '../types/index.js';

/**
 * ECS World: owns all entities and systems.
 * Systems are registered by phase and run in order each tick.
 */
export class World {
  private nextId: EntityId = 1;
  private entities = new Map<EntityId, Entity>();
  private systems: System[] = [];
  /** Component → set of entity IDs (for fast querying) */
  private componentIndex = new Map<string, Set<EntityId>>();

  // ── Entity management ──

  createEntity(): Entity {
    const entity = new Entity(this.nextId++);
    this.entities.set(entity.id, entity);
    return entity;
  }

  destroyEntity(id: EntityId): void {
    const entity = this.entities.get(id);
    if (!entity) return;
    // Remove from component index
    for (const [_, comp] of entity.allComponents()) {
      this.componentIndex.get(comp.constructor.name)?.delete(id);
    }
    this.entities.delete(id);
  }

  getEntity(id: EntityId): Entity | undefined {
    return this.entities.get(id);
  }

  /** Find all entities that have ALL specified components */
  query(...componentTypes: (new (...args: any[]) => Component)[]): Entity[] {
    if (componentTypes.length === 0) return Array.from(this.entities.values());
    // Start with the smallest component set
    const [first, ...rest] = componentTypes;
    const firstSet = this.componentIndex.get(first.name);
    if (!firstSet) return [];

    const results: Entity[] = [];
    for (const id of firstSet) {
      const entity = this.entities.get(id);
      if (entity && rest.every(c => entity.has(c))) {
        results.push(entity);
      }
    }
    return results;
  }

  /** Notify the world that a component was added to an entity */
  indexComponent(entityId: EntityId, component: Component): void {
    const key = component.constructor.name;
    if (!this.componentIndex.has(key)) {
      this.componentIndex.set(key, new Set());
    }
    this.componentIndex.get(key)!.add(entityId);
  }

  // ── System management ──

  addSystem(system: System): void {
    system.world = this;
    this.systems.push(system);
    // Sort by priority
    this.systems.sort((a, b) => a.priority - b.priority);
  }

  getSystems(): readonly System[] {
    return this.systems;
  }

  // ── Lifecycle ──

  init(): void {
    this.systems.forEach(s => s.init?.());
  }

  update(dt: number): void {
    for (const system of this.systems) {
      if (system.enabled) {
        system.update(dt);
      }
    }
  }

  destroy(): void {
    this.systems.forEach(s => s.destroy?.());
    this.entities.clear();
    this.componentIndex.clear();
    this.systems = [];
    this.nextId = 1;
  }

  // ── Serialization ──

  toJSON(): object {
    return {
      nextId: this.nextId,
      entities: Array.from(this.entities.values()).map(e => e.toJSON()),
    };
  }

  fromJSON(data: any, componentRegistry: Map<string, new (...args: any[]) => Component>): void {
    this.nextId = data.nextId ?? 1;
    for (const eData of data.entities ?? []) {
      const entity = new Entity(eData.id);
      for (const [typeName, compData] of Object.entries(eData.components ?? {})) {
        const Ctor = componentRegistry.get(typeName);
        if (Ctor) {
          const comp = new Ctor();
          comp.fromJSON(compData);
          entity.add(comp);
          this.indexComponent(entity.id, comp);
        }
      }
      this.entities.set(entity.id, entity);
    }
  }
}
