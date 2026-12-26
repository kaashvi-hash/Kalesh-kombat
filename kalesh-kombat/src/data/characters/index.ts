import type { FighterDef } from '../../types/game';
import { anjoKaleshan } from './anjoKaleshan';
import { butterPaglu } from './butterPaglu';
import { vatsalTarzan } from './vatsalTarzan';
import { kashviIdiot } from './kashviIdiot';
import { nonni } from './nonni';
import { darinda } from './darinda';

/**
 * Modular Character Registry.
 * To add a new fighter later:
 * 1. Create a new file in src/data/characters/<fighter>.ts exporting a FighterDef.
 * 2. Import and append it to CHARACTER_REGISTRY below.
 * The select screen, combat engine, AI, HUD, and score tracker pick it up automatically.
 */
export const CHARACTER_REGISTRY: readonly FighterDef[] = [
  anjoKaleshan,
  butterPaglu,
  vatsalTarzan,
  kashviIdiot,
  nonni,
  darinda,
];

export function getCharacterById(id: string): FighterDef {
  return CHARACTER_REGISTRY.find((c) => c.id === id) ?? CHARACTER_REGISTRY[0];
}

export function getRandomCharacter(excludeId?: string): FighterDef {
  const pool = excludeId
    ? CHARACTER_REGISTRY.filter((c) => c.id !== excludeId)
    : [...CHARACTER_REGISTRY];
  return pool[Math.floor(Math.random() * pool.length)];
}
