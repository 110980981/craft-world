import type { GameEngine } from '../core/GameEngine.js';
import type { PluginMeta } from '../types/index.js';

/**
 * Plugin interface. Every plugin implements this.
 * Plugins can:
 *  - Register new Components, Systems, Definitions
 *  - Subscribe to events
 *  - Add lifecycle hooks
 *  - Modify the ECS World directly
 */
export interface GamePlugin {
  meta: PluginMeta;
  init(engine: GameEngine): void | Promise<void>;
  destroy?(engine: GameEngine): void | Promise<void>;
}

/**
 * PluginSystem: loads, manages, and unloads plugins.
 * This is the primary extension point for adding new game content.
 */
export class PluginSystem {
  private loaded = new Map<string, GamePlugin>();

  constructor(private engine: GameEngine) {}

  /** Register and initialize a plugin */
  async register(plugin: GamePlugin): Promise<void> {
    if (this.loaded.has(plugin.meta.id)) {
      console.warn(`Plugin '${plugin.meta.id}' already loaded, skipping.`);
      return;
    }

    // Check dependencies
    for (const dep of plugin.meta.dependencies ?? []) {
      if (!this.loaded.has(dep)) {
        throw new Error(
          `Plugin '${plugin.meta.id}' requires '${dep}' which is not loaded.`
        );
      }
    }

    this.loaded.set(plugin.meta.id, plugin);
    await plugin.init(this.engine);
    console.log(`[Plugin] Loaded: ${plugin.meta.id} v${plugin.meta.version}`);
  }

  /** Get a loaded plugin by ID */
  get(id: string): GamePlugin | undefined {
    return this.loaded.get(id);
  }

  /** Unload a specific plugin */
  async unload(id: string): Promise<void> {
    const plugin = this.loaded.get(id);
    if (!plugin) return;
    await plugin.destroy?.(this.engine);
    this.loaded.delete(id);
    console.log(`[Plugin] Unloaded: ${id}`);
  }

  /** Unload all plugins */
  async unloadAll(): Promise<void> {
    for (const [id] of this.loaded) {
      await this.unload(id);
    }
  }

  /** List loaded plugins */
  list(): PluginMeta[] {
    return Array.from(this.loaded.values()).map(p => p.meta);
  }
}
