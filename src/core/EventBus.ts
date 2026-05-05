import type { EventHandler } from '../types/index.js';

/**
 * Decoupled event system. Any part of the game can publish or subscribe
 * to events without direct imports. This is the backbone of extensibility:
 * plugins hook into existing events or emit new ones.
 */
export class EventBus {
  private listeners = new Map<string, Set<EventHandler>>();
  private onceListeners = new Map<string, Set<EventHandler>>();

  /** Subscribe to an event */
  on<T = any>(event: string, handler: EventHandler<T>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);
    return () => this.off(event, handler);
  }

  /** Subscribe to an event for a single fire */
  once<T = any>(event: string, handler: EventHandler<T>): void {
    if (!this.onceListeners.has(event)) {
      this.onceListeners.set(event, new Set());
    }
    this.onceListeners.get(event)!.add(handler);
  }

  /** Unsubscribe */
  off<T = any>(event: string, handler: EventHandler<T>): void {
    this.listeners.get(event)?.delete(handler);
    this.onceListeners.get(event)?.delete(handler);
  }

  /** Emit an event to all subscribers */
  emit<T = any>(event: string, payload?: T): void {
    this.listeners.get(event)?.forEach(h => h(payload as any));
    this.onceListeners.get(event)?.forEach(h => h(payload as any));
    this.onceListeners.delete(event);
  }

  /** Remove all listeners for an event */
  clear(event: string): void {
    this.listeners.delete(event);
    this.onceListeners.delete(event);
  }

  /** Remove all listeners */
  clearAll(): void {
    this.listeners.clear();
    this.onceListeners.clear();
  }
}

/** Convenience — events every system can rely on */
export const GameEvents = {
  /** Entity lifecycle */
  ENTITY_CREATED: 'entity:created',
  ENTITY_DESTROYED: 'entity:destroyed',
  /** Resource changes */
  RESOURCE_ADDED: 'resource:added',
  RESOURCE_REMOVED: 'resource:removed',
  RESOURCE_CHANGED: 'resource:changed',
  /** Building */
  BUILDING_PLACED: 'building:placed',
  BUILDING_REMOVED: 'building:removed',
  BUILDING_ACTIVATED: 'building:activated',
  /** Crafting */
  CRAFTING_STARTED: 'crafting:started',
  CRAFTING_COMPLETED: 'crafting:completed',
  /** Automation */
  AUTO_COLLECT: 'automation:collect',
  AUTO_PROCESS: 'automation:process',
  /** Game state */
  GAME_TICK: 'game:tick',
  GAME_SAVE: 'game:save',
  GAME_LOAD: 'game:load',
  /** Survival */
  PLAYER_HUNGER_CHANGED: 'player:hunger',
  PLAYER_HEALTH_CHANGED: 'player:health',
  PLAYER_DIED: 'player:died',
} as const;
