import { System } from '../ecs/System.js';
import { Health } from '../components/Health.js';
import { EventBus, GameEvents } from '../core/EventBus.js';

/**
 * Manages hunger drain, starvation damage, and player death.
 * Works on any entity with a Health component.
 */
export class SurvivalSystem extends System {
  priority = 90;

  constructor(private events: EventBus) {
    super();
  }

  update(dt: number): void {
    const entities = this.world.query(Health);
    for (const entity of entities) {
      const health = entity.get(Health)!;
      if (!health.alive) continue;

      health.tickHunger(dt);

      this.events.emit(GameEvents.PLAYER_HUNGER_CHANGED, {
        entityId: entity.id,
        hunger: health.hunger,
        maxHunger: health.maxHunger,
      });
      this.events.emit(GameEvents.PLAYER_HEALTH_CHANGED, {
        entityId: entity.id,
        hp: health.hp,
        maxHp: health.maxHp,
      });

      if (!health.alive) {
        this.events.emit(GameEvents.PLAYER_DIED, { entityId: entity.id });
      }
    }
  }
}
