/** Unique identifier for entities */
export type EntityId = number;

/** In-game time in seconds */
export type GameDuration = number;

/** Resource quantity */
export type ResourceAmount = number;

/** Event handler function */
export type EventHandler<T = any> = (payload: T) => void;

/** Vector2 position in the game world */
export interface Vec2 {
  x: number;
  y: number;
}

/** A key-value pair of resource id to amount */
export interface ResourceMap {
  [resourceId: string]: ResourceAmount;
}

/** Range with min/max */
export interface Range {
  min: number;
  max: number;
}

/** Lifecycle hook identifiers */
export type LifecycleHook =
  | 'beforeInit'
  | 'init'
  | 'afterInit'
  | 'beforeUpdate'
  | 'afterUpdate'
  | 'beforeDestroy'
  | 'destroy'
  | 'afterDestroy';

/** Plugin metadata */
export interface PluginMeta {
  id: string;
  name: string;
  version: string;
  description?: string;
  dependencies?: string[];
}
