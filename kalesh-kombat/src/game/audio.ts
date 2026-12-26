import type { ArenaDef, FighterVoiceProfile, GameSettings } from '../types/game';

/**
 * Procedural Web Audio synthesizer + optional Web Speech dialogue engine for Kalesh Kombat.
 * Produces crisp fighting-game impacts, motorcycle revs for Darinda's BIKE CRUSHER,
 * ringtones for Butter Paglu, creepy giggles for Nonni, Indian dhol beats, and per-arena grooves.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private currentMood: ArenaDef['musicMood'] | null = null;
  private lastSpeakTime = 0;
  private settings: GameSettings = {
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

  public configure(settings: GameSettings): void {
    this.settings = settings;
    if (this.ctx) {
      if (this.sfxGain) {
        this.sfxGain.gain.setTargetAtTime(
          settings.sfxEnabled ? settings.sfxVolume * 0.45 : 0,
          this.ctx.currentTime,
          0.04
        );
      }
      if (this.musicGain) {
        this.musicGain.gain.setTargetAtTime(
          settings.musicEnabled ? settings.musicVolume * 0.42 : 0,
          this.ctx.currentTime,
          0.04
        );
      }
    }
    if (!settings.musicEnabled) {
      this.stopMusic();
    } else if (this.currentMood && !this.musicTimer) {
      this.startMusic(this.currentMood);
    }
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.settings.sfxEnabled ? this.settings.sfxVolume * 0.45 : 0;
      this.sfxGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.settings.musicEnabled ? this.settings.musicVolume * 0.42 : 0;
      this.musicGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private getReadyCtx(): { ctx: AudioContext; out: AudioNode } | null {
    if (!this.settings.sfxEnabled) return null;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return null;
    return { ctx: this.ctx, out: this.sfxGain };
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume = 0.35,
    delay = 0,
    ignoreSfxToggle = false
  ): void {
    if (!ignoreSfxToggle && !this.settings.sfxEnabled) return;
    if (ignoreSfxToggle && !this.settings.musicEnabled) return;
    const out = ignoreSfxToggle ? this.musicGain : this.sfxGain;
    if (!this.ctx || !out) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, filterFreq: number, volume = 0.25, delay = 0, q = 1.2): void {
    const r = this.getReadyCtx();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public speakLine(text: string, profile: FighterVoiceProfile): void {
    if (!this.settings.voiceEnabled) return;
    const now = performance.now();
    if (now - this.lastSpeakTime < 1400) return;
    this.lastSpeakTime = now;

    if (profile.kind === 'creepy' && text.toLowerCase().includes('hehe')) {
      this.playCreepyGiggle();
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.volume = Math.min(1, Math.max(0.1, this.settings.volume));
        utter.pitch = profile.pitch;
        utter.rate = profile.rate;
        window.speechSynthesis.speak(utter);
      } catch {
        // Fallback already rendered via speech bubble & SFX
      }
    }
  }

  public playMenuClick(): void {
    if (!this.getReadyCtx()) return;
    this.playTone(540, 720, 0.06, 'triangle', 0.16);
  }

  public playSelect(): void {
    if (!this.getReadyCtx()) return;
    this.playTone(392, 587, 0.09, 'triangle', 0.22);
    this.playTone(587, 784, 0.12, 'sine', 0.18, 0.05);
  }

  public playPunch(): void {
    if (!this.getReadyCtx()) return;
    this.playNoise(0.09, 900, 0.28);
    this.playTone(170, 58, 0.11, 'triangle', 0.42);
  }

  public playKick(): void {
    if (!this.getReadyCtx()) return;
    this.playNoise(0.14, 650, 0.36);
    this.playTone(145, 38, 0.16, 'sawtooth', 0.35);
  }

  public playBlock(): void {
    if (!this.getReadyCtx()) return;
    this.playTone(420, 180, 0.08, 'square', 0.18);
    this.playNoise(0.07, 1800, 0.22);
  }

  public playDodge(): void {
    if (!this.getReadyCtx()) return;
    this.playNoise(0.12, 2200, 0.22);
    this.playTone(620, 980, 0.09, 'sine', 0.14);
  }

  public playJump(): void {
    if (!this.getReadyCtx()) return;
    this.playTone(190, 390, 0.11, 'sine', 0.16);
  }

  public playPhoneRing(): void {
    if (!this.getReadyCtx()) return;
    [0, 0.16, 0.32].forEach((t) => {
      this.playTone(1174, 1318, 0.09, 'sine', 0.18, t);
      this.playTone(1567, 1760, 0.09, 'triangle', 0.12, t + 0.04);
    });
  }

  public playCreepyGiggle(): void {
    if (!this.getReadyCtx()) return;
    [0, 0.11, 0.22, 0.35].forEach((t, i) => {
      this.playTone(620 - i * 40, 480 - i * 35, 0.08, 'triangle', 0.18, t);
    });
  }

  public playMotorcycleRev(): void {
    if (!this.getReadyCtx()) return;
    // Growling engine rev ramp + aggressive exhaust rumble
    this.playTone(58, 125, 0.55, 'sawtooth', 0.32, 0);
    this.playTone(125, 82, 0.25, 'sawtooth', 0.28, 0.55);
    this.playTone(82, 168, 0.85, 'sawtooth', 0.36, 0.78);
    this.playNoise(1.4, 290, 0.28, 0.1, 0.9);
    // Dramatic horn beep
    this.playTone(410, 400, 0.16, 'square', 0.15, 0.45);
    this.playTone(515, 505, 0.16, 'square', 0.14, 0.45);
  }

  public playMotorcycleCrash(): void {
    if (!this.getReadyCtx()) return;
    this.playNoise(0.32, 1900, 0.38, 0, 1.5); // tire skid
    this.playTone(115, 34, 0.55, 'sawtooth', 0.5, 0.04);
    this.playNoise(0.5, 620, 0.42, 0.05, 0.8);
  }

  public playCrowdCheer(): void {
    if (!this.getReadyCtx()) return;
    this.playNoise(0.75, 1100, 0.2, 0, 0.7);
    this.playNoise(0.65, 1600, 0.16, 0.12, 0.9);
  }

  public playSpecial(kind?: string): void {
    if (!this.getReadyCtx()) return;
    switch (kind) {
      case 'TELEPORT':
        this.playTone(880, 220, 0.14, 'sine', 0.28);
        this.playTone(300, 1200, 0.16, 'triangle', 0.22, 0.08);
        break;
      case 'DANCE_BOMB':
      case 'DANCE_FLOOR':
        this.playDholBurst();
        break;
      case 'PULL_WAX':
        this.playNoise(0.22, 2600, 0.48, 0, 2.2);
        this.playTone(360, 1180, 0.18, 'sawtooth', 0.28);
        break;
      case 'POISON_CLOUD':
        this.playNoise(0.32, 340, 0.3, 0, 0.8);
        this.playTone(140, 95, 0.26, 'sawtooth', 0.18);
        break;
      case 'CAMERA':
        this.playNoise(0.05, 3600, 0.4);
        this.playTone(1100, 620, 0.06, 'square', 0.12, 0.02);
        break;
      case 'SPIT':
        this.playTone(420, 140, 0.12, 'triangle', 0.24);
        this.playNoise(0.08, 1600, 0.3, 0.02);
        break;
      case 'CHARGE':
        this.playTone(120, 65, 0.28, 'sawtooth', 0.32);
        this.playTone(180, 90, 0.22, 'square', 0.16, 0.1);
        break;
      case 'SUMMON':
        this.playTone(330, 495, 0.12, 'triangle', 0.25);
        this.playTone(495, 660, 0.18, 'triangle', 0.28, 0.09);
        break;
      case 'PHONE':
        this.playPhoneRing();
        break;
      case 'CREEPY':
        this.playCreepyGiggle();
        break;
      default:
        this.playTone(310, 640, 0.15, 'triangle', 0.28);
        this.playNoise(0.14, 1400, 0.22, 0.02);
    }
  }

  public playDholBurst(): void {
    if (!this.getReadyCtx()) return;
    const hits = [0, 0.14, 0.26, 0.42, 0.56, 0.68, 0.82];
    hits.forEach((t, i) => {
      if (i % 2 === 0) {
        this.playTone(135, 58, 0.14, 'triangle', 0.48, t);
      } else {
        this.playTone(280, 190, 0.09, 'sine', 0.35, t);
        this.playNoise(0.05, 1900, 0.22, t);
      }
    });
  }

  public playUltimateTrigger(): void {
    if (!this.getReadyCtx()) return;
    this.playTone(110, 42, 0.55, 'sawtooth', 0.42);
    this.playTone(220, 880, 0.42, 'triangle', 0.28, 0.05);
    this.playNoise(0.45, 700, 0.3, 0.04);
    this.playTone(440, 110, 0.48, 'sine', 0.32, 0.32);
  }

  public playKO(): void {
    if (!this.getReadyCtx()) return;
    this.playTone(150, 38, 0.85, 'sawtooth', 0.48);
    this.playTone(92, 32, 1.0, 'triangle', 0.45, 0.08);
    this.playNoise(0.55, 480, 0.35);
  }

  public playRoundStart(isFight: boolean): void {
    if (!this.getReadyCtx()) return;
    if (isFight) {
      this.playTone(261, 523, 0.18, 'sawtooth', 0.28);
      this.playTone(392, 784, 0.24, 'triangle', 0.3, 0.06);
      this.playNoise(0.18, 1200, 0.22);
    } else {
      this.playTone(293, 293, 0.2, 'triangle', 0.25);
      this.playTone(440, 440, 0.28, 'triangle', 0.22, 0.16);
    }
  }

  public playVictory(): void {
    if (!this.getReadyCtx()) return;
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25];
    notes.forEach((f, idx) => {
      this.playTone(f, f * 1.01, 0.35, 'triangle', 0.26, idx * 0.1);
    });
  }

  public playBusHorn(): void {
    if (!this.getReadyCtx()) return;
    this.playTone(310, 295, 0.28, 'sawtooth', 0.2);
    this.playTone(385, 370, 0.28, 'sawtooth', 0.18);
  }

  public playSchoolBell(): void {
    if (!this.getReadyCtx()) return;
    for (let i = 0; i < 6; i++) {
      this.playTone(1380, 1240, 0.055, 'square', 0.08, i * 0.075);
    }
  }

  public playTruckRumble(): void {
    if (!this.getReadyCtx()) return;
    this.playTone(62, 42, 0.65, 'sawtooth', 0.22);
    this.playNoise(0.65, 180, 0.22, 0, 0.7);
  }

  public startMusic(mood: ArenaDef['musicMood']): void {
    this.currentMood = mood;
    if (!this.settings.musicEnabled) return;
    this.unlock();
    if (!this.ctx || !this.musicGain) return;
    this.stopMusic(false);

    const bpmMap: Record<ArenaDef['musicMood'], number> = {
      corridor: 108,
      bus: 122,
      open: 114,
      underpass: 96,
      campus: 126,
    };

    const bassLines: Record<ArenaDef['musicMood'], number[]> = {
      corridor: [110, 110, 130.81, 110, 98, 98, 123.47, 110],
      bus: [123.47, 123.47, 146.83, 164.81, 110, 110, 130.81, 146.83],
      open: [146.83, 0, 146.83, 164.81, 174.61, 0, 130.81, 146.83],
      underpass: [82.41, 0, 82.41, 98, 73.42, 0, 82.41, 110],
      campus: [164.81, 196, 220, 196, 146.83, 164.81, 196, 146.83],
    };

    const stepMs = (60 / bpmMap[mood] / 2) * 1000;
    this.musicStep = 0;

    this.musicTimer = window.setInterval(() => {
      if (!this.settings.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const line = bassLines[mood];
      const freq = line[this.musicStep % line.length];
      if (freq > 0) {
        this.playTone(freq, freq * 0.96, 0.16, mood === 'underpass' ? 'sawtooth' : 'triangle', 0.085, 0, true);
      }
      if (this.musicStep % 2 === 0) {
        this.playTone(108, 48, 0.08, 'sine', mood === 'campus' ? 0.11 : 0.08, 0, true);
      } else if (mood === 'bus' || mood === 'campus' || mood === 'open') {
        this.playTone(260, 160, 0.05, 'triangle', 0.04, 0, true);
      }
      if (this.musicStep % 4 === 2) {
        const melodyFreq = (freq || 146.83) * (mood === 'open' ? 3 : 2);
        this.playTone(melodyFreq, melodyFreq, 0.11, 'sine', 0.045, 0, true);
      }
      this.musicStep++;
    }, stepMs);
  }

  public stopMusic(clearMood = true): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (clearMood) {
      this.currentMood = null;
    }
  }
}

export const soundEngine = new SoundEngine();
