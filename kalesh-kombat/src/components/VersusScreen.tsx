import { useEffect } from 'react';
import { FastForward, MapPin } from 'lucide-react';
import type { ArenaDef, FighterDef, GameMode } from '../types/game';
import { findRivalry } from '../data/rivalries';
import { AtmosphereLayer } from './AtmosphereLayer';
import { soundEngine } from '../game/audio';

interface VersusScreenProps {
  p1: FighterDef;
  p2: FighterDef;
  arena: ArenaDef;
  gameMode: GameMode;
  showEmbers?: boolean;
  onContinue: () => void;
}

export function VersusScreen({
  p1,
  p2,
  arena,
  gameMode,
  showEmbers = true,
  onContinue,
}: VersusScreenProps) {
  const rivalry = findRivalry(p1.id, p2.id);
  const p1First = rivalry ? rivalry.fighters[0] === p1.id : true;
  const lineP1 = rivalry ? (p1First ? rivalry.lineA : rivalry.lineB) : p1.introQuote;
  const lineP2 = rivalry ? (p1First ? rivalry.lineB : rivalry.lineA) : p2.introQuote;

  useEffect(() => {
    soundEngine.playSelect();
    const timer = window.setTimeout(() => {
      onContinue();
    }, 3100);

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [onContinue]);

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#09090D] text-[#E8E5DF] cursor-pointer"
      onClick={onContinue}
    >
      <AtmosphereLayer accentColor={rivalry?.accentColor ?? '#8D101C'} showEmbers={showEmbers} />

      <div className="absolute inset-0 grid grid-cols-1 md:grid-cols-2">
        <div className="relative overflow-hidden animate-vs-left">
          <div
            className="absolute inset-0 opacity-45"
            style={{
              background: `linear-gradient(135deg, ${p1.palette.primary}66 0%, #09090D 72%)`,
            }}
          />
          <img
            src={p1.portraitUrl}
            alt={p1.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090D]/20 via-transparent to-[#09090D]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-transparent to-[#09090D]/70" />
        </div>

        <div className="relative overflow-hidden animate-vs-right hidden md:block">
          <div
            className="absolute inset-0 opacity-45"
            style={{
              background: `linear-gradient(225deg, ${p2.palette.primary}66 0%, #09090D 72%)`,
            }}
          />
          <img
            src={p2.portraitUrl}
            alt={p2.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top -scale-x-100"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-[#09090D]/20 via-transparent to-[#09090D]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-transparent to-[#09090D]/70" />
        </div>
      </div>

      <div className="relative z-20 flex flex-col items-center pt-6 md:pt-8 px-4">
        <div className="flex items-center gap-2 text-xs font-ui font-bold tracking-[0.26em] uppercase text-[#C6A45B]">
          <MapPin className="w-3.5 h-3.5" />
          {arena.name}
        </div>
        <div className="text-[11px] font-ui tracking-[0.18em] uppercase text-[#E8E5DF]/65 mt-0.5">
          {arena.subtitle}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center">
        <div className="hidden md:block absolute h-[74%] w-[2px] bg-gradient-to-b from-transparent via-[#C6A45B]/80 to-transparent rotate-[14deg]" />

        <div className="animate-vs-emblem flex flex-col items-center text-center">
          <div
            className="font-display font-black leading-none tracking-tight select-none"
            style={{
              fontSize: 'clamp(5.5rem, 15vw, 12rem)',
              background: 'linear-gradient(180deg, #E4C989 0%, #C6A45B 45%, #8D101C 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 12px 38px rgba(0,0,0,0.95))',
            }}
          >
            VS
          </div>
          {rivalry && (
            <div className="mt-1 px-4 py-1 bg-[#09090D]/85 border border-[#C6A45B]/50 font-ui font-bold text-xs md:text-sm tracking-[0.24em] uppercase text-[#E4C989]">
              {rivalry.title}
            </div>
          )}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-20 px-5 pb-6 md:px-12 md:pb-8">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div className="bg-[#09090D]/82 border border-[#8D101C]/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-ui font-bold text-[11px] tracking-[0.22em] uppercase text-[#B81A28]">
                Player 1
              </span>
              <span className="font-ui text-[11px] tracking-[0.14em] uppercase text-[#C6A45B]/80">
                {p1.tagline}
              </span>
            </div>
            <div className="font-display font-black text-3xl md:text-5xl uppercase leading-none text-[#E8E5DF] mt-0.5">
              {p1.name}
            </div>
            <p className="text-sm text-[#E8E5DF]/80 italic mt-1.5">“{lineP1}”</p>
          </div>

          <div className="bg-[#09090D]/82 border border-[#C6A45B]/60 p-4 md:text-right">
            <div className="flex items-center justify-between gap-2 md:flex-row-reverse">
              <span className="font-ui font-bold text-[11px] tracking-[0.22em] uppercase text-[#C6A45B]">
                {gameMode === 'AI' ? 'CPU Opponent' : 'Player 2'}
              </span>
              <span className="font-ui text-[11px] tracking-[0.14em] uppercase text-[#E8E5DF]/60">
                {p2.tagline}
              </span>
            </div>
            <div className="font-display font-black text-3xl md:text-5xl uppercase leading-none text-[#E8E5DF] mt-0.5">
              {p2.name}
            </div>
            <p className="text-sm text-[#E8E5DF]/80 italic mt-1.5">“{lineP2}”</p>
          </div>
        </div>

        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onContinue();
            }}
            className="flex items-center gap-2 px-5 py-2 bg-[#14141A]/90 hover:bg-[#8D101C] border border-[#C6A45B]/45 text-xs font-ui font-bold tracking-[0.22em] uppercase text-[#E8E5DF] cursor-pointer transition-colors"
          >
            <FastForward className="w-3.5 h-3.5 text-[#C6A45B]" />
            Skip to Fight
          </button>
        </div>
      </div>
    </div>
  );
}
