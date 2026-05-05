import { System } from '../ecs/System.js';
import { Crafting } from '../components/Crafting.js';
import { Inventory } from '../components/Inventory.js';
import { EventBus, GameEvents } from '../core/EventBus.js';
import type { RecipeManager } from '../managers/RecipeManager.js';

/**
 * Processes crafting queues for entities with [Crafting, Inventory].
 * Consumes inputs on enqueue, produces outputs on completion.
 */
export class CraftingSystem extends System {
  priority = 60;

  constructor(
    private recipes: RecipeManager,
    private events: EventBus,
  ) {
    super();
  }

  update(dt: number): void {
    const entities = this.world.query(Crafting, Inventory);
    for (const entity of entities) {
      const crafting = entity.get(Crafting)!;
      const inv = entity.get(Inventory)!;

      const completed = crafting.tick(dt);
      if (!completed) continue;

      const recipe = this.recipes.get(completed.recipeId);
      if (!recipe) continue;

      for (const [resId, amount] of Object.entries(recipe.outputs)) {
        inv.add(resId, amount);
      }

      this.events.emit(GameEvents.CRAFTING_COMPLETED, {
        entityId: entity.id,
        recipeId: completed.recipeId,
      });
    }
  }
}
