export type ScreenId =
  | 'MENU'
  | 'CHARACTER_SELECT'
  | 'ARENA_SELECT'
  | 'VERSUS'
  | 'FIGHTING'
  | 'VICTORY';

export type GraphicsQuality = 'HIGH' | 'MEDIUM' | 'LOW';

export type GameMode = 'AI' | 'LOCAL_2P';

export type Difficulty = 'EASY' | 'NORMAL' | 'SAVAGE';

export type Gender = 'female' | 'male' | 'gorilla';

export type AbilityKind =
  | 'SUMMON'
  | 'PROJECTILE'
  | 'BOOMERANG_PHONE'
  | 'CHAPPAL_TORNADO'
  | 'GAALI_GATLING'
  | 'OVERTHINKING'
  | 'AOE_STORM'
  | 'STUN_GAZE'
  | 'DISTRACT'
  | 'TELEPORT'
  | 'BUFF'
  | 'AUTO_DODGE'
  | 'IGNORE_MODE'
  | 'SURRENDER_CHARM'
  | 'DANCE_BOMB'
  | 'DANCE_FLOOR'
  | 'STICK_WAX'
  | 'PULL_WAX'
  | 'LAP_SLEEP'
  | 'CREEPY_CRAWL'
  | 'FEAR_EYES'
  | 'POISON_CLOUD'
  | 'CHARGE'
  | 'GORILLA_SMASH'
  | 'GORILLA_LEAP'
  | 'RIZZ_BURST'
  | 'PERSONAL_SPACE';

export interface AbilityDef {
  id: string;
  name: string;
  shortDesc: string;
  kind: AbilityKind;
  damage: number;
  meterCost: number;
  cooldownSec: number;
  range: number;
  color: string;
  callout: string;
  /** Optional bonus multiplier when opponent matches gender/id */
  vsGenderBonus?: {
    gender: Gender;
    stunBonusSec: number;
    callout: string;
  };
  vsCharacterBonus?: {
    characterId: string;
    damageMult: number;
    callout: string;
  };
  /** Optional self-animation or effect label */
  summonName?: string;
}

export interface UltimateDef {
  id: string;
  name: string;
  subtitle: string;
  callout: string;
  bannerOverride?: string;
  damage: number;
  durationSec: number;
  color: string;
  secondaryColor: string;
  flavorText: string;
}

export interface FighterVoiceProfile {
  pitch: number;
  rate: number;
  kind: 'female' | 'male' | 'creepy' | 'deep';
}

export interface FighterDialogues {
  intro: string;
  attacks: string[];
  damage: string[];
  victory: string;
  defeat: string;
}

export interface FighterPalette {
  primary: string;
  secondary: string;
  accent: string;
  skin: string;
  hair: string;
  outfitTop: string;
  outfitBottom: string;
  shoes: string;
  aura: string;
}

export interface FighterStats {
  power: number;
  speed: number;
  chaos: number;
  defense: number;
}

export interface FighterDef {
  id: string;
  name: string;
  tagline: string;
  description: string;
  personality: string;
  gender: Gender;
  portraitUrl: string;
  maxHealth: number;
  moveSpeed: number;
  jumpVelocity: number;
  punchDamage: number;
  kickDamage: number;
  width: number;
  height: number;
  passiveDodgeChance?: number;
  visualArchetype: 'anjo' | 'butter' | 'vatsal' | 'kashvi' | 'nonni' | 'darinda';
  palette: FighterPalette;
  stats: FighterStats;
  abilities: AbilityDef[];
  ultimate: UltimateDef;
  voice: FighterVoiceProfile;
  dialogues: FighterDialogues;
  victoryQuote: string;
  introQuote: string;
}

export type ArenaId =
  | 'BUILDING_INSIDE'
  | 'BUS'
  | 'OPEN_PLACE'
  | 'UNDERPASS'
  | 'COLLEGE_GROUND'
  | 'CIVIL_LINES'
  | 'PRIYAS_HOUSE';

export interface ArenaDef {
  id: ArenaId;
  name: string;
  subtitle: string;
  description: string;
  hazardName: string;
  hazardDesc: string;
  accentColor: string;
  musicMood: 'corridor' | 'bus' | 'open' | 'underpass' | 'campus';
  groundYRatio: number; // fraction of stage height (e.g. 0.80)
  stageWidth: number;
  stageHeight: number;
  palette: {
    skyTop: string;
    skyBottom: string;
    midground: string;
    floorTop: string;
    floorBottom: string;
    lighting: string;
  };
}

export type FighterAction =
  | 'IDLE'
  | 'WALK'
  | 'JUMP'
  | 'BLOCK'
  | 'DODGE'
  | 'PUNCH'
  | 'KICK'
  | 'SPECIAL'
  | 'ULTIMATE'
  | 'HITSTUN'
  | 'STUNNED'
  | 'DANCING'
  | 'SURRENDER'
  | 'SLEEP_TRAP'
  | 'CRAWL'
  | 'FLIRT_POSE'
  | 'PINNED_BIKE'
  | 'FEARED'
  | 'DISTRACTED'
  | 'KO'
  | 'VICTORY';

export interface FighterRuntimeState {
  playerIndex: 0 | 1;
  def: FighterDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  health: number;
  displayHealth: number; // delayed white/red trail bar
  meter: number; // 0..100
  action: FighterAction;
  actionTimer: number;
  actionDuration: number;
  hasHitCurrentAction: boolean;
  hitstunTimer: number;
  statusTimer: number;
  invulnTimer: number;
  flashTimer: number;
  comboCount: number;
  comboTimer: number;
  maxCombo: number;
  /** Cycling index for quick single-button special attack (H / L) */
  nextAbilityIndex: number;
  /** Per-ability cooldown timers in seconds */
  cooldowns: Record<string, number>;
  /** Active buffs / debuffs */
  angerModeTimer: number;
  ignoreModeTimer: number;    // Butter Paglu Ignore Mode
  waxStripsCount: number;
  poisonTimer: number;
  poisonTickTimer: number;
  dodgeFlashTimer: number;
  speechBubble?: { text: string; timer: number; color: string };
  animTime: number;
  roundsWon: number;
  totalDamageDealt: number;
  isAI: boolean;
  lastTapDir: -1 | 0 | 1;
  lastTapTime: number;
}

export interface Projectile {
  id: number;
  ownerIndex: 0 | 1 | -1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  kind:
    | 'SPIT'
    | 'WAX_STRIP'
    | 'JOKE_BOMB'
    | 'ROSE'
    | 'CAMERA_FLASH'
    | 'SIDE_EYE'
    | 'CUSS_WORD'
    | 'HEART'
    | 'FOOTBALL'
    | 'CHAPPAL'
    | 'PHONE_BOOMERANG'
    | 'GOSSIP_BOMB'
    | 'QUESTION_BUBBLE'
    | 'SONIC_WAVE';
  text?: string;
  color: string;
  damage: number;
  stunSec: number;
  life: number;
  maxLife: number;
  applyWax?: boolean;
  distractSec?: number;
  returning?: boolean;
  hitTargets: number[];
}

export interface SummonEntity {
  id: number;
  ownerIndex: 0 | 1 | -1;
  name: string;
  kind: 'RAMAKANT' | 'SAHIL' | 'FANGIRLS' | 'BACKUP_CREW' | 'MOTORCYCLE_CAMEO';
  x: number;
  y: number;
  vx: number;
  facing: 1 | -1;
  life: number;
  maxLife: number;
  hasHit: boolean;
  damage?: number;
  color: string;
}

export interface HazardZone {
  id: number;
  ownerIndex: 0 | 1;
  kind: 'ODOUR_CLOUD' | 'KALESH_STORM' | 'VIBE_RING' | 'RIZZ_AURA' | 'DANCE_FLOOR' | 'DOUBLE_KALESH';
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  tickTimer: number;
  damagePerTick: number;
}

export interface BikeSequenceState {
  ownerIndex: 0 | 1;
  x: number;
  y: number;
  targetX: number;
  facing: 1 | -1;
  stage: 'ENTER' | 'PINNED' | 'POSE';
  timer: number;
}

export interface ButterIllusion {
  x: number;
  y: number;
  facing: 1 | -1;
  life: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'SPARK' | 'CIRCLE' | 'TEXT' | 'HEART' | 'NOTE' | 'FUME' | 'STAR' | 'RING' | 'PETAL';
  text?: string;
  rotation?: number;
  vRot?: number;
}

export interface FloatingCallout {
  id: number;
  text: string;
  subtext?: string;
  x: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface GameSettings {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  voiceEnabled: boolean;
  volume: number; // legacy master multiplier
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  graphicsQuality: GraphicsQuality;
  difficulty: Difficulty;
  roundTimeSec: 60 | 99 | 0; // 0 = infinite
  showTouchControls: 'AUTO' | 'ALWAYS' | 'OFF';
  reducedMotion: boolean;
}

export interface MatchStatsRecord {
  p1Wins: number;
  p2Wins: number;
  aiWins: number;
  totalMatches: number;
  characterWins: Record<string, number>;
  unlockedRivalries: string[];
  highestCombo: number;
}

export interface RivalryDef {
  id: string;
  title: string;
  fighters: [string, string];
  bannerText: string;
  subtitle: string;
  lineA: string;
  lineB: string;
  accentColor: string;
}

export interface SpecialActivationBanner {
  id: number;
  playerIndex: 0 | 1;
  fighterName: string;
  moveName: string;
  color: string;
}

export interface HudSnapshot {
  round: number;
  timer: number;
  isInfiniteTimer: boolean;
  phase: 'INTRO' | 'FIGHTING' | 'ULTIMATE' | 'ROUND_END' | 'MATCH_END';
  bannerText: string;
  bannerSubtext: string;
  bannerKey: number;
  ultimateActorName: string;
  ultimateName: string;
  ultimateSubtitle: string;
  ultimateColor: string;
  ultimateActorPortrait: string;
  environmentalEvent: string;
  lastSpecial: SpecialActivationBanner | null;
  p1: FighterHudState;
  p2: FighterHudState;
}

export interface FighterHudState {
  id: string;
  name: string;
  portraitUrl: string;
  accentColor: string;
  health: number;
  maxHealth: number;
  displayHealth: number;
  meter: number;
  roundsWon: number;
  comboCount: number;
  maxCombo: number;
  action: FighterAction;
  nextAbilityName: string;
  nextAbilityReady: boolean;
  nextAbilityCooldown: number;
  nextAbilityCost: number;
  abilities: Array<{
    id: string;
    name: string;
    cooldown: number;
    maxCooldown: number;
    cost: number;
    isNext: boolean;
  }>;
  statusLabels: string[];
  waxStripsCount: number;
  angerActive: boolean;
  isAI: boolean;
}

export interface MatchEndData {
  winnerIndex: 0 | 1;
  winnerDef: FighterDef;
  loserDef: FighterDef;
  winnerIsAI: boolean;
  arena: ArenaDef;
  p1Rounds: number;
  p2Rounds: number;
  p1MaxCombo: number;
  p2MaxCombo: number;
  p1Damage: number;
  p2Damage: number;
  specialInteractionTriggered?: string;
}
