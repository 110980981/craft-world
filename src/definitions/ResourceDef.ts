import type { ResourceAmount } from '../types/index.js';

/**
 * ResourceDef: a type of resource that exists in the game.
 * Define reusable resources here; new resources can be added by anyone.
 */
export interface ResourceDef {
  id: string;
  name: string;
  description?: string;
  /** Maximum stack in an inventory slot */
  maxStack?: ResourceAmount;
  /** Can it be used as fuel? */
  fuelValue?: number;
  /** How much hunger it restores when eaten */
  foodValue?: number;
  /** Display color/tags */
  tags?: string[];
}

/**
 * Built-in resource definitions. Plugins can add more via ResourceManager.
 */
export const BUILTIN_RESOURCES: Record<string, ResourceDef> = {
  wood: {
    id: 'wood',
    name: '木材',
    description: '基础建筑材料',
    maxStack: 999,
    fuelValue: 1,
    tags: ['material', 'fuel'],
  },
  stone: {
    id: 'stone',
    name: '石头',
    description: '坚硬耐用的材料',
    maxStack: 999,
    tags: ['material'],
  },
  iron_ore: {
    id: 'iron_ore',
    name: '铁矿石',
    description: '未冶炼的铁矿石',
    maxStack: 999,
    tags: ['ore', 'raw'],
  },
  iron_ingot: {
    id: 'iron_ingot',
    name: '铁锭',
    description: '冶炼后的铁，可用于制作',
    maxStack: 999,
    tags: ['material', 'metal'],
  },
  coal: {
    id: 'coal',
    name: '煤炭',
    description: '燃料',
    maxStack: 999,
    fuelValue: 5,
    tags: ['fuel', 'raw'],
  },
  berry: {
    id: 'berry',
    name: '浆果',
    description: '可食用的野生浆果',
    maxStack: 100,
    foodValue: 5,
    tags: ['food', 'raw'],
  },
  plank: {
    id: 'plank',
    name: '木板',
    description: '加工过的木板',
    maxStack: 999,
    tags: ['material'],
  },
  pickaxe: {
    id: 'pickaxe',
    name: '镐',
    description: '采矿工具',
    maxStack: 1,
    tags: ['tool'],
  },
};
