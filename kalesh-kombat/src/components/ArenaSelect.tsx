import { ArrowLeft, Swords, AlertTriangle } from 'lucide-react';
import type { ArenaDef, FighterDef, GameMode } from '../types/game';
import { ArenaPreview } from './ArenaPreview';
import { AtmosphereLayer } from './AtmosphereLayer';
import { soundEngine } from '../game/audio';

interface ArenaSelectProps {
  arenas: readonly ArenaDef[];
  selectedArena: ArenaDef;
  p1: FighterDef;
  p2: FighterDef;
  gameMode: GameMode;
  showEmbers?: boolean;
  onSelectArena: (arena: ArenaDef) => void;
  onBack: () => void;
  onStartFight: () => void;
}

export function ArenaSelect({
  arenas,
  selectedArena,
  p1,
  p2,
  gameMode,
  showEmbers = true,
  onSelectArena,
  onBack,
  onStartFight,
}: ArenaSelectProps) {
  return (
    <div className="relative flex flex-col w-full h-full bg-[#09090D] text-[#E8E5DF] overflow-hidden animate-screen-in">
      <AtmosphereLayer accentColor={selectedArena.accentColor} showEmbers={showEmbers} />

      <header className="relative z-20 flex items-center justify-between gap-4 px-4 py-3 md:px-10 border-b border-[#C6A45B]/20 bg-[#09090D]/85 shrink-0">
        <button
          type="button"
          onClick={() => {
            soundEngine.playMenuClick();
            onBack();
          }}
          className="flex items-center gap-2 text-xs md:text-sm font-ui font-bold tracking-[0.18em] uppercase text-[#E8E5DF]/70 hover:text-[#E8E5DF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#C6A45B]" />
          Fighters
        </button>

        <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-black tracking-[0.08em] uppercase whitespace-nowrap">
          ARENA <span className="text-[#C6A45B]">SELECT</span>
        </h2>

        <button
          type="button"
          onClick={() => {
            soundEngine.playSelect();
            onStartFight();
          }}
          className="kk-btn-primary flex items-center gap-2 px-4 md:px-6 py-2 text-[#E8E5DF] text-xs md:text-sm font-ui font-bold tracking-[0.16em] uppercase cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="relative z-10 flex items-center gap-1.5">
            <Swords className="w-4 h-4 text-[#E4C989]" />
            Fight Now
          </span>
        </button>
      </header>

      <div className="relative z-10 flex-1 flex flex-col justify-between min-h-0 px-4 py-4 md:px-10 md:py-5 gap-4 overflow-y-auto kalesh-scroll">
        <div className="max-w-[1320px] w-full mx-auto flex-1 flex flex-col justify-center gap-4 min-h-0">
          <div className="kk-corner-frame relative w-full h-[260px] sm:h-[340px] lg:h-[380px] overflow-hidden border border-[#C6A45B]/35 bg-[#09090D] shadow-[0_24px_70px_rgba(0,0,0,0.9)]">
            <ArenaPreview key={selectedArena.id} arena={selectedArena} animate={true} />

            <div className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#09090D]/28 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#09090D]/80 via-transparent to-[#09090D]/55" />

            <div className="absolute inset-x-0 bottom-0 p-5 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-xs font-ui font-bold tracking-[0.24em] uppercase text-[#C6A45B]">
                  <span
                    className="w-6 h-[2px]"
                    style={{ backgroundColor: selectedArena.accentColor }}
                    aria-hidden="true"
                  />
                  {selectedArena.subtitle}
                </div>
                <h3 className="font-display text-4xl sm:text-5xl md:text-6xl font-black tracking-wide uppercase leading-[0.88] text-[#E8E5DF] mt-1">
                  {selectedArena.name}
                </h3>
                <p className="text-xs sm:text-sm text-[#E8E5DF]/75 mt-2 max-w-xl leading-relaxed">
                  {selectedArena.description}
                </p>
              </div>

              <div className="shrink-0 bg-[#09090D]/85 border border-[#C6A45B]/35 px-4 py-3 max-w-[270px]">
                <div className="flex items-center gap-1.5 text-[10px] font-ui font-bold tracking-[0.22em] uppercase text-[#C6A45B]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Arena Event
                </div>
                <div className="font-display text-2xl font-black uppercase text-[#E8E5DF] leading-tight mt-0.5">
                  {selectedArena.hazardName}
                </div>
                <div className="text-xs text-[#E8E5DF]/65 mt-0.5 leading-snug">
                  {selectedArena.hazardDesc}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#14141A]/90 border border-[#292932]">
            <div className="flex items-center gap-3">
              <img
                src={p1.portraitUrl}
                alt={p1.name}
                referrerPolicy="no-referrer"
                className="w-10 h-12 object-cover object-top border border-[#B81A28]"
              />
              <div>
                <div className="text-[10px] font-ui font-bold tracking-[0.2em] uppercase text-[#B81A28]">
                  Player 1
                </div>
                <div className="font-display text-xl font-black uppercase leading-none text-[#E8E5DF]">
                  {p1.name}
                </div>
              </div>
            </div>

            <div className="font-display text-3xl font-black text-[#C6A45B] tracking-wider">VS</div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-[10px] font-ui font-bold tracking-[0.2em] uppercase text-[#C6A45B]">
                  {gameMode === 'AI' ? 'CPU Opponent' : 'Player 2'}
                </div>
                <div className="font-display text-xl font-black uppercase leading-none text-[#E8E5DF]">
                  {p2.name}
                </div>
              </div>
              <img
                src={p2.portraitUrl}
                alt={p2.name}
                referrerPolicy="no-referrer"
                className="w-10 h-12 object-cover object-top border border-[#C6A45B]"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playSelect();
                onStartFight();
              }}
              className="kk-btn-primary px-7 py-2.5 text-[#E8E5DF] font-display font-black text-2xl tracking-[0.12em] uppercase cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="relative z-10">Enter Versus</span>
            </button>
          </div>
        </div>

        <section className="max-w-[1320px] w-full mx-auto shrink-0">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {arenas.map((a, idx) => {
              const active = a.id === selectedArena.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuClick();
                    onSelectArena(a);
                  }}
                  className={`group relative h-[106px] sm:h-[118px] overflow-hidden text-left transition-all duration-200 cursor-pointer ${
                    active
                      ? 'border-2 border-[#C6A45B] scale-[1.03] shadow-[0_0_24px_rgba(198,164,91,0.35)]'
                      : 'border border-[#292932] opacity-80 hover:opacity-100 hover:border-[#C6A45B]/55 hover:-translate-y-0.5'
                  }`}
                >
                  <ArenaPreview arena={a} animate={active} />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#09090D]/30 to-transparent" />
                  <div className="absolute top-2 left-2 font-mono-num text-[10px] font-bold text-[#C6A45B] bg-[#09090D]/75 px-1.5 py-0.5">
                    0{idx + 1}
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-2.5">
                    <div className="font-display text-xl font-black uppercase leading-none text-[#E8E5DF] truncate">
                      {a.name}
                    </div>
                    <div className="text-[10px] font-ui font-semibold tracking-wider uppercase text-[#C6A45B]/85 truncate mt-0.5">
                      {a.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
