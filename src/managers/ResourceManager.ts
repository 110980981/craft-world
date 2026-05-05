import type { ResourceDef } from '../definitions/ResourceDef.js';
import { BUILTIN_RESOURCES } from '../definitions/ResourceDef.js';

/**
 * ResourceManager: a registry of all resource types.
 * Extensibility: plugins call `register()` to add new resources.
 */
export class ResourceManager {
  private resources = new Map<string, ResourceDef>();

  constructor() {
    // Load builtin
    for (const [id, def] of Object.entries(BUILTIN_RESOURCES)) {
      this.resources.set(id, def);
    }
  }

  register(def: ResourceDef): void {
    if (this.resources.has(def.id)) {
      console.warn(`Resource '${def.id}' already registered, overwriting.`);
    }
    this.resources.set(def.id, def);
  }

  get(id: string): ResourceDef | undefined {
    return this.resources.get(id);
  }

  getAll(): ResourceDef[] {
    return Array.from(this.resources.values());
  }

  exists(id: string): boolean {
    return this.resources.has(id);
  }
}
