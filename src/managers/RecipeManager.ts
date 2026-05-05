import type { RecipeDef } from '../definitions/RecipeDef.js';
import { BUILTIN_RECIPES } from '../definitions/RecipeDef.js';

export class RecipeManager {
  private recipes = new Map<string, RecipeDef>();

  constructor() {
    for (const [id, def] of Object.entries(BUILTIN_RECIPES)) {
      this.recipes.set(id, def);
    }
  }

  register(def: RecipeDef): void {
    this.recipes.set(def.id, def);
  }

  get(id: string): RecipeDef | undefined {
    return this.recipes.get(id);
  }

  getAll(): RecipeDef[] {
    return Array.from(this.recipes.values());
  }

  /** Get recipes allowed for a specific machine blueprint */
  getForMachine(blueprintId: string): RecipeDef[] {
    return this.getAll().filter(
      r => !r.allowedMachines || r.allowedMachines.length === 0 || r.allowedMachines.includes(blueprintId)
    );
  }
}
