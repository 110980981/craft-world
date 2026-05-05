import type { BuildingDef } from '../definitions/BuildingDef.js';
import { BUILTIN_BUILDINGS } from '../definitions/BuildingDef.js';

export class BuildingManager {
  private blueprints = new Map<string, BuildingDef>();

  constructor() {
    for (const [id, def] of Object.entries(BUILTIN_BUILDINGS)) {
      this.blueprints.set(id, def);
    }
  }

  register(def: BuildingDef): void {
    this.blueprints.set(def.id, def);
  }

  get(id: string): BuildingDef | undefined {
    return this.blueprints.get(id);
  }

  getAll(): BuildingDef[] {
    return Array.from(this.blueprints.values());
  }
}
