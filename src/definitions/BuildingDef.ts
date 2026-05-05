import type { ResourceMap, GameDuration } from '../types/index.js';

export interface BuildingDef {
  id: string;
  name: string;
  description?: string;
  /** Resources needed to build */
  cost: ResourceMap;
  /** Max HP */
  hp: number;
  /** Size in world units */
  width?: number;
  height?: number;
  /** If it has inventory, this is the capacity */
  inventorySlots?: number;
  /** If it can craft, max concurrent jobs */
  craftingSlots?: number;
  /** If it auto-collects, the range */
  autoRange?: number;
  /** If it auto-collects, rate per operation */
  autoRate?: number;
  /** If it auto-collects, interval (in-game seconds) */
  autoInterval?: number;
  /** Categories for filtering */
  tags?: string[];
}

export const BUILTIN_BUILDINGS: Record<string, BuildingDef> = {
  workbench: {
    id: 'workbench',
    name: '工作台',
    description: '基础制作站',
    cost: { wood: 10 },
    hp: 50,
    width: 2,
    height: 2,
    craftingSlots: 1,
    tags: ['crafting', 'basic'],
  },
  furnace: {
    id: 'furnace',
    name: '熔炉',
    description: '熔炼矿石成锭',
    cost: { wood: 5, stone: 10 },
    hp: 80,
    width: 2,
    height: 2,
    craftingSlots: 2,
    tags: ['crafting', 'smelting'],
  },
  chest: {
    id: 'chest',
    name: '箱子',
    description: '额外存储空间',
    cost: { wood: 8 },
    hp: 30,
    width: 1,
    height: 1,
    inventorySlots: 30,
    tags: ['storage'],
  },
  auto_collector: {
    id: 'auto_collector',
    name: '自动采集器',
    description: '自动收集附近资源',
    cost: { iron_ingot: 3, wood: 10 },
    hp: 60,
    width: 2,
    height: 2,
    autoRange: 15,
    autoRate: 1,
    autoInterval: 2,
    inventorySlots: 20,
    tags: ['automation', 'basic'],
  },
};
