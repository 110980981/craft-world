import { System } from '../ecs/System.js';
import { Building } from '../components/Building.js';
import { Position } from '../components/Position.js';
import { Inventory } from '../components/Inventory.js';
import { Crafting } from '../components/Crafting.js';
import { Automation } from '../components/Automation.js';
import { EventBus, GameEvents } from '../core/EventBus.js';
import type { BuildingManager } from '../managers/BuildingManager.js';
import type { GameEngine } from '../core/GameEngine.js';

/**
 * Handles building placement, damage, and destruction.
 * placeBuilding() is the primary API for creating structures.
 */
export class BuildingSystem extends System {
  priority = 30;

  constructor(
    private buildings: BuildingManager,
    private events: EventBus,
  ) {
    super();
  }

  placeBuilding(blueprintId: string, posX: number, posY: number): number | null {
    const def = this.buildings.get(blueprintId);
    if (!def) return null;

    const entity = this.world.createEntity();
    entity.add(new Position(posX, posY));
    entity.add(new Building(blueprintId, def.hp));

    if (def.inventorySlots && def.inventorySlots > 0) {
      entity.add(new Inventory(def.inventorySlots));
    }
    if (def.craftingSlots && def.craftingSlots > 0) {
      entity.add(new Crafting(def.craftingSlots));
    }
    if (def.autoRange) {
      entity.add(new Automation(def.autoRange, def.autoRate ?? 1, def.autoInterval ?? 1));
    }

    this.events.emit(GameEvents.BUILDING_PLACED, {
      entityId: entity.id,
      blueprintId,
      position: { x: posX, y: posY },
    });

    return entity.id;
  }

  removeBuilding(entityId: number): void {
    const entity = this.world.getEntity(entityId);
    if (!entity) return;
    const building = entity.get(Building);
    if (!building) return;

    this.world.destroyEntity(entityId);
    this.events.emit(GameEvents.BUILDING_REMOVED, {
      entityId,
      blueprintId: building.blueprintId,
    });
  }

  update(_dt: number): void {
    // future: weather damage, decay, etc.
  }
}
