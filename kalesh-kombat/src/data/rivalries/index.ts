import type { RivalryDef } from '../../types/game';

/**
 * Modular Secret Character Rivalry Registry.
 * Add new matchup interactions here without touching the combat engine core.
 */
export const RIVALRY_REGISTRY: readonly RivalryDef[] = [
  {
    id: 'darinda_vs_butter',
    title: 'UNWANTED OBSESSION',
    fighters: ['darinda', 'butter_paglu'],
    bannerText: 'NOT AGAIN!',
    subtitle: 'Darinda Flirts · Butter Teleports & Counters',
    lineA: 'Butter Paglu, ek minute!',
    lineB: 'NOT AGAIN!',
    accentColor: '#FBBF24',
  },
  {
    id: 'anjo_vs_vatsal',
    title: 'SUMMON SHOWDOWN',
    fighters: ['anjo_kaleshan', 'vatsal_tarzan'],
    bannerText: 'RAMAKANT VS SAHIL!',
    subtitle: 'Backup Squads Clash Center Stage',
    lineA: 'RAMAKANT KO BULAO!',
    lineB: 'SAHIL, ENTRY MARO!',
    accentColor: '#E11D48',
  },
  {
    id: 'nonni_vs_butter',
    title: 'CAUGHT ON CAMERA',
    fighters: ['nonni', 'butter_paglu'],
    bannerText: 'CAUGHT IN 4K!',
    subtitle: 'Nonni Records · Butter Fires Boomerang Phone',
    lineA: 'Hehe... perfect angle!',
    lineB: 'DELETE THAT RIGHT NOW!',
    accentColor: '#84CC16',
  },
  {
    id: 'kashvi_vs_anjo',
    title: 'DOUBLE KALESH',
    fighters: ['kashvi_idiot', 'anjo_kaleshan'],
    bannerText: 'DOUBLE KALESH!',
    subtitle: 'Argument Explodes Into Shared Shockwave',
    lineA: 'TU RUK ZARA!',
    lineB: 'OH, NOW YOU STARTED IT!',
    accentColor: '#F97316',
  },
  {
    id: 'vatsal_vs_darinda',
    title: 'BATTLE OF RIZZ',
    fighters: ['vatsal_tarzan', 'darinda'],
    bannerText: 'CROWD JUDGES THE RIZZ!',
    subtitle: 'Audience Picks a Favourite — Loser Gets Bonked',
    lineA: 'Watch a pro, bro.',
    lineB: 'No one beats the banana shirt!',
    accentColor: '#10B981',
  },
  {
    id: 'nonni_vs_kashvi',
    title: 'BIOHAZARD SALON',
    fighters: ['nonni', 'kashvi_idiot'],
    bannerText: 'ODOUR VS WAX!',
    subtitle: 'Odour Tsunami Meets Waxing Apocalypse',
    lineA: 'Smells like victory!',
    lineB: 'FREE WAXING COMING RIGHT UP!',
    accentColor: '#F472B6',
  },
];

export function findRivalry(idA: string, idB: string): RivalryDef | undefined {
  return RIVALRY_REGISTRY.find(
    (r) =>
      (r.fighters[0] === idA && r.fighters[1] === idB) ||
      (r.fighters[0] === idB && r.fighters[1] === idA)
  );
}
