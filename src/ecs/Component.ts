/**
 * Component: pure data container. No logic.
 * Each component class has a unique `type` used for ECS lookups.
 *
 * To add a new capability to entities, create a new Component.
 * No existing code needs to change — this is the core of extensibility.
 */
export abstract class Component {
  /** Unique type identifier — override in subclasses */
  static readonly type: string;

  abstract toJSON(): object;
  abstract fromJSON(data: any): void;
}
