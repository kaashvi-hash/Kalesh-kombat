import type { GameSettings, MatchStatsRecord } from '../types/game';

const SETTINGS_KEY = 'kalesh_kombat_settings_v2';
const STATS_KEY = 'kalesh_kombat_stats_v2';

export const DEFAULT_SETTINGS: GameSettings = {
  sfxEnabled: true,
  musicEnabled: true,
  voiceEnabled: true,
  volume: 0.78,
  musicVolume: 0.65,
  sfxVolume: 0.85,
  graphicsQuality: 'HIGH',
  difficulty: 'NORMAL',
  roundTimeSec: 99,
  showTouchControls: 'AUTO',
  reducedMotion: false,
};

export const DEFAULT_STATS: MatchStatsRecord = {
  p1Wins: 0,
  p2Wins: 0,
  aiWins: 0,
  totalMatches: 0,
  characterWins: {},
  unlockedRivalries: [],
  highestCombo: 0,
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export function loadStats(): MatchStatsRecord {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return { ...DEFAULT_STATS, characterWins: {}, unlockedRivalries: [] };
    const parsed = JSON.parse(raw) as Partial<MatchStatsRecord>;
    return {
      ...DEFAULT_STATS,
      ...parsed,
      characterWins: parsed.characterWins ? { ...parsed.characterWins } : {},
      unlockedRivalries: Array.isArray(parsed.unlockedRivalries) ? [...parsed.unlockedRivalries] : [],
    };
  } catch {
    return { ...DEFAULT_STATS, characterWins: {}, unlockedRivalries: [] };
  }
}

export function saveStats(stats: MatchStatsRecord): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

export function resetStats(): MatchStatsRecord {
  const empty: MatchStatsRecord = { ...DEFAULT_STATS, characterWins: {}, unlockedRivalries: [] };
  saveStats(empty);
  return empty;
}
