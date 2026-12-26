import { useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Shuffle,
  Shield,
  Zap,
  Flame,
  Swords,
  Sparkles,
  Eye,
  Wind,
  Radio,
  Skull,
  Heart,
  Crosshair,
  Music,
  Crown,
  Users,
} from 'lucide-react';
import type { AbilityDef, AbilityKind, FighterDef, GameMode } from '../types/game';
import { AtmosphereLayer } from './AtmosphereLayer';
import { FighterIdleCanvas } from './FighterIdleCanvas';
import { soundEngine } from '../game/audio';

interface CharacterSelectProps {
  characters: readonly FighterDef[];
  p1: FighterDef;
  p2: FighterDef;
  gameMode: GameMode;
  showEmbers?: boolean;
  onSelectP1: (f: FighterDef) => void;
  onSelectP2: (f: FighterDef) => void;
  onToggleMode: (mode: GameMode) => void;
  onRandomize: () => void;
  onBack: () => void;
  onNext: () => void;
}

const ARCHETYPE_BADGE_MAP: Record<FighterDef['visualArchetype'], string> = {
  anjo: 'DRAMA QUEEN',
  butter: 'UNTOUCHABLE',
  vatsal: 'CROWD ICON',
  kashvi: 'UNFILTERED',
  nonni: 'BIOHAZARD',
  darinda: 'ROAD MENACE',
};

function getAbilityIcon(kind: AbilityKind) {
  switch (kind) {
    case 'SUMMON':
      return Users;
    case 'STUN_GAZE':
    case 'FEAR_EYES':
      return Eye;
    case 'POISON_CLOUD':
    case 'CHAPPAL_TORNADO':
      return Wind;
    case 'DANCE_BOMB':
    case 'DANCE_FLOOR':
      return Music;
    case 'SURRENDER_CHARM':
    case 'RIZZ_BURST':
    case 'DISTRACT':
      return Heart;
    case 'PROJECTILE':
    case 'BOOMERANG_PHONE':
    case 'GAALI_GATLING':
      return Crosshair;
    case 'TELEPORT':
    case 'AUTO_DODGE':
    case 'IGNORE_MODE':
      return Zap;
    case 'OVERTHINKING':
      return Radio;
    case 'CREEPY_CRAWL':
    case 'LAP_SLEEP':
      return Skull;
    case 'BUFF':
    case 'PERSONAL_SPACE':
      return Shield;
    case 'GORILLA_SMASH':
    case 'GORILLA_LEAP':
    case 'CHARGE':
      return Flame;
    default:
      return Sparkles;
  }
}

export function CharacterSelect({
  characters,
  p1,
  p2,
  gameMode,
  showEmbers = true,
  onSelectP1,
  onSelectP2,
  onToggleMode,
  onRandomize,
  onBack,
  onNext,
}: CharacterSelectProps) {
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const [selectedAbilityIdx, setSelectedAbilityIdx] = useState(0);

  const inspected = activeSlot === 0 ? p1 : p2;
  const activeAbility: AbilityDef | undefined =
    inspected.abilities[selectedAbilityIdx] ?? inspected.abilities[0];

  const handlePick = (c: FighterDef) => {
    soundEngine.playSelect();
    setSelectedAbilityIdx(0);
    if (activeSlot === 0) {
      onSelectP1(c);
      setActiveSlot(1);
    } else {
      onSelectP2(c);
    }
  };

  return (
    <div className="relative flex flex-col w-full h-full bg-[#09090D] text-[#E8E5DF] overflow-hidden animate-screen-in">
      <AtmosphereLayer accentColor={inspected.palette.primary} showEmbers={showEmbers} />

      <div
        className="pointer-events-none absolute inset-0 opacity-30 transition-all duration-500"
        style={{
          background: `radial-gradient(ellipse at 32% 40%, ${inspected.palette.primary}55 0%, transparent 56%)`,
        }}
      />

      <header className="relative z-20 flex items-center justify-between gap-3 px-4 py-3 md:px-10 border-b border-[#C6A45B]/20 bg-[#09090D]/80 shrink-0">
        <button
          type="button"
          onClick={() => {
            soundEngine.playMenuClick();
            onBack();
          }}
          className="flex items-center gap-2 text-xs md:text-sm font-ui font-bold tracking-[0.18em] uppercase text-[#E8E5DF]/70 hover:text-[#E8E5DF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#C6A45B]" />
          Menu
        </button>

        <div className="flex flex-col items-center">
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-black tracking-[0.08em] uppercase leading-none whitespace-nowrap">
            CHARACTER <span className="text-[#C6A45B]">SELECT</span>
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playSelect();
              setSelectedAbilityIdx(0);
              onRandomize();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#14141A] hover:bg-[#292932] text-[#E8E5DF]/85 hover:text-[#E8E5DF] border border-[#C6A45B]/30 text-xs font-ui font-bold tracking-[0.14em] uppercase cursor-pointer whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5 text-[#C6A45B]" />
            <span className="hidden sm:inline">Random</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playSelect();
              onNext();
            }}
            className="kk-btn-primary flex items-center gap-1.5 px-4 py-1.5 text-[#E8E5DF] text-xs md:text-sm font-ui font-bold tracking-[0.16em] uppercase cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="relative z-10 flex items-center gap-1">
              Lock In
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      </header>

      <div className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-y-auto lg:overflow-hidden kalesh-scroll">
        <div className="lg:col-span-5 relative flex items-end justify-center min-h-[260px] lg:min-h-0 overflow-hidden px-4 pt-4">
          <div
            key={inspected.id}
            className="relative w-full max-w-[440px] h-full flex items-end justify-center animate-hero-swap"
          >
            <img
              src={inspected.portraitUrl}
              alt={inspected.name}
              referrerPolicy="no-referrer"
              className="max-h-[340px] lg:max-h-full w-auto object-contain object-bottom drop-shadow-[0_20px_45px_rgba(0,0,0,0.95)]"
              style={{
                maskImage: 'linear-gradient(to top, transparent 0%, black 18%, black 100%)',
                WebkitMaskImage: 'linear-gradient(to top, transparent 0%, black 18%, black 100%)',
              }}
            />

            <div className="absolute left-0 sm:left-2 bottom-2 sm:bottom-4 drop-shadow-[0_10px_24px_rgba(0,0,0,0.95)]">
              <FighterIdleCanvas
                fighter={inspected}
                action="IDLE"
                facing={1}
                className="w-[116px] h-[116px] sm:w-[144px] sm:h-[144px]"
              />
            </div>

            <div
              className="absolute top-3 left-2 text-[11px] font-ui font-bold tracking-[0.22em] uppercase px-2.5 py-0.5 bg-[#09090D]/80 border"
              style={{ borderColor: inspected.palette.primary, color: inspected.palette.primary }}
            >
              {ARCHETYPE_BADGE_MAP[inspected.visualArchetype]}
            </div>
          </div>
        </div>

        <aside className="lg:col-span-7 flex flex-col justify-between px-5 py-4 md:px-8 md:py-5 bg-[#09090D]/60 lg:bg-transparent overflow-y-auto kalesh-scroll">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center bg-[#14141A] border border-[#292932] p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuClick();
                    setActiveSlot(0);
                    setSelectedAbilityIdx(0);
                  }}
                  className={`px-3.5 py-1.5 text-xs font-ui font-bold tracking-[0.14em] uppercase cursor-pointer whitespace-nowrap transition-colors ${
                    activeSlot === 0
                      ? 'bg-[#8D101C] text-[#E8E5DF]'
                      : 'text-[#E8E5DF]/55 hover:text-[#E8E5DF]'
                  }`}
                >
                  P1: {p1.name}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuClick();
                    setActiveSlot(1);
                    setSelectedAbilityIdx(0);
                  }}
                  className={`px-3.5 py-1.5 text-xs font-ui font-bold tracking-[0.14em] uppercase cursor-pointer whitespace-nowrap transition-colors ${
                    activeSlot === 1
                      ? 'bg-[#C6A45B] text-[#09090D]'
                      : 'text-[#E8E5DF]/55 hover:text-[#E8E5DF]'
                  }`}
                >
                  {gameMode === 'AI' ? 'CPU' : 'P2'}: {p2.name}
                </button>
              </div>

              <div className="flex items-center bg-[#14141A] border border-[#292932] p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuClick();
                    onToggleMode('AI');
                  }}
                  className={`px-3 py-1.5 text-[11px] font-ui font-bold tracking-[0.16em] uppercase cursor-pointer whitespace-nowrap ${
                    gameMode === 'AI'
                      ? 'bg-[#292932] text-[#C6A45B]'
                      : 'text-[#E8E5DF]/50 hover:text-[#E8E5DF]'
                  }`}
                >
                  1P vs AI
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuClick();
                    onToggleMode('LOCAL_2P');
                  }}
                  className={`px-3 py-1.5 text-[11px] font-ui font-bold tracking-[0.16em] uppercase cursor-pointer whitespace-nowrap ${
                    gameMode === 'LOCAL_2P'
                      ? 'bg-[#292932] text-[#C6A45B]'
                      : 'text-[#E8E5DF]/50 hover:text-[#E8E5DF]'
                  }`}
                >
                  2P Local
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs font-ui font-bold tracking-[0.22em] uppercase text-[#C6A45B]">
                {inspected.tagline}
              </div>
              <h3
                className="font-display text-4xl sm:text-5xl md:text-6xl font-black tracking-wide uppercase leading-[0.88] text-[#E8E5DF] mt-0.5"
                style={{ textShadow: `0 6px 28px ${inspected.palette.primary}44` }}
              >
                {inspected.name}
              </h3>
              <p className="text-sm text-[#E8E5DF]/75 mt-2 leading-relaxed max-w-2xl">
                {inspected.description}
              </p>
              <div className="text-xs font-ui tracking-[0.08em] text-[#C6A45B]/85 mt-1">
                Personality: {inspected.personality}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#292932]">
              <StatMeter icon={<Swords className="w-3.5 h-3.5" />} label="Power" value={inspected.stats.power} color={inspected.palette.primary} />
              <StatMeter icon={<Zap className="w-3.5 h-3.5" />} label="Speed" value={inspected.stats.speed} color="#C6A45B" />
              <StatMeter icon={<Flame className="w-3.5 h-3.5" />} label="Chaos" value={inspected.stats.chaos} color="#B81A28" />
              <StatMeter icon={<Shield className="w-3.5 h-3.5" />} label="Defense" value={inspected.stats.defense} color="#E8E5DF" />
            </div>

            <div className="pt-2 border-t border-[#292932]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-ui font-bold tracking-[0.2em] uppercase text-[#E8E5DF]/60">
                  Signature Attacks ({inspected.abilities.length})
                </span>
                <span className="text-[11px] font-ui tracking-[0.14em] uppercase text-[#C6A45B]/80">
                  Inspect Move
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {inspected.abilities.map((ab, idx) => {
                  const Icon = getAbilityIcon(ab.kind);
                  const active = idx === selectedAbilityIdx;
                  return (
                    <button
                      key={ab.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuClick();
                        setSelectedAbilityIdx(idx);
                      }}
                      onMouseEnter={() => setSelectedAbilityIdx(idx)}
                      className={`group flex flex-col items-center justify-center w-[72px] h-[68px] p-1.5 border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#1B1A22] border-[#C6A45B] shadow-[0_0_18px_rgba(198,164,91,0.22)] -translate-y-0.5'
                          : 'bg-[#14141A] border-[#292932] hover:border-[#C6A45B]/50'
                      }`}
                    >
                      <Icon
                        className="w-5 h-5 mb-1 shrink-0"
                        style={{ color: active ? '#E4C989' : inspected.palette.primary }}
                      />
                      <span className="text-[10px] font-ui font-bold tracking-wide text-[#E8E5DF]/85 leading-tight text-center line-clamp-2">
                        {ab.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {activeAbility && (
                <div className="mt-2.5 flex flex-wrap items-start justify-between gap-3 px-3.5 py-2.5 bg-[#14141A]/90 border border-[#292932]">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-ui font-bold text-sm tracking-wide text-[#E8E5DF]">
                        {activeAbility.name}
                      </span>
                      {activeAbility.vsGenderBonus && (
                        <span className="text-[11px] font-ui font-bold text-[#B81A28] uppercase tracking-wider">
                          Bonus vs {activeAbility.vsGenderBonus.gender}
                        </span>
                      )}
                      {activeAbility.vsCharacterBonus && (
                        <span className="text-[11px] font-ui font-bold text-[#C6A45B] uppercase tracking-wider">
                          Bonus vs Butter Paglu
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#E8E5DF]/70 mt-0.5">{activeAbility.shortDesc}</p>
                  </div>
                  <div className="flex items-center gap-3 font-mono-num text-[11px] text-[#C6A45B] shrink-0">
                    <span>DMG {activeAbility.damage}</span>
                    <span>CD {activeAbility.cooldownSec}s</span>
                  </div>
                </div>
              )}
            </div>

            <div className="kk-corner-frame flex items-center justify-between gap-4 px-4 py-3 bg-[#14141A]/95 border border-[#C6A45B]/30">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[10px] font-ui font-bold tracking-[0.24em] uppercase text-[#C6A45B]">
                  <Crown className="w-3.5 h-3.5" />
                  Ultimate Attack · 100% Meter
                </div>
                <div className="font-display text-2xl sm:text-3xl font-black tracking-wide uppercase text-[#E8E5DF] leading-none mt-0.5">
                  {inspected.ultimate.name}
                </div>
                <p className="text-xs text-[#E8E5DF]/65 mt-0.5 truncate">
                  {inspected.ultimate.flavorText}
                </p>
              </div>
              <div className="font-mono-num text-xs font-bold text-[#C6A45B] shrink-0 hidden sm:block">
                {activeSlot === 0 ? 'SPACE' : 'ENTER'}
              </div>
            </div>
          </div>
        </aside>
      </div>

      <section className="relative z-20 shrink-0 px-4 py-3 md:px-10 bg-[#09090D]/92 border-t border-[#C6A45B]/20">
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 max-w-[1320px] mx-auto">
          {characters.map((c, idx) => {
            const isP1 = p1.id === c.id;
            const isP2 = p2.id === c.id;
            const skewOffset = idx % 2 === 1 ? 'sm:-translate-y-1' : '';
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handlePick(c)}
                className={`group relative h-[96px] sm:h-[112px] overflow-hidden text-left transition-all duration-150 cursor-pointer ${skewOffset} ${
                  isP1 && isP2
                    ? 'scale-[1.03] shadow-[0_0_24px_rgba(198,164,91,0.45)]'
                    : isP1
                    ? 'scale-[1.03] shadow-[0_0_22px_rgba(141,16,28,0.5)]'
                    : isP2
                    ? 'scale-[1.03] shadow-[0_0_22px_rgba(198,164,91,0.4)]'
                    : 'opacity-80 hover:opacity-100 hover:-translate-y-0.5'
                }`}
                style={{
                  background: `linear-gradient(145deg, ${c.palette.primary}38, #14141A 70%)`,
                  border:
                    isP1 && isP2
                      ? '2px solid #E4C989'
                      : isP1
                      ? '2px solid #B81A28'
                      : isP2
                      ? '2px solid #C6A45B'
                      : `1px solid ${c.palette.primary}66`,
                  clipPath:
                    idx % 2 === 0
                      ? 'polygon(0 0, 100% 0, 96% 100%, 0 100%)'
                      : 'polygon(4% 0, 100% 0, 100% 100%, 0 100%)',
                }}
              >
                <img
                  src={c.portraitUrl}
                  alt={c.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#09090D]/20 to-transparent" />

                {(isP1 || isP2) && (
                  <div className="absolute top-1.5 left-1.5 flex items-center gap-1 text-[10px] font-ui font-black tracking-wider">
                    {isP1 && (
                      <span className="px-1.5 py-0.5 bg-[#8D101C] text-[#E8E5DF] border border-[#E4C989]/50">
                        P1
                      </span>
                    )}
                    {isP2 && (
                      <span className="px-1.5 py-0.5 bg-[#C6A45B] text-[#09090D]">
                        {gameMode === 'AI' ? 'CPU' : 'P2'}
                      </span>
                    )}
                  </div>
                )}

                <div className="absolute inset-x-0 bottom-0 px-2 pb-1.5">
                  <div
                    className="h-[2px] w-6 mb-0.5 transition-all duration-200 group-hover:w-12"
                    style={{ backgroundColor: c.palette.primary }}
                  />
                  <div className="font-display text-sm sm:text-lg font-black uppercase leading-none text-[#E8E5DF] truncate">
                    {c.name}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function StatMeter({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] font-ui font-bold uppercase tracking-wider">
        <span className="flex items-center gap-1 text-[#E8E5DF]/65">
          {icon}
          {label}
        </span>
        <span className="font-mono-num text-[#E8E5DF]">{value}</span>
      </div>
      <div className="flex gap-0.5 h-1.5">
        {Array.from({ length: 10 }).map((_, idx) => (
          <div
            key={idx}
            className="flex-1 transition-colors"
            style={{
              backgroundColor: idx < value ? color : '#292932',
            }}
          />
        ))}
      </div>
    </div>
  );
}
