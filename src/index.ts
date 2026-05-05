import { GameEngine } from './core/GameEngine.js';
import { GameEvents } from './core/EventBus.js';

// Components
import { Position } from './components/Position.js';
import { Inventory } from './components/Inventory.js';
import { ResourceNode } from './components/ResourceNode.js';
import { Building } from './components/Building.js';
import { Crafting } from './components/Crafting.js';
import { Automation } from './components/Automation.js';
import { Health } from './components/Health.js';

// Systems
import { ResourceSystem } from './systems/ResourceSystem.js';
import { CraftingSystem } from './systems/CraftingSystem.js';
import { BuildingSystem } from './systems/BuildingSystem.js';
import { SurvivalSystem } from './systems/SurvivalSystem.js';

// Managers
import { ResourceManager } from './managers/ResourceManager.js';
import { RecipeManager } from './managers/RecipeManager.js';
import { BuildingManager } from './managers/BuildingManager.js';

/**
 * Creates a fully-configured GameEngine with all built-in systems.
 * This is the main entry point for the game.
 */
export function createGame(): GameEngine {
  const engine = new GameEngine();

  // ── Register component types for serialization ──
  engine.registerComponent('Position', Position);
  engine.registerComponent('Inventory', Inventory);
  engine.registerComponent('ResourceNode', ResourceNode);
  engine.registerComponent('Building', Building);
  engine.registerComponent('Crafting', Crafting);
  engine.registerComponent('Automation', Automation);
  engine.registerComponent('Health', Health);

  // ── Create managers ──
  const resources = new ResourceManager();
  const recipes = new RecipeManager();
  const buildings = new BuildingManager();

  // Expose on engine for plugin access
  (engine as any).resourceManager = resources;
  (engine as any).recipeManager = recipes;
  (engine as any).buildingManager = buildings;

  // ── Register systems ──
  engine.world.addSystem(new BuildingSystem(buildings, engine.events));
  engine.world.addSystem(new ResourceSystem(engine.events));
  engine.world.addSystem(new CraftingSystem(recipes, engine.events));
  engine.world.addSystem(new SurvivalSystem(engine.events));

  // ── Log game events ──
  engine.events.on(GameEvents.GAME_TICK, ({ dt }) => {
    // Future: performance monitoring
  });

  return engine;
}
