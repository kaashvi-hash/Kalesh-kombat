import type {
  AbilityDef,
  ArenaDef,
  BikeSequenceState,
  ButterIllusion,
  FighterDef,
  FighterHudState,
  FighterRuntimeState,
  FloatingCallout,
  GameSettings,
  HazardZone,
  HudSnapshot,
  MatchEndData,
  Particle,
  Projectile,
  SpecialActivationBanner,
  SummonEntity,
} from '../types/game';
import { STAGE_HEIGHT, STAGE_WIDTH } from '../data/arenas';
import { findRivalry } from '../data/rivalries';
import { drawArena } from './arenaRenderer';
import {
  drawButterIllusion,
  drawFighter,
  drawHazardZone,
  drawMotorcycle,
  drawProjectile,
  drawSummon,
} from './fighterRenderer';
import { soundEngine } from './audio';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMatchEnd: (data: MatchEndData) => void;
  onRivalryUnlocked?: (rivalryId: string) => void;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  punch: boolean;
  kick: boolean;
  special: boolean;
  ultimate: boolean;
}

const GRAVITY = 1980;
const WALL_PADDING = 66;
const BAD_JOKES = [
  'WIFI? NO, BYE-FI!',
  'I ATE A CLOCK!',
  'BRO, UR PING HIGH!',
  'TOMATO BLUSHED!',
];
const CUSS_WORDS = ['#$@!%', 'BEEP!*', '@#&!!', 'CENSORED!'];
const GOSSIP_LINES = ['HE SAID WHAT?!', 'SPILLING TEA!', 'GROUP CHAT LEAK!'];
const OVERTHINK_LINES = ['WAIT, WHAT IF?', 'ARE YOU SURE?', 'WHY SO QUIET?'];

export class KaleshEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private arena: ArenaDef;
  private settings: GameSettings;
  private callbacks: EngineCallbacks;

  private p2IsAI: boolean;
  private fighters: [FighterRuntimeState, FighterRuntimeState];

  private rafId: number | null = null;
  private lastTime = 0;
  private hudEmitTimer = 0;
  private worldTime = 0;

  private round = 1;
  private roundTimer = 99;
  private phase: HudSnapshot['phase'] = 'INTRO';
  private phaseTimer = 0;
  private bannerText = 'ROUND 1';
  private bannerSubtext = 'GET READY';
  private bannerKey = 1;

  // Hitstop, camera, screen shake
  private hitstopTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private camZoom = 1;
  private camX = STAGE_WIDTH / 2;
  private camY = STAGE_HEIGHT / 2;

  // Ultimate cinematic state
  private ultimateActive: {
    actorIndex: 0 | 1;
    timer: number;
    duration: number;
    hasExecutedImpact: boolean;
    callout: string;
    name: string;
    subtitle: string;
    color: string;
    bannerOverride?: string;
  } | null = null;

  // Darinda BIKE CRUSHER animated motorcycle sequence
  private bikeSeq: BikeSequenceState | null = null;
  // Butter Paglu BUTTER UNIVERSE illusions
  private illusions: ButterIllusion[] = [];

  // Entities
  private nextEntityId = 1;
  private projectiles: Projectile[] = [];
  private summons: SummonEntity[] = [];
  private hazards: HazardZone[] = [];
  private particles: Particle[] = [];
  private callouts: FloatingCallout[] = [];

  // Environmental & Random Cameo Events
  private envCooldown = 9;
  private cameoCooldown = 12;
  private environmentalEvent = '';
  private environmentalEventTimer = 0;
  private lastSpecial: SpecialActivationBanner | null = null;
  private lastSpecialTimer = 0;
  private busTilt = 0;
  private busTiltTarget = 0;
  private lightFlicker = 1;
  private truckRumble = 0;
  private dustBoost = 0;
  private crowdExcitement = 0;

  // Rivalry tracking
  private rivalryTriggeredThisMatch = false;
  private rivalryTriggerTimer = 4.0;
  private specialInteractionTriggered: string | undefined;

  // Inputs
  private keys = new Set<string>();
  private touchP1: Partial<InputState> = {};
  private touchP2: Partial<InputState> = {};
  private prevP1: InputState = this.emptyInput();
  private prevP2: InputState = this.emptyInput();

  // AI decision timer
  private aiDecisionTimer = 0;
  private aiAttackCooldown = 0;
  private aiIntent: 'IDLE' | 'APPROACH' | 'RETREAT' | 'ATTACK' | 'BLOCK' | 'JUMP' | 'SPECIAL' = 'APPROACH';

  private destroyed = false;
  private paused = false;

  constructor(
    canvas: HTMLCanvasElement,
    p1Def: FighterDef,
    p2Def: FighterDef,
    arena: ArenaDef,
    p2IsAI: boolean,
    settings: GameSettings,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.arena = arena;
    this.p2IsAI = p2IsAI;
    this.settings = settings;
    this.callbacks = callbacks;

    this.fighters = [
      this.createFighterState(0, p1Def, false),
      this.createFighterState(1, p2Def, p2IsAI),
    ];

    this.bindEvents();
    this.startRound(1);
    soundEngine.configure(settings);
    soundEngine.startMusic(arena.musicMood);
    this.emitHud();

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public setSettings(settings: GameSettings): void {
    this.settings = settings;
    soundEngine.configure(settings);
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (!paused) {
      this.lastTime = performance.now();
    }
  }

  public setTouchInput(playerIndex: 0 | 1, patch: Partial<InputState>): void {
    if (playerIndex === 0) {
      this.touchP1 = { ...this.touchP1, ...patch };
    } else {
      this.touchP2 = { ...this.touchP2, ...patch };
    }
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    soundEngine.stopMusic();
  }

  private emptyInput(): InputState {
    return {
      left: false,
      right: false,
      up: false,
      down: false,
      punch: false,
      kick: false,
      special: false,
      ultimate: false,
    };
  }

  private createFighterState(playerIndex: 0 | 1, def: FighterDef, isAI: boolean): FighterRuntimeState {
    const groundY = STAGE_HEIGHT * this.arena.groundYRatio;
    const cooldowns: Record<string, number> = {};
    def.abilities.forEach((a) => {
      cooldowns[a.id] = 0;
    });
    return {
      playerIndex,
      def,
      x: playerIndex === 0 ? 320 : STAGE_WIDTH - 320,
      y: groundY,
      vx: 0,
      vy: 0,
      facing: playerIndex === 0 ? 1 : -1,
      health: def.maxHealth,
      displayHealth: def.maxHealth,
      meter: 40,
      action: 'IDLE',
      actionTimer: 0,
      actionDuration: 0,
      hasHitCurrentAction: false,
      hitstunTimer: 0,
      statusTimer: 0,
      invulnTimer: 0,
      flashTimer: 0,
      comboCount: 0,
      comboTimer: 0,
      maxCombo: 0,
      nextAbilityIndex: 0,
      cooldowns,
      angerModeTimer: 0,
      ignoreModeTimer: 0,
      waxStripsCount: 0,
      poisonTimer: 0,
      poisonTickTimer: 0,
      dodgeFlashTimer: 0,
      animTime: playerIndex * 1.4,
      roundsWon: 0,
      totalDamageDealt: 0,
      isAI,
      lastTapDir: 0,
      lastTapTime: 0,
    };
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    const gameCodes = [
      'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG', 'KeyH', 'KeyQ', 'Space',
      'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyJ', 'KeyK', 'KeyL', 'Enter',
    ];
    if (gameCodes.includes(code)) {
      e.preventDefault();
    }
    soundEngine.unlock();

    if (!e.repeat && this.phase === 'FIGHTING') {
      if (code === 'KeyA' || code === 'KeyD') {
        this.checkDoubleTapDodge(this.fighters[0], code === 'KeyA' ? -1 : 1);
      } else if (code === 'KeyQ') {
        this.triggerDodge(this.fighters[0], this.fighters[0].facing === 1 ? -1 : 1);
      } else if (!this.p2IsAI && (code === 'ArrowLeft' || code === 'ArrowRight')) {
        this.checkDoubleTapDodge(this.fighters[1], code === 'ArrowLeft' ? -1 : 1);
      }
    }

    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private checkDoubleTapDodge(f: FighterRuntimeState, dir: -1 | 1): void {
    const now = this.worldTime;
    if (f.lastTapDir === dir && now - f.lastTapTime < 0.24) {
      this.triggerDodge(f, dir);
      f.lastTapDir = 0;
    } else {
      f.lastTapDir = dir;
      f.lastTapTime = now;
    }
  }

  private startRound(roundNum: number): void {
    this.round = roundNum;
    this.roundTimer = this.settings.roundTimeSec > 0 ? this.settings.roundTimeSec : 99;
    this.phase = 'INTRO';
    this.phaseTimer = 1.9;
    this.bannerText = `ROUND ${roundNum}`;
    this.bannerSubtext = this.arena.name;
    this.bannerKey++;
    this.ultimateActive = null;
    this.bikeSeq = null;
    this.illusions = [];

    this.projectiles = [];
    this.summons = [];
    this.hazards = [];
    this.particles = [];
    this.callouts = [];
    this.busTilt = 0;
    this.busTiltTarget = 0;
    this.envCooldown = 8.5;
    this.cameoCooldown = 11.5;
    this.rivalryTriggerTimer = 3.2;
    this.environmentalEvent = '';

    const groundY = STAGE_HEIGHT * this.arena.groundYRatio;
    this.fighters.forEach((f, idx) => {
      f.x = idx === 0 ? 320 : STAGE_WIDTH - 320;
      f.y = groundY;
      f.vx = 0;
      f.vy = 0;
      f.facing = idx === 0 ? 1 : -1;
      f.health = f.def.maxHealth;
      f.displayHealth = f.def.maxHealth;
      f.action = 'IDLE';
      f.actionTimer = 0;
      f.hitstunTimer = 0;
      f.statusTimer = 0;
      f.invulnTimer = 0;
      f.waxStripsCount = 0;
      f.angerModeTimer = 0;
      f.ignoreModeTimer = 0;
      f.poisonTimer = 0;
      f.comboCount = 0;
      f.speechBubble = {
        text: f.def.dialogues.intro,
        timer: 1.9,
        color: f.def.palette.primary,
      };
      if (roundNum === 1) {
        f.meter = 40;
      } else {
        f.meter = Math.min(100, Math.max(45, f.meter));
      }
      Object.keys(f.cooldowns).forEach((k) => {
        f.cooldowns[k] = 0;
      });
    });

    soundEngine.playRoundStart(false);
    this.emitHud();
  }

  private readPlayerInput(playerIndex: 0 | 1): InputState {
    if (playerIndex === 0) {
      return {
        left: this.keys.has('KeyA') || Boolean(this.touchP1.left),
        right: this.keys.has('KeyD') || Boolean(this.touchP1.right),
        up: this.keys.has('KeyW') || Boolean(this.touchP1.up),
        down: this.keys.has('KeyS') || Boolean(this.touchP1.down),
        punch: this.keys.has('KeyF') || Boolean(this.touchP1.punch),
        kick: this.keys.has('KeyG') || Boolean(this.touchP1.kick),
        special: this.keys.has('KeyH') || Boolean(this.touchP1.special),
        ultimate: this.keys.has('Space') || Boolean(this.touchP1.ultimate),
      };
    }
    return {
      left: this.keys.has('ArrowLeft') || Boolean(this.touchP2.left),
      right: this.keys.has('ArrowRight') || Boolean(this.touchP2.right),
      up: this.keys.has('ArrowUp') || Boolean(this.touchP2.up),
      down: this.keys.has('ArrowDown') || Boolean(this.touchP2.down),
      punch: this.keys.has('KeyJ') || Boolean(this.touchP2.punch),
      kick: this.keys.has('KeyK') || Boolean(this.touchP2.kick),
      special: this.keys.has('KeyL') || Boolean(this.touchP2.special),
      ultimate: this.keys.has('Enter') || Boolean(this.touchP2.ultimate),
    };
  }

  private computeAIInput(dt: number): InputState {
    const me = this.fighters[1];
    const opp = this.fighters[0];
    const input = this.emptyInput();
    if (this.phase !== 'FIGHTING') return input;

    const dx = opp.x - me.x;
    const dist = Math.abs(dx);
    const dirRight = dx > 0;

    const diff = this.settings.difficulty;
    const aggression = diff === 'EASY' ? 0.22 : diff === 'NORMAL' ? 0.4 : 0.62;
    const decisionGap = diff === 'EASY' ? 0.78 : diff === 'NORMAL' ? 0.52 : 0.3;
    const attackGap = diff === 'EASY' ? 1.25 : diff === 'NORMAL' ? 0.88 : 0.54;
    const blockChance = diff === 'EASY' ? 0.12 : diff === 'NORMAL' ? 0.2 : 0.32;

    this.aiDecisionTimer -= dt;
    this.aiAttackCooldown = Math.max(0, this.aiAttackCooldown - dt);

    if (this.aiDecisionTimer <= 0) {
      this.aiDecisionTimer = decisionGap + Math.random() * 0.22;

      const roll = Math.random();
      const isOppAttacking = ['PUNCH', 'KICK', 'SPECIAL'].includes(opp.action);

      // CPU only fires Ultimate occasionally with a fair cooldown window
      if (me.meter >= 100 && dist < 500 && this.aiAttackCooldown <= 0 && roll < aggression * 0.32) {
        input.ultimate = true;
        this.aiAttackCooldown = 1.6;
        this.aiIntent = 'RETREAT';
        return input;
      }

      if (isOppAttacking && dist < 175 && roll < blockChance) {
        this.aiIntent = 'BLOCK';
      } else if (roll < 0.22 - aggression * 0.12) {
        // Breather pause so players get fun combo openings
        this.aiIntent = 'IDLE';
      } else if (dist > 290) {
        this.aiIntent = roll < aggression * 0.24 ? 'SPECIAL' : roll < 0.82 ? 'APPROACH' : 'IDLE';
      } else if (dist > 140) {
        this.aiIntent = roll < 0.48 ? 'APPROACH' : roll < 0.66 ? 'SPECIAL' : roll < 0.86 ? 'RETREAT' : 'IDLE';
      } else {
        this.aiIntent = roll < 0.46 ? 'ATTACK' : roll < 0.6 ? 'SPECIAL' : roll < 0.78 ? 'RETREAT' : 'IDLE';
      }
    }

    if (this.aiIntent === 'APPROACH') {
      input.right = dirRight;
      input.left = !dirRight;
    } else if (this.aiIntent === 'RETREAT') {
      input.right = !dirRight;
      input.left = dirRight;
    } else if (this.aiIntent === 'BLOCK') {
      input.down = true;
    } else if (this.aiIntent === 'JUMP') {
      input.up = true;
      input.right = dirRight;
      input.left = !dirRight;
    } else if (this.aiIntent === 'ATTACK' && dist < 145 && this.aiAttackCooldown <= 0) {
      if (Math.random() < 0.6) input.punch = true;
      else input.kick = true;
      this.aiAttackCooldown = attackGap + Math.random() * 0.35;
      this.aiIntent = 'IDLE';
    } else if (this.aiIntent === 'SPECIAL' && this.aiAttackCooldown <= 0) {
      input.special = true;
      this.aiAttackCooldown = attackGap * 1.45 + Math.random() * 0.45;
      this.aiIntent = 'RETREAT';
    }

    return input;
  }

  private loop = (now: number): void => {
    if (this.destroyed) return;
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (!this.paused) {
      this.update(rawDt);
      this.render();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(rawDt: number): void {
    this.worldTime += rawDt;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= rawDt;
      this.updateParticles(rawDt * 0.2);
      return;
    }

    const timeScale = this.ultimateActive
      ? this.bikeSeq
        ? this.bikeSeq.stage === 'PINNED'
          ? 0.45
          : 0.9
        : this.ultimateActive.timer < this.ultimateActive.duration * 0.45
        ? 0.28
        : 0.65
      : 1;
    const dt = rawDt * timeScale;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);
    }
    this.crowdExcitement = Math.max(0, this.crowdExcitement - rawDt * 0.28);

    this.updateEnvironment(rawDt, dt);
    this.updateRandomCameos(dt);

    // Phase management
    if (this.phase === 'INTRO') {
      this.phaseTimer -= rawDt;
      if (this.phaseTimer <= 0.85 && this.bannerText !== 'FIGHT!') {
        this.bannerText = 'FIGHT!';
        this.bannerSubtext = 'START THE KALESH';
        this.bannerKey++;
        soundEngine.playRoundStart(true);
        const speaker = this.fighters[0];
        soundEngine.speakLine(speaker.def.dialogues.intro, speaker.def.voice);
      }
      if (this.phaseTimer <= 0) {
        this.phase = 'FIGHTING';
        this.bannerText = '';
        this.bannerSubtext = '';
      }
    } else if (this.phase === 'FIGHTING') {
      if (this.settings.roundTimeSec > 0) {
        this.roundTimer = Math.max(0, this.roundTimer - rawDt);
        if (this.roundTimer <= 0) this.handleTimeOver();
      }

      // Check secret rivalry event trigger once per match!
      if (!this.rivalryTriggeredThisMatch) {
        this.rivalryTriggerTimer -= rawDt;
        if (this.rivalryTriggerTimer <= 0) {
          this.tryTriggerSecretRivalry();
        }
      }

      const p1In = this.readPlayerInput(0);
      const p2In = this.p2IsAI ? this.computeAIInput(rawDt) : this.readPlayerInput(1);

      this.processFighterInput(this.fighters[0], p1In, this.prevP1);
      this.processFighterInput(this.fighters[1], p2In, this.prevP2);
      this.prevP1 = p1In;
      this.prevP2 = p2In;
    } else if (this.phase === 'ULTIMATE' && this.ultimateActive) {
      this.ultimateActive.timer += rawDt;
      const actor = this.fighters[this.ultimateActive.actorIndex];
      const target = this.fighters[actor.playerIndex === 0 ? 1 : 0];

      // Handle Darinda's custom animated BIKE CRUSHER sequence!
      if (this.bikeSeq) {
        this.updateBikeSequence(rawDt, actor, target);
      } else {
        const progress = this.ultimateActive.timer / this.ultimateActive.duration;
        if (progress >= 0.45 && !this.ultimateActive.hasExecutedImpact) {
          this.ultimateActive.hasExecutedImpact = true;
          this.executeUltimateImpact(actor, target);
        }
        if (progress >= 1) {
          this.endUltimate(actor, target);
        }
      }
    } else if (this.phase === 'ROUND_END') {
      this.phaseTimer -= rawDt;
      if (this.phaseTimer <= 0) {
        const [p1, p2] = this.fighters;
        if (p1.roundsWon >= 2 || p2.roundsWon >= 2) this.finishMatch();
        else this.startRound(this.round + 1);
      }
    }

    this.fighters.forEach((f) => this.updateFighter(f, dt));

    if (this.phase === 'FIGHTING') {
      const [f0, f1] = this.fighters;
      if (this.canTurn(f0)) f0.facing = f1.x >= f0.x ? 1 : -1;
      if (this.canTurn(f1)) f1.facing = f0.x >= f1.x ? 1 : -1;

      const minSep = (f0.def.width + f1.def.width) * 0.45;
      const diff = f1.x - f0.x;
      if (Math.abs(diff) < minSep && Math.abs(f0.y - f1.y) < 100) {
        const push = (minSep - Math.abs(diff)) * 0.5;
        const sign = diff >= 0 ? 1 : -1;
        f0.x -= sign * push;
        f1.x += sign * push;
      }

      this.checkMeleeHits(f0, f1);
      this.checkMeleeHits(f1, f0);
    }

    this.updateProjectiles(dt);
    this.updateSummons(dt);
    this.updateHazards(dt);
    this.updateIllusions(rawDt);
    this.updateParticles(rawDt);
    this.updateCallouts(rawDt);
    this.updateCamera(rawDt);

    if (this.phase === 'FIGHTING') {
      this.fighters.forEach((f) => {
        f.meter = Math.min(100, f.meter + rawDt * 2.4);
      });
    }

    this.hudEmitTimer += rawDt;
    if (this.hudEmitTimer >= 0.045) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private endUltimate(actor: FighterRuntimeState, target: FighterRuntimeState): void {
    this.ultimateActive = null;
    this.bikeSeq = null;
    if (target.health <= 0) {
      this.triggerRoundEnd(actor.playerIndex, actor.def.ultimate.bannerOverride || 'K.O.!');
    } else {
      this.phase = 'FIGHTING';
      actor.action = 'IDLE';
      if (target.action === 'PINNED_BIKE') target.action = 'IDLE';
    }
  }

  private updateBikeSequence(
    rawDt: number,
    actor: FighterRuntimeState,
    target: FighterRuntimeState
  ): void {
    const bike = this.bikeSeq;
    if (!bike) return;
    bike.timer += rawDt;
    const groundY = STAGE_HEIGHT * this.arena.groundYRatio;

    if (bike.stage === 'ENTER') {
      bike.x += bike.facing * 1180 * rawDt;
      if (Math.random() < 0.7) {
        this.spawnParticles(bike.x - bike.facing * 95, groundY - 12, '#D4AF37', 1, 'CIRCLE');
      }
      if ((bike.facing === 1 && bike.x >= bike.targetX - 18) || (bike.facing === -1 && bike.x <= bike.targetX + 18)) {
        bike.x = bike.targetX;
        bike.stage = 'PINNED';
        bike.timer = 0;
        soundEngine.playMotorcycleCrash();
        target.action = 'PINNED_BIKE';
        target.actionTimer = 2.1;
        target.actionDuration = 2.1;
        this.applyDamage(actor, target, actor.def.ultimate.damage, 0.9, 0, 'DARINDA WINS THE ROAD RAGE!', true);
        this.spawnParticles(target.x, groundY - 30, '#F59E0B', 32, 'SPARK');
        this.spawnParticles(target.x, groundY - 10, '#E2E8F0', 20, 'CIRCLE');
        this.triggerShake(0.55, 22);
      }
    } else if (bike.stage === 'PINNED') {
      if (Math.random() < 0.5) {
        this.spawnParticles(bike.x, groundY - 18, '#FACC15', 1, 'SPARK');
      }
      if (bike.timer >= 0.95) {
        bike.stage = 'POSE';
        bike.timer = 0;
        actor.x = Math.max(WALL_PADDING + 40, Math.min(STAGE_WIDTH - WALL_PADDING - 40, bike.x - bike.facing * 120));
        actor.facing = target.x >= actor.x ? 1 : -1;
        actor.action = 'FLIRT_POSE';
        actor.speechBubble = { text: 'DARINDA WINS THE ROAD RAGE!', timer: 1.5, color: '#D4AF37' };
        this.spawnParticles(actor.x, actor.y - actor.def.height + 10, '#FB7185', 18, 'HEART');
        soundEngine.speakLine('Darinda wins the road rage!', actor.def.voice);
      }
    } else if (bike.stage === 'POSE') {
      if (bike.timer >= 1.25) {
        this.endUltimate(actor, target);
      }
    }
  }

  private tryTriggerSecretRivalry(): void {
    const [p1, p2] = this.fighters;
    const rivalry = findRivalry(p1.def.id, p2.def.id);
    if (!rivalry) return;

    this.rivalryTriggeredThisMatch = true;
    this.specialInteractionTriggered = `${rivalry.title}: ${rivalry.bannerText}`;
    this.callbacks.onRivalryUnlocked?.(rivalry.id);

    const groundY = STAGE_HEIGHT * this.arena.groundYRatio;
    const aIdx = p1.def.id === rivalry.fighters[0] ? 0 : 1;
    const fA = this.fighters[aIdx];
    const fB = this.fighters[aIdx === 0 ? 1 : 0];

    fA.speechBubble = { text: rivalry.lineA, timer: 2.1, color: rivalry.accentColor };
    fB.speechBubble = { text: rivalry.lineB, timer: 2.1, color: fB.def.palette.primary };
    this.environmentalEvent = `${rivalry.title} · ${rivalry.bannerText}`;
    this.environmentalEventTimer = 3.0;
    this.crowdExcitement = 1;
    soundEngine.speakLine(rivalry.lineB, fB.def.voice);

    switch (rivalry.id) {
      case 'darinda_vs_butter': {
        // Darinda flirts -> Butter ignores, teleports behind & attacks with "NOT AGAIN!"
        fB.x = Math.max(WALL_PADDING, Math.min(STAGE_WIDTH - WALL_PADDING, fA.x - fA.facing * 95));
        fB.facing = fA.x >= fB.x ? 1 : -1;
        fB.dodgeFlashTimer = 0.7;
        this.spawnParticles(fB.x, groundY - 80, '#38BDF8', 18, 'SPARK');
        this.applyDamage(fB, fA, 48, 0.45, 220, 'NOT AGAIN!');
        break;
      }
      case 'anjo_vs_vatsal': {
        // Ramakant and Sahil collide center stage!
        this.summons.push(
          {
            id: this.nextEntityId++,
            ownerIndex: fA.playerIndex,
            name: 'RAMAKANT',
            kind: 'RAMAKANT',
            x: fA.x + fA.facing * 30,
            y: groundY,
            vx: fA.facing * 620,
            facing: fA.facing,
            life: 1.4,
            maxLife: 1.4,
            hasHit: true,
            color: '#E11D48',
          },
          {
            id: this.nextEntityId++,
            ownerIndex: fB.playerIndex,
            name: 'SAHIL',
            kind: 'SAHIL',
            x: fB.x + fB.facing * 30,
            y: groundY,
            vx: fB.facing * 620,
            facing: fB.facing,
            life: 1.4,
            maxLife: 1.4,
            hasHit: true,
            color: '#10B981',
          }
        );
        this.spawnCallout(STAGE_WIDTH / 2, groundY - 190, 'RAMAKANT VS SAHIL!', '#D4AF37', 1.25);
        soundEngine.playSpecial('SUMMON');
        break;
      }
      case 'nonni_vs_butter': {
        // Nonni records -> Butter throws boomerang phone
        soundEngine.playSpecial('CAMERA');
        this.projectiles.push({
          id: this.nextEntityId++,
          ownerIndex: fB.playerIndex,
          x: fB.x + fB.facing * 45,
          y: fB.y - 95,
          vx: fB.facing * 660,
          vy: 0,
          radius: 18,
          kind: 'PHONE_BOOMERANG',
          color: '#38BDF8',
          damage: 54,
          stunSec: 0.4,
          life: 1.6,
          maxLife: 1.6,
          returning: false,
          hitTargets: [],
        });
        break;
      }
      case 'kashvi_vs_anjo': {
        // Double Kalesh combined shockwave!
        const midX = (fA.x + fB.x) / 2;
        this.hazards.push({
          id: this.nextEntityId++,
          ownerIndex: fA.playerIndex,
          kind: 'DOUBLE_KALESH',
          x: midX,
          y: groundY - 90,
          radius: 36,
          maxRadius: 290,
          life: 0.9,
          maxLife: 0.9,
          color: '#D4AF37',
          tickTimer: 0,
          damagePerTick: 0,
        });
        this.triggerShake(0.42, 16);
        this.spawnParticles(midX, groundY - 90, '#D4AF37', 28, 'SPARK');
        soundEngine.playUltimateTrigger();
        break;
      }
      case 'vatsal_vs_darinda': {
        // Audience reacts and bonks the loser with a surprise bouquet/chappal!
        const loser = Math.random() < 0.5 ? fA : fB;
        const winner = loser === fA ? fB : fA;
        soundEngine.playCrowdCheer();
        this.applyDamage(winner, loser, 42, 0.5, 220, 'AUDIENCE BOOED!');
        this.spawnParticles(winner.x, winner.y - 120, '#F59E0B', 16, 'HEART');
        break;
      }
      case 'nonni_vs_kashvi': {
        // Odour cloud vs Waxing Apocalypse!
        this.hazards.push({
          id: this.nextEntityId++,
          ownerIndex: fA.playerIndex,
          kind: 'ODOUR_CLOUD',
          x: (fA.x + fB.x) / 2,
          y: groundY - 68,
          radius: 120,
          maxRadius: 140,
          life: 2.8,
          maxLife: 2.8,
          color: '#84CC16',
          tickTimer: 0.3,
          damagePerTick: 18,
        });
        for (let i = 0; i < 3; i++) {
          this.projectiles.push({
            id: this.nextEntityId++,
            ownerIndex: fB.playerIndex,
            x: fB.x + fB.facing * (38 + i * 16),
            y: fB.y - 80 - i * 18,
            vx: fB.facing * 600,
            vy: -20 + i * 18,
            radius: 16,
            kind: 'WAX_STRIP',
            color: '#F472B6',
            damage: 18,
            stunSec: 0.2,
            applyWax: true,
            life: 1.3,
            maxLife: 1.3,
            hitTargets: [],
          });
        }
        break;
      }
    }
  }

  private updateRandomCameos(dt: number): void {
    if (this.phase !== 'FIGHTING') return;
    this.cameoCooldown -= dt;
    if (this.cameoCooldown > 0) return;
    this.cameoCooldown = 14 + Math.random() * 8;

    const groundY = STAGE_HEIGHT * this.arena.groundYRatio;
    const roll = Math.random();
    const fromLeft = Math.random() < 0.5;
    const dir: 1 | -1 = fromLeft ? 1 : -1;

    if (roll < 0.22) {
      this.environmentalEvent = 'CAMEO: RAMAKANT RUSHES THROUGH!';
      this.environmentalEventTimer = 2.4;
      this.summons.push({
        id: this.nextEntityId++,
        ownerIndex: -1,
        name: 'RAMAKANT',
        kind: 'RAMAKANT',
        x: fromLeft ? -60 : STAGE_WIDTH + 60,
        y: groundY,
        vx: dir * 680,
        facing: dir,
        life: 2.3,
        maxLife: 2.3,
        hasHit: true,
        color: '#E11D48',
      });
    } else if (roll < 0.44) {
      this.environmentalEvent = 'CAMEO: SAHIL CHEERS THE CROWD!';
      this.environmentalEventTimer = 2.4;
      this.summons.push({
        id: this.nextEntityId++,
        ownerIndex: -1,
        name: 'SAHIL',
        kind: 'SAHIL',
        x: fromLeft ? -60 : STAGE_WIDTH + 60,
        y: groundY,
        vx: dir * 620,
        facing: dir,
        life: 2.4,
        maxLife: 2.4,
        hasHit: true,
        color: '#10B981',
      });
    } else if (roll < 0.64) {
      this.environmentalEvent = 'CAMEO: DARINDA’S BIKE PASSES BY!';
      this.environmentalEventTimer = 2.4;
      soundEngine.playMotorcycleRev();
      this.summons.push({
        id: this.nextEntityId++,
        ownerIndex: -1,
        name: 'BIKE',
        kind: 'MOTORCYCLE_CAMEO',
        x: fromLeft ? -140 : STAGE_WIDTH + 140,
        y: groundY,
        vx: dir * 920,
        facing: dir,
        life: 2.0,
        maxLife: 2.0,
        hasHit: true,
        color: '#D4AF37',
      });
    } else if (roll < 0.82) {
      this.environmentalEvent = 'CAMEO: BUTTER’S PHONE RINGS!';
      this.environmentalEventTimer = 2.2;
      soundEngine.playPhoneRing();
      this.fighters.forEach((f) => {
        if (f.def.id === 'butter_paglu') f.meter = Math.min(100, f.meter + 12);
      });
    } else {
      this.environmentalEvent = 'CROWD GOES WILD!';
      this.environmentalEventTimer = 2.2;
      this.crowdExcitement = 1;
      soundEngine.playCrowdCheer();
      this.spawnParticles(STAGE_WIDTH / 2, 160, '#D4AF37', 22, 'STAR');
    }
  }

  private canTurn(f: FighterRuntimeState): boolean {
    return ['IDLE', 'WALK', 'JUMP', 'BLOCK'].includes(f.action);
  }

  private isActionLocked(f: FighterRuntimeState): boolean {
    return [
      'PUNCH', 'KICK', 'SPECIAL', 'ULTIMATE', 'DODGE', 'HITSTUN', 'CRAWL',
      'FLIRT_POSE', 'PINNED_BIKE', 'STUNNED', 'DANCING', 'SURRENDER', 'SLEEP_TRAP',
      'FEARED', 'DISTRACTED', 'KO', 'VICTORY',
    ].includes(f.action);
  }

  private triggerDodge(f: FighterRuntimeState, dir: -1 | 1): void {
    if (this.isActionLocked(f)) return;
    f.action = 'DODGE';
    f.actionDuration = 0.28;
    f.actionTimer = 0.28;
    f.invulnTimer = 0.26;
    f.dodgeFlashTimer = 0.35;
    f.vx = dir * 720;
    soundEngine.playDodge();
    this.spawnParticles(f.x, f.y - f.def.height * 0.5, f.def.palette.accent, 6, 'SPARK');
  }

  private processFighterInput(f: FighterRuntimeState, input: InputState, prev: InputState): void {
    const groundY = STAGE_HEIGHT * this.arena.groundYRatio;

    if (
      input.ultimate &&
      !prev.ultimate &&
      f.meter >= 100 &&
      !['KO', 'STUNNED', 'SLEEP_TRAP', 'DANCING', 'PINNED_BIKE'].includes(f.action)
    ) {
      this.activateUltimate(f);
      return;
    }

    if (this.isActionLocked(f)) return;

    if (input.down && f.y >= groundY - 2) {
      f.action = 'BLOCK';
      f.vx = 0;
      return;
    } else if (f.action === 'BLOCK') {
      f.action = 'IDLE';
    }

    if (input.up && f.y >= groundY - 2) {
      f.vy = f.def.jumpVelocity;
      f.action = 'JUMP';
      soundEngine.playJump();
      this.spawnParticles(f.x, groundY, '#E2E8F0', 5, 'CIRCLE');
    }

    if (input.punch && !prev.punch) {
      f.action = 'PUNCH';
      f.actionDuration = 0.25;
      f.actionTimer = 0.25;
      f.hasHitCurrentAction = false;
      f.vx = f.facing * 120;
      soundEngine.playPunch();
      return;
    }
    if (input.kick && !prev.kick) {
      f.action = 'KICK';
      f.actionDuration = 0.36;
      f.actionTimer = 0.36;
      f.hasHitCurrentAction = false;
      f.vx = f.facing * 170;
      soundEngine.playKick();
      return;
    }
    if (input.special && !prev.special) {
      this.tryUseNextSpecial(f);
      return;
    }

    if (input.left && !input.right) {
      f.vx = -f.def.moveSpeed;
      if (f.y >= groundY - 2) f.action = 'WALK';
    } else if (input.right && !input.left) {
      f.vx = f.def.moveSpeed;
      if (f.y >= groundY - 2) f.action = 'WALK';
    } else {
      f.vx = 0;
      if (f.y >= groundY - 2) f.action = 'IDLE';
    }
  }

  private tryUseNextSpecial(f: FighterRuntimeState): void {
    const abilities = f.def.abilities;
    let chosen: AbilityDef | null = null;
    let chosenIdx = f.nextAbilityIndex;
    for (let i = 0; i < abilities.length; i++) {
      const idx = (f.nextAbilityIndex + i) % abilities.length;
      const ab = abilities[idx];
      if ((f.cooldowns[ab.id] ?? 0) <= 0 && f.meter >= ab.meterCost) {
        chosen = ab;
        chosenIdx = idx;
        break;
      }
    }

    if (!chosen) {
      this.spawnCallout(f.x, f.y - f.def.height - 20, 'COOLING DOWN', '#94A3B8', 0.8);
      return;
    }

    f.nextAbilityIndex = (chosenIdx + 1) % abilities.length;
    f.cooldowns[chosen.id] = chosen.cooldownSec;
    f.meter = Math.max(0, f.meter - chosen.meterCost);
    f.action = 'SPECIAL';
    f.actionDuration = 0.44;
    f.actionTimer = 0.44;
    f.hasHitCurrentAction = true;
    f.vx = 0;

    const opp = this.fighters[f.playerIndex === 0 ? 1 : 0];
    this.executeAbility(f, opp, chosen);
  }

  private executeAbility(f: FighterRuntimeState, opp: FighterRuntimeState, ab: AbilityDef): void {
    const groundY = STAGE_HEIGHT * this.arena.groundYRatio;
    const dist = Math.abs(opp.x - f.x);

    f.speechBubble = { text: ab.callout, timer: 1.5, color: ab.color };
    this.lastSpecial = {
      id: this.nextEntityId++,
      playerIndex: f.playerIndex,
      fighterName: f.def.name,
      moveName: ab.name,
      color: ab.color,
    };
    this.lastSpecialTimer = 1.6;
    this.crowdExcitement = Math.min(1, this.crowdExcitement + 0.3);
    if (Math.random() < 0.45) soundEngine.speakLine(ab.callout, f.def.voice);

    switch (ab.kind) {
      case 'SUMMON': {
        soundEngine.playSpecial('SUMMON');
        const spawnX = f.facing === 1 ? -70 : STAGE_WIDTH + 70;
        this.summons.push({
          id: this.nextEntityId++,
          ownerIndex: f.playerIndex,
          name: ab.summonName || 'ALLY',
          kind: ab.summonName === 'SAHIL' ? 'SAHIL' : 'RAMAKANT',
          x: spawnX,
          y: groundY,
          vx: f.facing * 910,
          facing: f.facing,
          life: 2.0,
          maxLife: 2.0,
          hasHit: false,
          damage: ab.damage,
          color: ab.color,
        });
        this.spawnCallout(f.x, f.y - f.def.height - 24, ab.name.toUpperCase(), ab.color, 1.05);
        break;
      }

      case 'AOE_STORM': {
        soundEngine.playSpecial();
        this.hazards.push({
          id: this.nextEntityId++,
          ownerIndex: f.playerIndex,
          kind: 'KALESH_STORM',
          x: f.x,
          y: f.y - 80,
          radius: 40,
          maxRadius: ab.range,
          life: 0.75,
          maxLife: 0.75,
          color: ab.color,
          tickTimer: 0,
          damagePerTick: ab.damage,
        });
        if (dist <= ab.range) {
          this.applyDamage(f, opp, ab.damage, 0.45, 380, ab.name.toUpperCase());
        }
        this.triggerShake(0.28, 12);
        this.spawnParticles(f.x, f.y - 90, ab.color, 20, 'SPARK');
        break;
      }

      case 'STUN_GAZE': {
        soundEngine.playSpecial();
        this.projectiles.push({
          id: this.nextEntityId++,
          ownerIndex: f.playerIndex,
          x: f.x + f.facing * 42,
          y: f.y - f.def.height + 28,
          vx: f.facing * 690,
          vy: 0,
          radius: 20,
          kind: 'SIDE_EYE',
          color: ab.color,
          damage: ab.damage,
          stunSec:
            ab.vsGenderBonus && opp.def.gender === ab.vsGenderBonus.gender
              ? 0.9 + ab.vsGenderBonus.stunBonusSec
              : 0.9,
          life: 1.2,
          maxLife: 1.2,
          hitTargets: [],
        });
        if (ab.vsGenderBonus && opp.def.gender === ab.vsGenderBonus.gender) {
          this.spawnCallout(opp.x, opp.y - opp.def.height - 30, ab.vsGenderBonus.callout, '#FB7185', 1.15);
        }
        break;
      }

      case 'DISTRACT': {
        if (f.def.id === 'vatsal_tarzan') {
          this.summons.push({
            id: this.nextEntityId++,
            ownerIndex: f.playerIndex,
            name: 'FANGIRLS',
            kind: 'FANGIRLS',
            x: f.x + f.facing * 80,
            y: groundY,
            vx: 0,
            facing: f.facing,
            life: 1.5,
            maxLife: 1.5,
            hasHit: false,
            color: ab.color,
          });
          soundEngine.playSpecial();
        } else if (f.def.id === 'nonni') {
          soundEngine.playSpecial('CAMERA');
          this.projectiles.push({
            id: this.nextEntityId++,
            ownerIndex: f.playerIndex,
            x: f.x + f.facing * 45,
            y: f.y - f.def.height + 44,
            vx: f.facing * 640,
            vy: 0,
            radius: 18,
            kind: 'CAMERA_FLASH',
            color: ab.color,
            damage: ab.damage,
            stunSec: 0,
            distractSec: 1.35,
            life: 1.1,
            maxLife: 1.1,
            hitTargets: [],
          });
        } else {
          soundEngine.playSpecial();
          this.projectiles.push({
            id: this.nextEntityId++,
            ownerIndex: f.playerIndex,
            x: f.x + f.facing * 42,
            y: f.y - f.def.height + 34,
            vx: f.facing * 590,
            vy: -15,
            radius: 22,
            kind: 'GOSSIP_BOMB',
            text: GOSSIP_LINES[Math.floor(Math.random() * GOSSIP_LINES.length)],
            color: ab.color,
            damage: ab.damage,
            stunSec: 0,
            distractSec: 1.3,
            life: 1.35,
            maxLife: 1.35,
            hitTargets: [],
          });
        }
        break;
      }

      case 'BOOMERANG_PHONE': {
        soundEngine.playSpecial('PHONE');
        this.projectiles.push({
          id: this.nextEntityId++,
          ownerIndex: f.playerIndex,
          x: f.x + f.facing * 46,
          y: f.y - f.def.height * 0.62,
          vx: f.facing * 720,
          vy: 0,
          radius: 18,
          kind: 'PHONE_BOOMERANG',
          color: ab.color,
          damage: ab.damage,
          stunSec: 0.35,
          returning: false,
          life: 1.7,
          maxLife: 1.7,
          hitTargets: [],
        });
        break;
      }

      case 'CHAPPAL_TORNADO': {
        soundEngine.playSpecial();
        for (let i = 0; i < 4; i++) {
          this.projectiles.push({
            id: this.nextEntityId++,
            ownerIndex: f.playerIndex,
            x: f.x + f.facing * 32,
            y: f.y - 60 - i * 24,
            vx: f.facing * (540 + i * 85),
            vy: (i - 1.5) * 45,
            radius: 18,
            kind: 'CHAPPAL',
            color: '#F59E0B',
            damage: ab.damage * 0.65,
            stunSec: 0.28,
            life: 1.3,
            maxLife: 1.3,
            hitTargets: [],
          });
        }
        break;
      }

      case 'GAALI_GATLING': {
        soundEngine.playSpecial();
        for (let i = 0; i < 3; i++) {
          this.projectiles.push({
            id: this.nextEntityId++,
            ownerIndex: f.playerIndex,
            x: f.x + f.facing * (35 + i * 48),
            y: f.y - 95 + (i % 2 === 0 ? -12 : 12),
            vx: f.facing * (680 + i * 40),
            vy: 0,
            radius: 18,
            kind: 'CUSS_WORD',
            text: CUSS_WORDS[(i + Math.floor(Math.random() * 4)) % CUSS_WORDS.length],
            color: ab.color,
            damage: ab.damage,
            stunSec: 0.25,
            life: 1.25,
            maxLife: 1.25,
            hitTargets: [],
          });
        }
        break;
      }

      case 'OVERTHINKING': {
        soundEngine.playSpecial();
        for (let i = 0; i < 2; i++) {
          this.projectiles.push({
            id: this.nextEntityId++,
            ownerIndex: f.playerIndex,
            x: f.x + f.facing * (40 + i * 60),
            y: f.y - 110 + i * 26,
            vx: f.facing * 520,
            vy: -12,
            radius: 22,
            kind: 'QUESTION_BUBBLE',
            text: OVERTHINK_LINES[(i + Math.floor(Math.random() * 3)) % OVERTHINK_LINES.length],
            color: ab.color,
            damage: ab.damage,
            stunSec: 0,
            distractSec: 1.45,
            life: 1.5,
            maxLife: 1.5,
            hitTargets: [],
          });
        }
        break;
      }

      case 'TELEPORT': {
        soundEngine.playSpecial('TELEPORT');
        this.spawnParticles(f.x, f.y - 80, '#38BDF8', 16, 'SPARK');
        const targetX = opp.x - opp.facing * 92;
        f.x = Math.max(WALL_PADDING, Math.min(STAGE_WIDTH - WALL_PADDING, targetX));
        f.facing = opp.x >= f.x ? 1 : -1;
        f.dodgeFlashTimer = 0.5;
        f.invulnTimer = 0.25;
        this.spawnParticles(f.x, f.y - 80, '#D4AF37', 18, 'SPARK');
        if (Math.abs(opp.x - f.x) < 160) {
          this.applyDamage(f, opp, ab.damage, 0.35, 220, 'TELEPORT STRIKE!');
        }
        break;
      }

      case 'AUTO_DODGE': {
        soundEngine.playDodge();
        f.invulnTimer = 1.65;
        f.dodgeFlashTimer = 1.65;
        this.spawnCallout(f.x, f.y - f.def.height - 24, 'DODGE QUEEN!', ab.color, 1.05);
        this.spawnParticles(f.x, f.y - 80, ab.color, 14, 'STAR');
        break;
      }

      case 'IGNORE_MODE': {
        soundEngine.playSpecial('PHONE');
        f.ignoreModeTimer = 2.4;
        f.invulnTimer = 1.8;
        this.spawnCallout(f.x, f.y - f.def.height - 26, 'SEEN · IGNORED', '#CBD5E1', 1.1);
        break;
      }

      case 'SURRENDER_CHARM': {
        soundEngine.playSpecial();
        if (dist <= ab.range) {
          opp.action = 'SURRENDER';
          opp.actionDuration = 1.85;
          opp.actionTimer = 1.85;
          opp.vx = 0;
          this.applyDamage(f, opp, ab.damage, 0, 0, 'SURRENDERED!');
          this.spawnParticles(opp.x, opp.y - opp.def.height - 10, '#F472B6', 14, 'HEART');
        }
        break;
      }

      case 'BUFF': {
        soundEngine.playSpecial('PHONE');
        f.meter = Math.min(100, f.meter + 26);
        f.invulnTimer = 0.85;
        f.health = Math.min(f.def.maxHealth, f.health + 45);
        this.spawnParticles(f.x, f.y - 80, '#D4AF37', 12, 'STAR');
        this.spawnCallout(f.x, f.y - f.def.height - 24, '+METER · JEET BUTTER!', '#D4AF37', 1.0);
        break;
      }

      case 'DANCE_FLOOR': {
        soundEngine.playDholBurst();
        this.hazards.push({
          id: this.nextEntityId++,
          ownerIndex: f.playerIndex,
          kind: 'DANCE_FLOOR',
          x: STAGE_WIDTH / 2,
          y: groundY,
          radius: 400,
          maxRadius: 420,
          life: 3.4,
          maxLife: 3.4,
          color: '#A855F7',
          tickTimer: 0,
          damagePerTick: 0,
        });
        opp.action = 'DANCING';
        opp.actionDuration = 2.1;
        opp.actionTimer = 2.1;
        this.applyDamage(f, opp, ab.damage, 0, 0, 'DJ VATSAL TAKEOVER!');
        this.spawnParticles(opp.x, opp.y - 120, '#F59E0B', 20, 'NOTE');
        break;
      }

      case 'DANCE_BOMB': {
        soundEngine.playDholBurst();
        this.projectiles.push({
          id: this.nextEntityId++,
          ownerIndex: f.playerIndex,
          x: f.x + f.facing * 48,
          y: f.y - 90,
          vx: f.facing * 640,
          vy: 0,
          radius: 34,
          kind: 'SONIC_WAVE',
          color: '#D4AF37',
          damage: ab.damage,
          stunSec: 0.5,
          life: 1.3,
          maxLife: 1.3,
          hitTargets: [],
        });
        this.spawnParticles(f.x, f.y - 90, '#D4AF37', 18, 'NOTE');
        break;
      }

      case 'PROJECTILE': {
        let kind: Projectile['kind'] = 'JOKE_BOMB';
        let text: string | undefined;
        let speed = 600;
        let stunSec = 0.9;
        let distractSec = 0;
        if (ab.id === 'chappal_warning') {
          kind = 'CHAPPAL';
          speed = 700;
          stunSec = 0.45;
          soundEngine.playSpecial();
        } else if (ab.id === 'kashvi_phone_throw') {
          kind = 'PHONE_BOOMERANG';
          speed = 680;
          stunSec = 0.4;
          soundEngine.playSpecial('PHONE');
        } else if (ab.id === 'bad_joke_barrage') {
          kind = 'JOKE_BOMB';
          text = BAD_JOKES[Math.floor(Math.random() * BAD_JOKES.length)];
          stunSec = 1.2;
          soundEngine.playSpecial();
        } else if (ab.id === 'spit_cannon') {
          kind = 'SPIT';
          speed = 710;
          stunSec = 0.45;
          soundEngine.playSpecial('SPIT');
        } else if (ab.id === 'awkward_flirting') {
          kind = 'ROSE';
          speed = 580;
          distractSec = 1.2;
          stunSec = 0;
          soundEngine.playSpecial();
        }
        this.projectiles.push({
          id: this.nextEntityId++,
          ownerIndex: f.playerIndex,
          x: f.x + f.facing * 45,
          y: f.y - f.def.height * 0.65,
          vx: f.facing * speed,
          vy: 0,
          radius: 18,
          kind,
          text,
          color: ab.color,
          damage: ab.damage,
          stunSec,
          distractSec,
          returning: kind === 'PHONE_BOOMERANG' ? false : undefined,
          life: 1.5,
          maxLife: 1.5,
          hitTargets: [],
        });
        break;
      }

      case 'STICK_WAX': {
        soundEngine.playSpecial();
        for (let i = 0; i < 3; i++) {
          this.projectiles.push({
            id: this.nextEntityId++,
            ownerIndex: f.playerIndex,
            x: f.x + f.facing * (40 + i * 16),
            y: f.y - f.def.height * (0.45 + i * 0.14),
            vx: f.facing * (600 + i * 65),
            vy: -40 + i * 25,
            radius: 16,
            kind: 'WAX_STRIP',
            color: ab.color,
            damage: 22,
            stunSec: 0.25,
            applyWax: true,
            life: 1.35,
            maxLife: 1.35,
            hitTargets: [],
          });
        }
        break;
      }

      case 'PULL_WAX': {
        soundEngine.playSpecial('PULL_WAX');
        const strips = Math.max(1, opp.waxStripsCount);
        const totalDmg = ab.damage + (strips - 1) * 42;
        opp.waxStripsCount = 0;
        this.triggerShake(0.32, 14);
        this.applyDamage(f, opp, totalDmg, 0.95, 290, strips > 1 ? `${strips}x WAX RIP!` : 'WAX RIP!');
        this.spawnParticles(opp.x, opp.y - opp.def.height * 0.6, '#F472B6', 22, 'SPARK');
        break;
      }

      case 'POISON_CLOUD': {
        soundEngine.playSpecial('POISON_CLOUD');
        this.hazards.push({
          id: this.nextEntityId++,
          ownerIndex: f.playerIndex,
          kind: 'ODOUR_CLOUD',
          x: f.x + f.facing * 95,
          y: groundY - 68,
          radius: 145,
          maxRadius: 170,
          life: 4.5,
          maxLife: 4.5,
          color: '#84CC16',
          tickTimer: 0,
          damagePerTick: 28,
        });
        this.spawnParticles(f.x + f.facing * 75, groundY - 60, '#84CC16', 18, 'FUME');
        break;
      }

      case 'CREEPY_CRAWL': {
        soundEngine.playSpecial('CREEPY');
        f.action = 'CRAWL';
        f.actionDuration = 0.65;
        f.actionTimer = 0.65;
        f.vx = f.facing * 780;
        f.hasHitCurrentAction = false;
        break;
      }

      case 'LAP_SLEEP': {
        soundEngine.playSpecial();
        f.vx = f.facing * 680;
        if (dist <= ab.range + 90) {
          opp.action = 'SLEEP_TRAP';
          opp.actionDuration = 1.95;
          opp.actionTimer = 1.95;
          opp.vx = 0;
          this.applyDamage(f, opp, ab.damage, 0, 0, 'LAP TRAP · ZZZ!');
          this.triggerShake(0.24, 10);
        }
        break;
      }

      case 'FEAR_EYES': {
        soundEngine.playSpecial('CREEPY');
        if (dist <= ab.range) {
          opp.action = 'FEARED';
          opp.actionDuration = 1.5;
          opp.actionTimer = 1.5;
          opp.vx = f.facing * 420;
          this.applyDamage(f, opp, ab.damage, 0, 260, 'TERRIFIED!');
          this.spawnParticles(opp.x, opp.y - opp.def.height + 10, '#4ADE80', 14, 'STAR');
        }
        break;
      }

      case 'GORILLA_SMASH': {
        soundEngine.playKO();
        this.triggerShake(0.38, 16);
        this.spawnParticles(f.x + f.facing * 50, groundY - 12, '#F97316', 26, 'SPARK');
        if (dist <= ab.range) {
          this.applyDamage(f, opp, ab.damage, 0.75, 420, 'SLOUCH SLAM!');
        }
        break;
      }

      case 'GORILLA_LEAP': {
        soundEngine.playJump();
        f.vy = -780;
        f.vx = f.facing * 680;
        f.hasHitCurrentAction = false;
        f.actionDuration = 0.7;
        f.actionTimer = 0.7;
        break;
      }

      case 'CHARGE': {
        soundEngine.playSpecial('CHARGE');
        const isButter = Boolean(ab.vsCharacterBonus && opp.def.id === ab.vsCharacterBonus.characterId);
        f.vx = f.facing * (isButter ? 1080 : 940);
        f.hasHitCurrentAction = false;
        f.actionDuration = 0.56;
        f.actionTimer = 0.56;
        if (isButter) {
          opp.speechBubble = { text: 'NOT AGAIN!', timer: 1.4, color: '#D4AF37' };
        }
        this.triggerShake(0.26, 10);
        this.spawnParticles(f.x, groundY - 12, '#F97316', 14, 'CIRCLE');
        break;
      }

      case 'PERSONAL_SPACE': {
        soundEngine.playSpecial('CHARGE');
        f.x = Math.max(WALL_PADDING, Math.min(STAGE_WIDTH - WALL_PADDING, opp.x - opp.facing * 52));
        f.facing = opp.x >= f.x ? 1 : -1;
        opp.action = 'FEARED';
        opp.actionDuration = 1.35;
        opp.actionTimer = 1.35;
        this.applyDamage(f, opp, ab.damage, 0, 120, 'TOO CLOSE!');
        this.spawnParticles(opp.x, opp.y - opp.def.height * 0.6, '#A855F7', 16, 'HEART');
        break;
      }

      case 'RIZZ_BURST': {
        soundEngine.playSpecial();
        this.spawnParticles(f.x, f.y - 110, '#F43F5E', 24, 'HEART');
        if (dist <= ab.range) {
          this.applyDamage(f, opp, ab.damage, 0.6, 260, 'UNCOMFORTABLE RIZZ!');
        }
        break;
      }
    }
  }

  private activateUltimate(actor: FighterRuntimeState): void {
    const opp = this.fighters[actor.playerIndex === 0 ? 1 : 0];
    const groundY = STAGE_HEIGHT * this.arena.groundYRatio;

    actor.meter = 0;
    actor.action = 'ULTIMATE';
    actor.actionDuration = actor.def.ultimate.durationSec;
    actor.actionTimer = actor.def.ultimate.durationSec;
    actor.invulnTimer = actor.def.ultimate.durationSec + 0.3;
    actor.vx = 0;
    actor.speechBubble = { text: actor.def.ultimate.callout, timer: 1.6, color: actor.def.ultimate.color };

    this.phase = 'ULTIMATE';
    this.ultimateActive = {
      actorIndex: actor.playerIndex,
      timer: 0,
      duration: actor.def.ultimate.durationSec,
      hasExecutedImpact: false,
      callout: actor.def.ultimate.callout,
      name: actor.def.ultimate.name,
      subtitle: actor.def.ultimate.subtitle,
      color: actor.def.ultimate.color,
      bannerOverride: actor.def.ultimate.bannerOverride,
    };

    soundEngine.playUltimateTrigger();
    soundEngine.speakLine(actor.def.ultimate.callout, actor.def.voice);
    this.triggerShake(0.45, 10);
    this.crowdExcitement = 1;

    // Special Darinda BIKE CRUSHER launch!
    if (actor.def.id === 'darinda') {
      const fromLeft = actor.x <= opp.x;
      const facing: 1 | -1 = fromLeft ? 1 : -1;
      soundEngine.playMotorcycleRev();
      this.bikeSeq = {
        ownerIndex: actor.playerIndex,
        x: fromLeft ? -140 : STAGE_WIDTH + 140,
        y: groundY,
        targetX: opp.x,
        facing,
        stage: 'ENTER',
        timer: 0,
      };
    }

    // Butter Paglu illusions surround opponent!
    if (actor.def.id === 'butter_paglu') {
      this.illusions = [-140, -70, 70, 140].map((offset) => ({
        x: Math.max(WALL_PADDING, Math.min(STAGE_WIDTH - WALL_PADDING, opp.x + offset)),
        y: groundY,
        facing: offset < 0 ? 1 : -1,
        life: 2.3,
      }));
    }

    this.emitHud();
  }

  private executeUltimateImpact(actor: FighterRuntimeState, target: FighterRuntimeState): void {
    const groundY = STAGE_HEIGHT * this.arena.groundYRatio;
    const dmg = actor.def.ultimate.damage;

    switch (actor.def.id) {
      case 'anjo_kaleshan': {
        this.summons.push(
          {
            id: this.nextEntityId++,
            ownerIndex: actor.playerIndex,
            name: 'RAMAKANT',
            kind: 'RAMAKANT',
            x: actor.x + actor.facing * 40,
            y: groundY,
            vx: actor.facing * 1020,
            facing: actor.facing,
            life: 1.4,
            maxLife: 1.4,
            hasHit: true,
            color: '#E11D48',
          },
          {
            id: this.nextEntityId++,
            ownerIndex: actor.playerIndex,
            name: 'BACKUP',
            kind: 'BACKUP_CREW',
            x: actor.x - actor.facing * 40,
            y: groundY,
            vx: actor.facing * 940,
            facing: actor.facing,
            life: 1.5,
            maxLife: 1.5,
            hasHit: true,
            color: '#D4AF37',
          }
        );
        this.spawnParticles(target.x, target.y - 90, '#E11D48', 42, 'SPARK');
        break;
      }
      case 'butter_paglu': {
        actor.x = Math.max(WALL_PADDING, Math.min(STAGE_WIDTH - WALL_PADDING, target.x - target.facing * 78));
        actor.facing = target.x >= actor.x ? 1 : -1;
        target.action = 'SURRENDER';
        target.actionDuration = 1.4;
        target.actionTimer = 1.4;
        this.spawnParticles(target.x, target.y - 95, '#D4AF37', 36, 'STAR');
        break;
      }
      case 'vatsal_tarzan': {
        soundEngine.playDholBurst();
        this.hazards.push({
          id: this.nextEntityId++,
          ownerIndex: actor.playerIndex,
          kind: 'DANCE_FLOOR',
          x: STAGE_WIDTH / 2,
          y: groundY,
          radius: 420,
          maxRadius: 420,
          life: 2.8,
          maxLife: 2.8,
          color: '#D4AF37',
          tickTimer: 0,
          damagePerTick: 0,
        });
        target.action = 'DANCING';
        target.actionDuration = 1.5;
        target.actionTimer = 1.5;
        this.spawnParticles(target.x, target.y - 100, '#F59E0B', 30, 'NOTE');
        break;
      }
      case 'kashvi_idiot': {
        actor.angerModeTimer = Math.max(actor.angerModeTimer, 6.0);
        target.waxStripsCount = 0;
        soundEngine.playSpecial('PULL_WAX');
        this.spawnParticles(target.x, target.y - 95, '#F472B6', 38, 'SPARK');
        break;
      }
      case 'nonni': {
        soundEngine.playCreepyGiggle();
        actor.x = Math.max(WALL_PADDING, Math.min(STAGE_WIDTH - WALL_PADDING, target.x - target.facing * 74));
        actor.facing = target.x >= actor.x ? 1 : -1;
        this.hazards.push({
          id: this.nextEntityId++,
          ownerIndex: actor.playerIndex,
          kind: 'ODOUR_CLOUD',
          x: target.x,
          y: groundY - 75,
          radius: 220,
          maxRadius: 240,
          life: 3.5,
          maxLife: 3.5,
          color: '#84CC16',
          tickTimer: 0,
          damagePerTick: 24,
        });
        target.action = 'SLEEP_TRAP';
        target.actionDuration = 1.3;
        target.actionTimer = 1.3;
        this.spawnParticles(target.x, target.y - 90, '#84CC16', 40, 'FUME');
        break;
      }
    }

    this.applyDamage(actor, target, dmg, 0.7, 520, actor.def.ultimate.name, true);
    this.hitstopTimer = 0.13;
    this.triggerShake(0.55, 22);
  }

  private checkMeleeHits(attacker: FighterRuntimeState, defender: FighterRuntimeState): void {
    if (attacker.hasHitCurrentAction) return;
    if (!['PUNCH', 'KICK', 'SPECIAL', 'CRAWL'].includes(attacker.action)) return;
    if (attacker.action === 'SPECIAL' && attacker.def.id !== 'darinda') return;

    const progress = attacker.actionDuration > 0 ? 1 - attacker.actionTimer / attacker.actionDuration : 0;
    const activeWindow =
      attacker.action === 'SPECIAL' || attacker.action === 'CRAWL'
        ? progress > 0.1 && progress < 0.9
        : progress > 0.28 && progress < 0.72;
    if (!activeWindow) return;

    const reach = attacker.action === 'KICK' ? 128 : 112;
    const hitX = attacker.x + attacker.facing * (reach * 0.65);
    const dx = Math.abs(defender.x - hitX);
    const dy = Math.abs(defender.y - attacker.y);

    if (dx <= reach * 0.56 + defender.def.width * 0.42 && dy < 110) {
      attacker.hasHitCurrentAction = true;
      const baseDmg =
        attacker.action === 'KICK'
          ? attacker.def.kickDamage
          : attacker.action === 'CRAWL'
          ? 118
          : attacker.action === 'SPECIAL'
          ? 98
          : attacker.def.punchDamage;
      const kb = attacker.action === 'KICK' ? 375 : attacker.action === 'SPECIAL' ? 430 : 215;
      this.applyDamage(attacker, defender, baseDmg, attacker.action === 'KICK' ? 0.32 : 0.2, kb);
    }
  }

  private applyDamage(
    attacker: FighterRuntimeState,
    defender: FighterRuntimeState,
    rawDamage: number,
    stunSec: number,
    knockback: number,
    calloutLabel?: string,
    isUltimate = false
  ): void {
    if (defender.health <= 0) return;

    if (
      !isUltimate &&
      (defender.ignoreModeTimer > 0 ||
        defender.invulnTimer > 0 ||
        (defender.def.passiveDodgeChance &&
          Math.random() < defender.def.passiveDodgeChance &&
          !['STUNNED', 'DANCING', 'SURRENDER', 'PINNED_BIKE'].includes(defender.action)))
    ) {
      defender.dodgeFlashTimer = 0.4;
      defender.vx = -defender.facing * 240;
      soundEngine.playDodge();
      this.spawnCallout(
        defender.x,
        defender.y - defender.def.height - 20,
        defender.ignoreModeTimer > 0 ? 'IGNORED!' : 'AUTO-DODGED!',
        '#38BDF8',
        0.95
      );
      this.spawnParticles(defender.x, defender.y - 80, '#38BDF8', 10, 'SPARK');
      return;
    }

    const angerMult = attacker.angerModeTimer > 0 ? 1.4 : 1.0;
    // Human player hits noticeably harder & CPU hits much softer; Local 2P stays 100% fair
    const playerAdvantageMult =
      !attacker.isAI && defender.isAI ? 1.55 : attacker.isAI && !defender.isAI ? 0.55 : 1.0;
    const isBlocked = !isUltimate && defender.action === 'BLOCK';
    const finalDmg = Math.max(
      8,
      Math.round(rawDamage * angerMult * playerAdvantageMult * (isBlocked ? 0.22 : 1))
    );

    defender.health = Math.max(0, defender.health - finalDmg);
    defender.flashTimer = 0.14;
    attacker.totalDamageDealt += finalDmg;

    if (!isUltimate) {
      const atkGain = !attacker.isAI && defender.isAI ? (isBlocked ? 7 : 14) : attacker.isAI && !defender.isAI ? (isBlocked ? 2 : 5) : (isBlocked ? 4 : 9);
      const defGain = defender.isAI && !attacker.isAI ? (isBlocked ? 3 : 6) : (isBlocked ? 5 : 11);
      attacker.meter = Math.min(100, attacker.meter + atkGain);
      defender.meter = Math.min(100, defender.meter + defGain);
    }

    if (isBlocked) {
      soundEngine.playBlock();
      defender.vx = attacker.facing * knockback * 0.35;
      this.spawnParticles(defender.x - defender.facing * 22, defender.y - 95, '#E2E8F0', 8, 'SPARK');
      this.spawnCallout(defender.x, defender.y - defender.def.height - 16, 'BLOCKED', '#CBD5E1', 0.85);
    } else {
      soundEngine.playKick();
      attacker.comboCount++;
      attacker.comboTimer = 1.65;
      attacker.maxCombo = Math.max(attacker.maxCombo, attacker.comboCount);
      defender.vx = attacker.facing * knockback;
      this.hitstopTimer = isUltimate ? 0.12 : 0.045;
      this.triggerShake(isUltimate ? 0.45 : 0.14, isUltimate ? 18 : 7);
      this.crowdExcitement = Math.min(1, this.crowdExcitement + (isUltimate ? 0.8 : 0.18));

      const sparkColor = isUltimate ? attacker.def.ultimate.color : attacker.def.palette.accent;
      const impactY = defender.y - defender.def.height * 0.56;
      this.spawnParticles(defender.x, impactY, sparkColor, isUltimate ? 32 : 14, 'SPARK');
      this.spawnParticles(defender.x, impactY, '#FFFBEB', isUltimate ? 14 : 6, 'SPARK');
      this.particles.push({
        x: defender.x,
        y: impactY,
        vx: 0,
        vy: 0,
        size: isUltimate ? 28 : 16,
        color: isUltimate ? attacker.def.ultimate.color : '#E4C989',
        alpha: 0.92,
        life: isUltimate ? 0.36 : 0.22,
        maxLife: isUltimate ? 0.36 : 0.22,
        gravity: 0,
        kind: 'RING',
      });

      if (!['DANCING', 'SURRENDER', 'SLEEP_TRAP', 'FEARED', 'PINNED_BIKE'].includes(defender.action)) {
        if (stunSec >= 0.65) {
          defender.action = 'STUNNED';
          defender.actionDuration = stunSec;
          defender.actionTimer = stunSec;
        } else {
          defender.action = 'HITSTUN';
          defender.actionDuration = Math.max(0.22, stunSec);
          defender.actionTimer = Math.max(0.22, stunSec);
        }
      }

      this.spawnCallout(
        defender.x,
        defender.y - defender.def.height - 18,
        calloutLabel || `-${finalDmg}`,
        isUltimate ? attacker.def.ultimate.color : '#D4AF37',
        isUltimate ? 1.25 : 0.95,
        calloutLabel ? `-${finalDmg}` : undefined
      );
    }

    if (defender.health <= 0 && this.phase !== 'ROUND_END' && !isUltimate) {
      this.triggerRoundEnd(attacker.playerIndex, 'K.O.!');
    }
  }

  private handleTimeOver(): void {
    const [p1, p2] = this.fighters;
    this.triggerRoundEnd(p1.health >= p2.health ? 0 : 1, 'TIME OVER');
  }

  private triggerRoundEnd(winnerIndex: 0 | 1, reason: string): void {
    const winner = this.fighters[winnerIndex];
    const loser = this.fighters[winnerIndex === 0 ? 1 : 0];
    winner.roundsWon++;
    winner.action = 'VICTORY';
    loser.action = 'KO';
    this.phase = 'ROUND_END';
    this.phaseTimer = 2.6;
    this.bannerText = reason;
    this.bannerSubtext = `${winner.def.name} WINS ROUND ${this.round}`;
    this.bannerKey++;
    this.crowdExcitement = 1;
    this.triggerShake(0.4, 15);
    soundEngine.playKO();
    this.emitHud();
  }

  private finishMatch(): void {
    const [p1, p2] = this.fighters;
    const winnerIndex: 0 | 1 = p1.roundsWon >= 2 ? 0 : 1;
    const winner = this.fighters[winnerIndex];
    const loser = this.fighters[winnerIndex === 0 ? 1 : 0];
    this.phase = 'MATCH_END';
    soundEngine.playVictory();
    soundEngine.speakLine(winner.def.dialogues.victory, winner.def.voice);
    this.callbacks.onMatchEnd({
      winnerIndex,
      winnerDef: winner.def,
      loserDef: loser.def,
      winnerIsAI: winner.isAI,
      arena: this.arena,
      p1Rounds: p1.roundsWon,
      p2Rounds: p2.roundsWon,
      p1MaxCombo: p1.maxCombo,
      p2MaxCombo: p2.maxCombo,
      p1Damage: Math.round(p1.totalDamageDealt),
      p2Damage: Math.round(p2.totalDamageDealt),
      specialInteractionTriggered: this.specialInteractionTriggered,
    });
  }

  private updateFighter(f: FighterRuntimeState, dt: number): void {
    const groundY = STAGE_HEIGHT * this.arena.groundYRatio;
    f.animTime += dt;

    if (f.displayHealth > f.health) f.displayHealth = Math.max(f.health, f.displayHealth - dt * 260);
    else f.displayHealth = f.health;

    Object.keys(f.cooldowns).forEach((k) => {
      if (f.cooldowns[k] > 0) f.cooldowns[k] = Math.max(0, f.cooldowns[k] - dt);
    });
    if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
    if (f.flashTimer > 0) f.flashTimer = Math.max(0, f.flashTimer - dt);
    if (f.dodgeFlashTimer > 0) f.dodgeFlashTimer = Math.max(0, f.dodgeFlashTimer - dt);
    if (f.angerModeTimer > 0) f.angerModeTimer = Math.max(0, f.angerModeTimer - dt);
    if (f.ignoreModeTimer > 0) f.ignoreModeTimer = Math.max(0, f.ignoreModeTimer - dt);
    if (f.speechBubble) {
      f.speechBubble.timer -= dt;
      if (f.speechBubble.timer <= 0) f.speechBubble = undefined;
    }
    if (f.comboTimer > 0) {
      f.comboTimer -= dt;
      if (f.comboTimer <= 0) f.comboCount = 0;
    }

    if (f.actionTimer > 0) {
      f.actionTimer -= dt;
      if (f.actionTimer <= 0 && !['KO', 'VICTORY', 'ULTIMATE', 'PINNED_BIKE'].includes(f.action)) {
        f.action = f.y < groundY - 2 ? 'JUMP' : 'IDLE';
        f.vx *= 0.25;
      }
    }

    if (f.y >= groundY - 2 && !['WALK', 'DODGE', 'SPECIAL', 'CRAWL'].includes(f.action)) {
      f.vx *= Math.pow(0.08, dt);
    }

    f.x += f.vx * dt;
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;

    if (f.y >= groundY) {
      if (f.vy > 360) {
        this.spawnParticles(f.x, groundY - 4, '#CBD5E1', 6, 'CIRCLE');
      }
      f.y = groundY;
      f.vy = 0;
      if (f.action === 'JUMP') f.action = 'IDLE';
    }

    f.x = Math.max(WALL_PADDING, Math.min(STAGE_WIDTH - WALL_PADDING, f.x));
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Boomerang phone reverses halfway back to owner!
      if (p.kind === 'PHONE_BOOMERANG' && !p.returning && p.life < p.maxLife * 0.52) {
        p.returning = true;
        p.vx = -p.vx * 1.1;
        p.hitTargets = [];
      }

      if (p.kind === 'FOOTBALL') {
        const groundY = STAGE_HEIGHT * this.arena.groundYRatio;
        p.vy += 1200 * dt;
        if (p.y > groundY - p.radius) {
          p.y = groundY - p.radius;
          p.vy = -Math.abs(p.vy) * 0.68;
        }
      }

      const targets = p.ownerIndex === -1 ? [0, 1] : [p.ownerIndex === 0 ? 1 : 0];
      let remove = p.life <= 0 || p.x < -120 || p.x > STAGE_WIDTH + 120;

      for (const tIdx of targets) {
        if (p.hitTargets.includes(tIdx)) continue;
        const target = this.fighters[tIdx];
        const dx = Math.abs(target.x - p.x);
        const dy = Math.abs(target.y - target.def.height * 0.55 - p.y);
        if (dx < target.def.width * 0.48 + p.radius && dy < target.def.height * 0.5 + p.radius) {
          p.hitTargets.push(tIdx);
          const owner = p.ownerIndex === -1 ? target : this.fighters[p.ownerIndex];
          if (p.kind === 'FOOTBALL') {
            if (target.action === 'KICK' || target.action === 'PUNCH') {
              p.vx = target.facing * 720;
              p.vy = -260;
              this.spawnCallout(p.x, p.y - 24, 'KICKED!', '#10B981', 0.9);
            } else {
              this.applyDamage(owner, target, p.damage, 0.25, Math.sign(p.vx) * 240, 'BONK!');
              remove = true;
            }
          } else {
            if (p.applyWax) target.waxStripsCount = Math.min(4, target.waxStripsCount + 1);
            if (p.distractSec && p.distractSec > 0 && target.action !== 'BLOCK') {
              target.action = 'DISTRACTED';
              target.actionDuration = p.distractSec;
              target.actionTimer = p.distractSec;
            }
            this.applyDamage(
              owner,
              target,
              p.damage,
              p.stunSec,
              Math.sign(p.vx) * 180,
              p.applyWax
                ? 'WAX STUCK!'
                : p.kind === 'CHAPPAL'
                ? 'CHAPPAL HIT!'
                : p.kind === 'PHONE_BOOMERANG'
                ? 'PHONE SMACK!'
                : p.kind === 'JOKE_BOMB'
                ? 'BAD JOKE STUN!'
                : undefined
            );
            if (p.kind !== 'PHONE_BOOMERANG') remove = true;
          }
        }
      }

      if (remove) this.projectiles.splice(i, 1);
    }
  }

  private updateSummons(dt: number): void {
    for (let i = this.summons.length - 1; i >= 0; i--) {
      const s = this.summons[i];
      s.life -= dt;
      s.x += s.vx * dt;

      if (!s.hasHit && s.ownerIndex !== -1 && s.kind !== 'FANGIRLS' && s.kind !== 'MOTORCYCLE_CAMEO') {
        const target = this.fighters[s.ownerIndex === 0 ? 1 : 0];
        if (Math.abs(target.x - s.x) < 72) {
          s.hasHit = true;
          const owner = this.fighters[s.ownerIndex];
          this.applyDamage(owner, target, s.damage ?? 136, 0.55, s.facing * 430, `${s.name} IMPACT!`);
          this.spawnParticles(target.x, target.y - 90, s.color, 20, 'SPARK');
        }
      }

      if (s.life <= 0 || s.x < -180 || s.x > STAGE_WIDTH + 180) {
        this.summons.splice(i, 1);
      }
    }
  }

  private updateHazards(dt: number): void {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const z = this.hazards[i];
      z.life -= dt;
      if (z.kind !== 'ODOUR_CLOUD' && z.kind !== 'DANCE_FLOOR') {
        z.radius += (z.maxRadius - z.radius) * Math.min(1, dt * 11);
      } else if (z.kind === 'ODOUR_CLOUD') {
        z.tickTimer -= dt;
        const target = this.fighters[z.ownerIndex === 0 ? 1 : 0];
        if (z.tickTimer <= 0 && Math.abs(target.x - z.x) < z.radius) {
          z.tickTimer = 0.65;
          this.applyDamage(this.fighters[z.ownerIndex], target, z.damagePerTick, 0, 0, 'TOXIC!');
          this.spawnParticles(target.x, target.y - 80, '#84CC16', 8, 'FUME');
        }
      }
      if (z.life <= 0) this.hazards.splice(i, 1);
    }
  }

  private updateIllusions(dt: number): void {
    for (let i = this.illusions.length - 1; i >= 0; i--) {
      this.illusions[i].life -= dt;
      if (this.illusions[i].life <= 0) this.illusions.splice(i, 1);
    }
  }

  private updateEnvironment(rawDt: number, dt: number): void {
    this.busTilt += (this.busTiltTarget - this.busTilt) * Math.min(1, rawDt * 4.5);
    this.busTiltTarget *= Math.pow(0.18, rawDt);
    this.lightFlicker += (1 - this.lightFlicker) * Math.min(1, rawDt * 6);
    this.truckRumble = Math.max(0, this.truckRumble - rawDt * 0.48);
    this.dustBoost = Math.max(0, this.dustBoost - rawDt * 0.35);

    if (this.environmentalEventTimer > 0) {
      this.environmentalEventTimer -= rawDt;
      if (this.environmentalEventTimer <= 0) this.environmentalEvent = '';
    }
    if (this.lastSpecialTimer > 0) {
      this.lastSpecialTimer = Math.max(0, this.lastSpecialTimer - rawDt);
    }

    if (this.phase !== 'FIGHTING') return;
    this.envCooldown -= dt;
    if (this.envCooldown > 0) return;
    this.envCooldown = 11 + Math.random() * 5;

    switch (this.arena.id) {
      case 'BUILDING_INSIDE':
        this.environmentalEvent = 'CORRIDOR BELL & FLICKER!';
        this.environmentalEventTimer = 2.6;
        this.lightFlicker = 0.15;
        this.triggerShake(0.32, 5);
        soundEngine.playSchoolBell();
        break;
      case 'BUS': {
        const dir = Math.random() < 0.5 ? -1 : 1;
        this.busTiltTarget = dir * 0.055;
        this.fighters.forEach((f) => {
          f.vx += dir * 340;
        });
        this.environmentalEvent = 'HOLD ON — SUDDEN SHARP TURN!';
        this.environmentalEventTimer = 2.6;
        this.triggerShake(0.45, 9);
        soundEngine.playBusHorn();
        break;
      }
      case 'OPEN_PLACE':
        this.dustBoost = 1;
        this.crowdExcitement = 0.9;
        this.environmentalEvent = 'GOLDEN DUST GUST & CROWD CHEER!';
        this.environmentalEventTimer = 2.8;
        this.spawnParticles(120, STAGE_HEIGHT * 0.72, '#FBBF24', 18, 'CIRCLE');
        break;
      case 'UNDERPASS':
        this.truckRumble = 1;
        this.environmentalEvent = 'OVERHEAD TRUCK RUMBLE!';
        this.environmentalEventTimer = 2.8;
        this.triggerShake(0.65, 8);
        soundEngine.playTruckRumble();
        break;
      case 'COLLEGE_GROUND': {
        const fromLeft = Math.random() < 0.5;
        this.environmentalEvent = 'STRAY FOOTBALL ON THE FIELD!';
        this.environmentalEventTimer = 2.8;
        this.crowdExcitement = 0.85;
        this.projectiles.push({
          id: this.nextEntityId++,
          ownerIndex: -1,
          x: fromLeft ? 20 : STAGE_WIDTH - 20,
          y: STAGE_HEIGHT * 0.58,
          vx: fromLeft ? 480 : -480,
          vy: -140,
          radius: 18,
          kind: 'FOOTBALL',
          color: '#F8FAFC',
          damage: 38,
          stunSec: 0.25,
          life: 4.0,
          maxLife: 4.0,
          hitTargets: [],
        });
        break;
      }
      case 'CIVIL_LINES':
        this.dustBoost = 0.75;
        this.lightFlicker = 1.15;
        this.environmentalEvent = 'CIVIL LINES LIGHTS FLARE!';
        this.environmentalEventTimer = 2.6;
        this.spawnParticles(STAGE_WIDTH * 0.5, STAGE_HEIGHT * 0.28, '#E4C989', 22, 'SPARK');
        break;
      case 'PRIYAS_HOUSE':
        this.crowdExcitement = 1;
        this.environmentalEvent = "PRIYA'S SISTER CHEERS!";
        this.environmentalEventTimer = 2.6;
        this.spawnParticles(STAGE_WIDTH * 0.5, STAGE_HEIGHT * 0.42, '#F472B6', 16, 'HEART');
        this.spawnParticles(STAGE_WIDTH * 0.5, STAGE_HEIGHT * 0.42, '#FDE68A', 12, 'SPARK');
        break;
    }
  }

  private triggerShake(duration: number, intensity: number): void {
    if (this.settings.reducedMotion) return;
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private spawnParticles(x: number, y: number, color: string, count: number, kind: Particle['kind']): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = kind === 'FUME' ? 40 + Math.random() * 80 : 120 + Math.random() * 340;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'FUME' || kind === 'HEART' || kind === 'NOTE' ? 110 : 40),
        size: kind === 'SPARK' ? 4 + Math.random() * 6 : 8 + Math.random() * 10,
        color,
        alpha: 1,
        life: 0.45 + Math.random() * 0.5,
        maxLife: 0.95,
        gravity: kind === 'FUME' || kind === 'HEART' || kind === 'NOTE' ? -40 : 420,
        kind,
      });
    }
  }

  private spawnCallout(x: number, y: number, text: string, color: string, scale = 1, subtext?: string): void {
    this.callouts.push({
      id: this.nextEntityId++,
      text,
      subtext,
      x: Math.max(120, Math.min(STAGE_WIDTH - 120, x)),
      y: Math.max(140, y),
      color,
      life: 1.05,
      maxLife: 1.05,
      scale,
    });
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      pt.alpha = Math.max(0, pt.life / pt.maxLife);
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  private updateCallouts(dt: number): void {
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      c.y -= 36 * dt;
      if (c.life <= 0) this.callouts.splice(i, 1);
    }
  }

  private updateCamera(rawDt: number): void {
    const [p1, p2] = this.fighters;
    let targetZoom = 1;
    let targetX = STAGE_WIDTH / 2;
    let targetY = STAGE_HEIGHT / 2;

    if (this.bikeSeq && this.bikeSeq.stage !== 'ENTER' && !this.settings.reducedMotion) {
      targetZoom = 1.38;
      targetX = Math.max(STAGE_WIDTH * 0.36, Math.min(STAGE_WIDTH * 0.64, this.bikeSeq.x));
      targetY = STAGE_HEIGHT * 0.56;
    } else if (this.ultimateActive && !this.settings.reducedMotion) {
      const actor = this.fighters[this.ultimateActive.actorIndex];
      targetZoom = 1.3;
      targetX = Math.max(STAGE_WIDTH * 0.36, Math.min(STAGE_WIDTH * 0.64, actor.x));
      targetY = Math.max(STAGE_HEIGHT * 0.42, Math.min(STAGE_HEIGHT * 0.56, actor.y - 80));
    } else if (!this.settings.reducedMotion) {
      const dist = Math.abs(p1.x - p2.x);
      targetZoom = dist < 340 ? 1.07 : dist < 540 ? 1.03 : 1.0;
      const midX = (p1.x + p2.x) * 0.5;
      targetX = STAGE_WIDTH / 2 + (midX - STAGE_WIDTH / 2) * 0.25;
      targetY = STAGE_HEIGHT / 2;
    }

    const lerp = Math.min(1, rawDt * 6.5);
    this.camZoom += (targetZoom - this.camZoom) * lerp;
    this.camX += (targetX - this.camX) * lerp;
    this.camY += (targetY - this.camY) * lerp;
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const groundY = STAGE_HEIGHT * this.arena.groundYRatio;

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    const scale = Math.min(w / STAGE_WIDTH, h / STAGE_HEIGHT);
    const offsetX = (w - STAGE_WIDTH * scale) / 2;
    const offsetY = (h - STAGE_HEIGHT * scale) / 2;

    ctx.fillStyle = '#0A0B0F';
    ctx.fillRect(0, 0, w, h);

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    const sx = this.shakeTimer > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;
    const sy = this.shakeTimer > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    ctx.clip();

    ctx.translate(STAGE_WIDTH / 2 + sx, STAGE_HEIGHT / 2 + sy);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    const p1Id = this.fighters[0].def.id;
    const p2Id = this.fighters[1].def.id;
    drawArena(ctx, this.arena, STAGE_WIDTH, STAGE_HEIGHT, {
      time: this.worldTime,
      busTilt: this.busTilt,
      lightFlicker: this.lightFlicker,
      truckRumble: this.truckRumble,
      dustBoost: this.dustBoost,
      crowdExcitement: this.crowdExcitement,
      showNonniLurker: p1Id !== 'nonni' && p2Id !== 'nonni',
      showDarindaLurker: p1Id !== 'darinda' && p2Id !== 'darinda',
      focusX: (this.fighters[0].x + this.fighters[1].x) * 0.5,
    });

    if (this.ultimateActive) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.54)';
      ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
      const actor = this.fighters[this.ultimateActive.actorIndex];
      const spot = ctx.createRadialGradient(actor.x, actor.y - 95, 25, actor.x, actor.y - 95, 300);
      spot.addColorStop(0, `${this.ultimateActive.color}66`);
      spot.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    }

    this.hazards.forEach((z) => drawHazardZone(ctx, z, this.worldTime));
    this.illusions.forEach((il) => drawButterIllusion(ctx, il, groundY));
    this.summons.forEach((s) => drawSummon(ctx, s, groundY));

    const drawOrder =
      this.fighters[1].action === 'ULTIMATE' || this.fighters[1].action === 'SPECIAL'
        ? [this.fighters[0], this.fighters[1]]
        : [this.fighters[1], this.fighters[0]];
    drawOrder.forEach((f) => {
      // Hide Darinda while he is riding inside the Bike Crusher ENTER phase
      if (this.bikeSeq && this.bikeSeq.stage === 'ENTER' && f.playerIndex === this.bikeSeq.ownerIndex) {
        return;
      }
      drawFighter(ctx, f, groundY);
    });

    if (this.bikeSeq) {
      drawMotorcycle(ctx, this.bikeSeq, this.worldTime);
    }

    this.projectiles.forEach((p) => drawProjectile(ctx, p));

    this.particles.forEach((pt) => {
      ctx.save();
      ctx.globalAlpha = pt.alpha;
      if (pt.kind === 'HEART') {
        ctx.fillStyle = pt.color;
        ctx.font = `bold ${pt.size + 10}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('♥', pt.x, pt.y);
      } else if (pt.kind === 'NOTE') {
        ctx.fillStyle = pt.color;
        ctx.font = `bold ${pt.size + 10}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('♪', pt.x, pt.y);
      } else if (pt.kind === 'STAR') {
        ctx.fillStyle = pt.color;
        ctx.font = `bold ${pt.size + 10}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('★', pt.x, pt.y);
      } else if (pt.kind === 'RING') {
        const ringExpand = 1 + (1 - pt.alpha) * 3.4;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1.5, 6 * pt.alpha);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * ringExpand, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.kind === 'SPARK') {
        // Velocity-stretched glowing impact spark streaks
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1.5, pt.size * 0.45);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x - pt.vx * 0.042, pt.y - pt.vy * 0.042);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    this.callouts.forEach((c) => {
      const alpha = Math.min(1, c.life / 0.35);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.font = '800 26px "Big Shoulders Display", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 5;
      ctx.strokeText(c.text, 0, 0);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, 0, 0);
      if (c.subtext) {
        ctx.font = '700 18px "JetBrains Mono", monospace';
        ctx.strokeText(c.subtext, 0, 20);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(c.subtext, 0, 20);
      }
      ctx.restore();
    });

    ctx.restore();

    // Subtle low-HP crimson tension border pulse
    const lowHp = this.fighters.some((f) => f.health > 0 && f.health / f.def.maxHealth < 0.25);
    if (lowHp && this.phase === 'FIGHTING') {
      const pulse = 0.14 + Math.sin(this.worldTime * 7.5) * 0.07;
      const tension = ctx.createRadialGradient(
        STAGE_WIDTH / 2,
        STAGE_HEIGHT / 2,
        STAGE_HEIGHT * 0.25,
        STAGE_WIDTH / 2,
        STAGE_HEIGHT / 2,
        STAGE_WIDTH * 0.65
      );
      tension.addColorStop(0, 'rgba(141, 16, 28, 0)');
      tension.addColorStop(1, `rgba(141, 16, 28, ${pulse})`);
      ctx.fillStyle = tension;
      ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    }

    // Cinematic widescreen letterbox bars during Ultimate finishers & K.O. slow-mo
    if (this.phase === 'ULTIMATE' || this.phase === 'ROUND_END') {
      ctx.fillStyle = 'rgba(9, 9, 13, 0.92)';
      ctx.fillRect(0, 0, STAGE_WIDTH, 54);
      ctx.fillRect(0, STAGE_HEIGHT - 54, STAGE_WIDTH, 54);
      ctx.fillStyle = 'rgba(198, 164, 91, 0.45)';
      ctx.fillRect(0, 54, STAGE_WIDTH, 1.5);
      ctx.fillRect(0, STAGE_HEIGHT - 55.5, STAGE_WIDTH, 1.5);
    }

    ctx.restore();
  }

  private toHudFighter(f: FighterRuntimeState): FighterHudState {
    const nextAb = f.def.abilities[f.nextAbilityIndex];
    const nextCd = f.cooldowns[nextAb.id] ?? 0;
    const statuses: string[] = [];
    if (f.angerModeTimer > 0) statuses.push('ANGER +40%');
    if (f.ignoreModeTimer > 0) statuses.push('IGNORED');
    if (f.waxStripsCount > 0) statuses.push(`WAX x${f.waxStripsCount}`);
    if (f.action === 'DANCING') statuses.push('DANCING');
    if (f.action === 'SURRENDER') statuses.push('SURRENDER');
    if (f.action === 'STUNNED') statuses.push('STUNNED');
    if (f.action === 'SLEEP_TRAP') statuses.push('ASLEEP');
    if (f.action === 'FEARED') statuses.push('PANIC');
    if (f.action === 'DISTRACTED') statuses.push('DISTRACTED');

    return {
      id: f.def.id,
      name: f.def.name,
      portraitUrl: f.def.portraitUrl,
      accentColor: f.def.palette.primary,
      health: Math.ceil(f.health),
      maxHealth: f.def.maxHealth,
      displayHealth: Math.ceil(f.displayHealth),
      meter: Math.floor(f.meter),
      roundsWon: f.roundsWon,
      comboCount: f.comboCount,
      maxCombo: f.maxCombo,
      action: f.action,
      nextAbilityName: nextAb.name,
      nextAbilityReady: nextCd <= 0 && f.meter >= nextAb.meterCost,
      nextAbilityCooldown: Number(nextCd.toFixed(1)),
      nextAbilityCost: nextAb.meterCost,
      abilities: f.def.abilities.map((ab, idx) => ({
        id: ab.id,
        name: ab.name,
        cooldown: Number((f.cooldowns[ab.id] ?? 0).toFixed(1)),
        maxCooldown: ab.cooldownSec,
        cost: ab.meterCost,
        isNext: idx === f.nextAbilityIndex,
      })),
      statusLabels: statuses,
      waxStripsCount: f.waxStripsCount,
      angerActive: f.angerModeTimer > 0,
      isAI: f.isAI,
    };
  }

  private emitHud(): void {
    const actor = this.ultimateActive ? this.fighters[this.ultimateActive.actorIndex] : null;
    this.callbacks.onHudUpdate({
      round: this.round,
      timer: Math.ceil(this.roundTimer),
      isInfiniteTimer: this.settings.roundTimeSec === 0,
      phase: this.phase,
      bannerText: this.bannerText,
      bannerSubtext: this.bannerSubtext,
      bannerKey: this.bannerKey,
      ultimateActorName: actor ? actor.def.name : '',
      ultimateName: this.ultimateActive
        ? this.bikeSeq && this.bikeSeq.stage === 'POSE'
          ? 'DARINDA WINS THE ROAD RAGE!'
          : this.ultimateActive.name
        : '',
      ultimateSubtitle: this.ultimateActive ? this.ultimateActive.subtitle : '',
      ultimateColor: this.ultimateActive ? this.ultimateActive.color : '#D4AF37',
      ultimateActorPortrait: actor ? actor.def.portraitUrl : '',
      environmentalEvent: this.environmentalEvent,
      lastSpecial: this.lastSpecialTimer > 0 ? this.lastSpecial : null,
      p1: this.toHudFighter(this.fighters[0]),
      p2: this.toHudFighter(this.fighters[1]),
    });
  }
}
