import type { ResourceMap, GameDuration } from '../types/index.js';

export interface RecipeDef {
  id: string;
  name: string;
  /** Inputs needed to start crafting */
  inputs: ResourceMap;
  /** Outputs produced when done */
  outputs: ResourceMap;
  /** Craft time in in-game seconds */
  duration: GameDuration;
  /** Category for UI grouping */
  category?: string;
  /** Machine blueprint IDs that can run this recipe (empty = any crafting station) */
  allowedMachines?: string[];
  /** Tags for filtering/search */
  tags?: string[];
}

export const BUILTIN_RECIPES: Record<string, RecipeDef> = {
  wood_to_planks: {
    id: 'wood_to_planks',
    name: '切木板',
    inputs: { wood: 1 },
    outputs: { plank: 4 },
    duration: 2,
    category: '加工',
    tags: ['basic'],
  },
  smelt_iron: {
    id: 'smelt_iron',
    name: '熔铁锭',
    inputs: { iron_ore: 2, coal: 1 },
    outputs: { iron_ingot: 1 },
    duration: 5,
    category: '冶炼',
    tags: ['refinement'],
  },
  craft_pickaxe: {
    id: 'craft_pickaxe',
    name: '造镐',
    inputs: { wood: 5, stone: 3 },
    outputs: { pickaxe: 1 },
    duration: 3,
    category: '工具',
    tags: ['tool'],
  },
};
