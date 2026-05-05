import { System } from '../ecs/System.js';
import { ResourceNode } from '../components/ResourceNode.js';
import { Automation } from '../components/Automation.js';
import { Inventory } from '../components/Inventory.js';
import { Position } from '../components/Position.js';
import { EventBus, GameEvents } from '../core/EventBus.js';

/**
 * Handles resource node regeneration and auto-collection.
 * Entities with [Automation, Position, Inventory] auto-collect
 * from nearby [ResourceNode, Position] entities.
 */
export class ResourceSystem extends System {
  priority = 50;

  constructor(private events: EventBus) {
    super();
  }

  update(dt: number): void {
    const nodes = this.world.query(ResourceNode);
    for (const entity of nodes) {
      const node = entity.get(ResourceNode)!;
      node.regen(dt);
    }

    // Auto-collection
    const collectors = this.world.query(Automation, Position, Inventory);
    for (const collector of collectors) {
      const auto = collector.get(Automation)!;
      if (!auto.tick(dt)) continue;

      const pos = collector.get(Position)!;
      const inv = collector.get(Inventory)!;
      const collected = this.collectNearby(pos, auto, inv);
      if (collected > 0) {
        this.events.emit(GameEvents.AUTO_COLLECT, {
          collector: collector.id,
          amount: collected,
        });
      }
    }
  }

  private collectNearby(pos: Position, auto: Automation, inv: Inventory): number {
    let total = 0;
    const rangeSq = auto.range * auto.range;
    const nodes = this.world.query(ResourceNode, Position);

    for (const nodeEntity of nodes) {
      const nodePos = nodeEntity.get(Position)!;
      const dx = pos.x - nodePos.x;
      const dy = pos.y - nodePos.y;
      if (dx * dx + dy * dy > rangeSq) continue;

      const node = nodeEntity.get(ResourceNode)!;
      if (node.isDepleted()) continue;
      if (auto.resourceFilter.length > 0 && !auto.resourceFilter.includes(node.resourceId)) continue;

      const collected = node.collect(auto.rate);
      if (collected > 0) {
        inv.add(node.resourceId, collected);
        total += collected;
      }
    }
    return total;
  }
}
