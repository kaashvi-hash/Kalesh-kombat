import { RotateCcw, Users, Map, Home, Trophy } from 'lucide-react';
import type { MatchEndData, MatchStatsRecord } from '../types/game';
import { AtmosphereLayer } from './AtmosphereLayer';
import { FighterIdleCanvas } from './FighterIdleCanvas';
import { soundEngine } from '../game/audio';

interface VictoryScreenProps {
  data: MatchEndData;
  stats: MatchStatsRecord;
  showEmbers?: boolean;
  onRematch: () => void;
  onChangeCharacter: () => void;
  onChangeArena: () => void;
  onMainMenu: () => void;
}

export function VictoryScreen({
  data,
  stats,
  showEmbers = true,
  onRematch,
  onChangeCharacter,
  onChangeArena,
  onMainMenu,
}: VictoryScreenProps) {
  const { winnerDef, loserDef, arena } = data;
  const winnerLabel =
    data.winnerIndex === 0 ? 'Player 1' : data.winnerIsAI ? 'CPU Opponent' : 'Player 2';

  return (
    <div className="relative flex items-center justify-center w-full h-full bg-[#09090D] text-[#E8E5DF] overflow-hidden p-5 md:p-10 animate-screen-in">
      <AtmosphereLayer accentColor={winnerDef.palette.primary} showEmbers={showEmbers} />

      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          background: `radial-gradient(ellipse at 30% 48%, ${winnerDef.palette.primary}66 0%, transparent 58%)`,
        }}
      />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-center">
        <div className="md:col-span-5 flex flex-col items-center md:items-start relative">
          <div
            className="kk-corner-frame relative w-full max-w-[320px] aspect-[3/4] overflow-hidden border-2 bg-[#14141A] shadow-[0_24px_70px_rgba(0,0,0,0.9)]"
            style={{
              borderColor: winnerDef.palette.primary,
              boxShadow: `0 22px 64px ${winnerDef.palette.primary}38`,
            }}
          >
            <img
              src={winnerDef.portraitUrl}
              alt={winnerDef.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090D]/90 via-transparent to-transparent" />
            <div className="absolute bottom-2 right-2">
              <FighterIdleCanvas
                fighter={winnerDef}
                action="VICTORY"
                facing={-1}
                className="w-[126px] h-[126px] drop-shadow-[0_8px_20px_rgba(0,0,0,0.9)]"
              />
            </div>
            <div
              className="absolute top-3 left-3 px-2.5 py-0.5 bg-[#09090D]/85 border font-ui font-bold text-[10px] tracking-[0.22em] uppercase"
              style={{ borderColor: winnerDef.palette.primary, color: '#E4C989' }}
            >
              {winnerDef.tagline}
            </div>
          </div>
        </div>

        <div className="md:col-span-7 flex flex-col gap-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-ui font-bold tracking-[0.24em] uppercase text-[#C6A45B]">
              <Trophy className="w-4 h-4 shrink-0" />
              {winnerLabel} Victory · {arena.name}
            </div>

            <h2
              className="font-display font-black text-5xl sm:text-6xl md:text-7xl uppercase leading-[0.86] text-[#E8E5DF] mt-1"
              style={{ textShadow: `0 6px 32px ${winnerDef.palette.primary}55` }}
            >
              {winnerDef.name}
            </h2>

            <div className="kk-gold-rule my-3 max-w-md" />

            <p className="text-base md:text-lg text-[#E8E5DF]/85 italic leading-relaxed">
              “{winnerDef.victoryQuote}”
            </p>

            {data.specialInteractionTriggered && (
              <div className="mt-2.5 inline-flex items-center gap-2 px-3 py-1 bg-[#14141A] border border-[#C6A45B]/45 text-xs font-ui font-bold tracking-[0.16em] uppercase text-[#E4C989]">
                Rivalry Triggered: {data.specialInteractionTriggered}
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4 py-4 border-y border-[#C6A45B]/25">
            <div>
              <div className="text-[11px] font-ui font-bold tracking-[0.16em] uppercase text-[#E8E5DF]/55">
                Rounds Won
              </div>
              <div className="font-mono-num text-2xl font-bold text-[#E8E5DF] mt-0.5">
                {data.p1Rounds} – {data.p2Rounds}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-ui font-bold tracking-[0.16em] uppercase text-[#E8E5DF]/55">
                Total Damage
              </div>
              <div className="font-mono-num text-2xl font-bold text-[#E8E5DF] mt-0.5">
                {data.p1Damage} / {data.p2Damage}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-ui font-bold tracking-[0.16em] uppercase text-[#E8E5DF]/55">
                Peak Combo
              </div>
              <div className="font-mono-num text-2xl font-bold text-[#C6A45B] mt-0.5">
                {Math.max(data.p1MaxCombo, data.p2MaxCombo)}x
              </div>
            </div>
          </div>

          <div className="text-xs font-ui tracking-[0.12em] uppercase text-[#E8E5DF]/55 flex flex-wrap gap-x-3 gap-y-1">
            <span>Defeated: {loserDef.name}</span>
            <span className="text-[#C6A45B]/45" aria-hidden="true">/</span>
            <span className="font-mono-num">Matches {stats.totalMatches}</span>
            <span className="text-[#C6A45B]/45" aria-hidden="true">/</span>
            <span className="font-mono-num">P1 {stats.p1Wins}</span>
            <span className="text-[#C6A45B]/45" aria-hidden="true">/</span>
            <span className="font-mono-num">P2 {stats.p2Wins}</span>
            <span className="text-[#C6A45B]/45" aria-hidden="true">/</span>
            <span className="font-mono-num">CPU {stats.aiWins}</span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.playSelect();
                onRematch();
              }}
              className="kk-btn-primary flex items-center justify-center gap-2 px-5 py-3.5 text-[#E8E5DF] font-display font-black text-2xl tracking-[0.12em] uppercase cursor-pointer whitespace-nowrap"
            >
              <span className="relative z-10 flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-[#E4C989]" />
                Rematch
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                onChangeCharacter();
              }}
              className="kk-btn-steel flex items-center justify-center gap-2 px-5 py-3.5 text-[#E8E5DF] font-ui font-bold text-xs sm:text-sm tracking-[0.16em] uppercase cursor-pointer whitespace-nowrap"
            >
              <Users className="w-4 h-4 text-[#C6A45B]" />
              Character Select
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                onChangeArena();
              }}
              className="kk-btn-steel flex items-center justify-center gap-2 px-5 py-3 text-[#E8E5DF]/85 font-ui font-bold text-xs sm:text-sm tracking-[0.16em] uppercase cursor-pointer whitespace-nowrap"
            >
              <Map className="w-4 h-4 text-[#C6A45B]" />
              Arena Select
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                onMainMenu();
              }}
              className="kk-btn-steel flex items-center justify-center gap-2 px-5 py-3 text-[#E8E5DF]/85 font-ui font-bold text-xs sm:text-sm tracking-[0.16em] uppercase cursor-pointer whitespace-nowrap"
            >
              <Home className="w-4 h-4 text-[#C6A45B]" />
              Main Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
