import { useCallback, useEffect, useRef, useState } from 'react';
import { createGame } from '../index.js';
import { GameEngine } from '../core/GameEngine.js';
import { GameEvents } from '../core/EventBus.js';
import { Inventory } from '../components/Inventory.js';
import { Health } from '../components/Health.js';
import { Building } from '../components/Building.js';
import { Position } from '../components/Position.js';
import { ResourceNode } from '../components/ResourceNode.js';
import { BuildingSystem } from '../systems/BuildingSystem.js';
import { Crafting } from '../components/Crafting.js';
import { Automation } from '../components/Automation.js';

export interface EntityInfo {
  id: number;
  type: 'resource' | 'building' | 'player';
  x: number;
  y: number;
  resourceId?: string;
  blueprintId?: string;
  hp?: number;
  maxHp?: number;
  amount?: number;
}

export interface UIState {
  inventory: Record<string, number>;
  hp: number;
  maxHp: number;
  hunger: number;
  maxHunger: number;
  time: number;
  fps: number;
  playerX: number;
  playerY: number;
  entities: EntityInfo[];
  log: string[];
  craftingQueue: { recipeId: string; progress: number }[];
}

const initialUI: UIState = {
  inventory: {},
  hp: 100, maxHp: 100,
  hunger: 100, maxHunger: 100,
  time: 0, fps: 0,
  playerX: 0, playerY: 0,
  entities: [],
  log: [],
  craftingQueue: [],
};

export function useGame() {
  const engineRef = useRef<GameEngine | null>(null);
  const playerIdRef = useRef<number | null>(null);
  const [state, setState] = useState<UIState>(initialUI);
  const logRef = useRef<string[]>([]);

  const pushLog = (msg: string) => {
    logRef.current = [...logRef.current.slice(-99), msg];
  };

  const refreshState = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const player = playerIdRef.current ? engine.world.getEntity(playerIdRef.current) : null;
    const inv = player?.get(Inventory);
    const health = player?.get(Health);
    const pos = player?.get(Position);
    const crafting = player?.get(Crafting);

    const entities: EntityInfo[] = [];

    for (const e of engine.world.getSystems()[0]?.world?.query(ResourceNode, Position) ?? []) {
      const n = e.get(ResourceNode)!;
      const p = e.get(Position)!;
      entities.push({ id: e.id, type: 'resource', x: p.x, y: p.y, resourceId: n.resourceId, amount: n.amount });
    }
    for (const e of engine.world.query(Building, Position)) {
      const b = e.get(Building)!;
      const p = e.get(Position)!;
      entities.push({ id: e.id, type: 'building', x: p.x, y: p.y, blueprintId: b.blueprintId, hp: b.hp, maxHp: b.maxHp });
    }

    const queue = crafting?.queue.map(j => ({ recipeId: j.recipeId, progress: j.progress })) ?? [];

    setState(prev => ({
      ...prev,
      inventory: inv ? { ...(inv as any)._items } : {},
      hp: health?.hp ?? 100,
      maxHp: health?.maxHp ?? 100,
      hunger: health?.hunger ?? 100,
      maxHunger: health?.maxHunger ?? 100,
      time: Math.floor(engine.time.elapsed),
      playerX: pos?.x ?? 0,
      playerY: pos?.y ?? 0,
      entities,
      craftingQueue: queue,
      log: logRef.current,
    }));
  }, []);

  const initGame = useCallback(() => {
    const engine = createGame();
    engineRef.current = engine;

    const player = engine.world.createEntity();
    player.add(new Position(0, 0));
    player.add(new Inventory(50));
    player.add(new Health(100, 100));
    player.add(new Crafting(3));
    playerIdRef.current = player.id;

    // Resources
    const resData = [
      { id: 'wood', x: 5, y: 5, amt: 50, regen: 0.02 },
      { id: 'stone', x: -3, y: 4, amt: 100, regen: 0 },
      { id: 'iron_ore', x: -6, y: -2, amt: 30, regen: 0 },
      { id: 'berry', x: 2, y: -4, amt: 20, regen: 0.01 },
      { id: 'wood', x: 8, y: 6, amt: 40, regen: 0.02 },
      { id: 'stone', x: -5, y: -3, amt: 80, regen: 0 },
      { id: 'wood', x: -2, y: -6, amt: 35, regen: 0.02 },
      { id: 'coal', x: -8, y: 2, amt: 25, regen: 0 },
      { id: 'berry', x: 6, y: -5, amt: 15, regen: 0.01 },
      { id: 'iron_ore', x: 4, y: -7, amt: 20, regen: 0 },
    ];
    for (const r of resData) {
      const e = engine.world.createEntity();
      e.add(new Position(r.x, r.y));
      e.add(new ResourceNode(r.id, r.amt, r.amt, r.regen));
    }

    const buildingSys = engine.world.getSystems().find(s => s instanceof BuildingSystem) as BuildingSystem;
    buildingSys?.placeBuilding('workbench', 8, 0);
    buildingSys?.placeBuilding('auto_collector', 3, 3);

    engine.events.on(GameEvents.AUTO_COLLECT, (p: any) => {
      pushLog(`自动采集了 ${p.amount} 个资源`);
    });
    engine.events.on(GameEvents.CRAFTING_COMPLETED, (p: any) => {
      pushLog(`制作完成: ${p.recipeId}`);
    });
    engine.events.on(GameEvents.BUILDING_PLACED, (p: any) => {
      pushLog(`建造完成: ${p.blueprintId}`);
    });

    engine.events.on(GameEvents.GAME_TICK, () => refreshState());
    engine.init().then(() => engine.start());
    pushLog('游戏已启动');
    refreshState();
  }, [refreshState]);

  const stopGame = useCallback(() => {
    engineRef.current?.stop();
    engineRef.current?.destroy();
    engineRef.current = null;
  }, []);

  // Move player to position
  const movePlayer = useCallback((x: number, y: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    const player = playerIdRef.current ? engine.world.getEntity(playerIdRef.current) : null;
    const pos = player?.get(Position);
    if (pos) { pos.x = x; pos.y = y; }
    refreshState();
  }, [refreshState]);

  // Gather from a specific entity
  const gatherEntity = useCallback((entityId: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    const player = playerIdRef.current ? engine.world.getEntity(playerIdRef.current) : null;
    const inv = player?.get(Inventory);
    const pos = player?.get(Position);
    if (!inv || !pos) return;

    const target = engine.world.getEntity(entityId);
    if (!target) return;
    const node = target.get(ResourceNode);
    if (!node || node.isDepleted()) return;

    // Check distance
    const tPos = target.get(Position);
    if (!tPos || Math.hypot(pos.x - tPos.x, pos.y - tPos.y) > 5) {
      pushLog('距离太远，请走近再采集');
      return;
    }
    const collected = node.collect(5);
    if (collected > 0) {
      inv.add(node.resourceId, collected);
      pushLog(`采集了 ${collected} 个 ${node.resourceId}`);
      refreshState();
    }
  }, [refreshState]);

  // Interact with building
  const interactBuilding = useCallback((entityId: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    const buildingSys = engine.world.getSystems().find(s => s instanceof BuildingSystem) as BuildingSystem;
    if (!buildingSys) return;
    // For now, just remove it. Future: open UI panel
    const entity = engine.world.getEntity(entityId);
    const b = entity?.get(Building);
    if (b) pushLog(`与 ${b.blueprintId} 互动`);
    refreshState();
  }, [refreshState]);

  // Remove building
  const removeBuilding = useCallback((entityId: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    const buildingSys = engine.world.getSystems().find(s => s instanceof BuildingSystem) as BuildingSystem;
    if (!buildingSys) return;
    const entity = engine.world.getEntity(entityId);
    const b = entity?.get(Building);
    if (b) {
      buildingSys.removeBuilding(entityId);
      pushLog(`拆除了 ${b.blueprintId}`);
      refreshState();
    }
  }, [refreshState]);

  // Craft a recipe
  const craft = useCallback((recipeId: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    const player = playerIdRef.current ? engine.world.getEntity(playerIdRef.current) : null;
    if (!player) return;
    const inv = player.get(Inventory);
    const crafting = player.get(Crafting);
    if (!inv || !crafting) return;

    const recipe = (engine as any).recipeManager.get(recipeId);
    if (!recipe) return;

    for (const [resId, amount] of Object.entries(recipe.inputs)) {
      if (!inv.has(resId, amount as number)) { pushLog(`材料不足`); return; }
    }
    if (!crafting.canEnqueue()) { pushLog('制作队列已满'); return; }

    for (const [resId, amount] of Object.entries(recipe.inputs)) {
      inv.remove(resId, amount as number);
    }
    crafting.enqueue(recipeId, recipe.duration);
    pushLog(`开始制作: ${recipe.name}`);
    refreshState();
  }, [refreshState]);

  // Place building at specific position
  const placeBuildingAt = useCallback((blueprintId: string, x: number, y: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    const buildingSys = engine.world.getSystems().find(s => s instanceof BuildingSystem) as BuildingSystem;
    if (!buildingSys) return;
    const def = (engine as any).buildingManager.get(blueprintId);
    if (!def) return;

    const player = playerIdRef.current ? engine.world.getEntity(playerIdRef.current) : null;
    const inv = player?.get(Inventory);
    if (!inv) return;
    for (const [resId, amount] of Object.entries(def.cost)) {
      if (!inv.has(resId, amount as number)) { pushLog('资源不足'); return; }
    }
    for (const [resId, amount] of Object.entries(def.cost)) {
      inv.remove(resId, amount as number);
    }
    buildingSys.placeBuilding(blueprintId, x, y);
    pushLog(`建造了 ${def.name}`);
    refreshState();
  }, [refreshState]);

  useEffect(() => {
    return () => stopGame();
  }, [stopGame]);

  return {
    state, initGame, stopGame,
    movePlayer, gatherEntity, interactBuilding, removeBuilding,
    craft, placeBuildingAt,
    getEngine: () => engineRef.current,
    getPlayerId: () => playerIdRef.current,
  };
}
