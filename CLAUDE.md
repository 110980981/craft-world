# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run build` — TypeScript compile
- `npm run dev` — Run with hot-reload via tsx
- `npm start` — Run compiled JS
- `npm test` / `npm run test:watch` — Vitest
- `npm run lint` — Type-check only (tsc --noEmit)

## Project Overview

Extensible simulation-automation-survival game engine built on ECS (Entity-Component-System) architecture.

### Architecture

**Core design: ECS + Event-driven + Plugin system**

Everything is built for extensibility — adding new resource types, buildings, recipes, or entire game mechanics requires zero modification to existing code.

```
src/
├── core/          GameEngine, EventBus, GameTime
├── ecs/           Entity, Component, System, World
├── components/    Data-only building blocks (Position, Inventory, etc.)
├── systems/       Logic that processes entities with specific components
├── definitions/   Static data definitions (resources, recipes, buildings)
├── managers/      Runtime registries for definitions
├── plugins/       Plugin loader for third-party content
└── types/         Shared TypeScript types
```

### Key Extension Points

1. **New resource**: `ResourceManager.register()` in any plugin
2. **New recipe**: `RecipeManager.register()` + optionally define a new `BuildingDef` with `craftingSlots`
3. **New building**: `BuildingManager.register()` — the `BuildingSystem.placeBuilding()` creates entities with correct components automatically
4. **New mechanic**: Create a `Component` subclass + a `System` subclass that queries entities via `world.query(MyComponent)` — register in `GameEngine`
5. **Plugin**: Implement `GamePlugin` interface and call `engine.plugins.register(plugin)`

### Data Flow

```
GameEngine.loop()  →  fixed-tick accumulator  →  world.update(dt)
                                                      │
                                          each System.update(dt)
                                                      │
                                          entity.get(Component)  ←  pure data
                                                      │
                                          events.emit()  →  decoupled listeners
```

### Component Registration

All component classes must be registered via `engine.registerComponent(name, Ctor)` for serialization round-trip to work.

### Save/Load

`engine.toJSON()` / `engine.fromJSON(data)` — serializes entire game state including time, all entities, and their components.
