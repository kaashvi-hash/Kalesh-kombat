import { useEffect, useState } from 'react';
import { Play, Users, Map, HelpCircle, Settings, Trophy, ChevronRight, Swords } from 'lucide-react';
import type { ArenaDef, FighterDef, GameMode, MatchStatsRecord } from '../types/game';
import { AtmosphereLayer } from './AtmosphereLayer';
import { MenuFightShowcase } from './MenuFightShowcase';
import { soundEngine } from '../game/audio';

interface MainMenuProps {
  characters: readonly FighterDef[];
  selectedP1: FighterDef;
  selectedP2: FighterDef;
  selectedArena: ArenaDef;
  gameMode: GameMode;
  showEmbers?: boolean;
  stats: MatchStatsRecord;
  onPlay: () => void;
  onOpenCharacters: () => void;
  onOpenArenas: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  onToggleMode: (mode: GameMode) => void;
}

export function MainMenu({
  characters,
  selectedP1,
  selectedP2,
  selectedArena,
  gameMode,
  showEmbers = true,
  stats,
  onPlay,
  onOpenCharacters,
  onOpenArenas,
  onOpenHowToPlay,
  onOpenSettings,
  onToggleMode,
}: MainMenuProps) {
  const [featuredIndex, setFeaturedIndex] = useState(() => {
    const idx = characters.findIndex((c) => c.id === selectedP1.id);
    return idx >= 0 ? idx : 0;
  });
  const [opponentOffset, setOpponentOffset] = useState(() => {
    const p1Idx = characters.findIndex((c) => c.id === selectedP1.id);
    const p2Idx = characters.findIndex((c) => c.id === selectedP2.id);
    if (p1Idx >= 0 && p2Idx >= 0 && p1Idx !== p2Idx) {
      return (p2Idx - p1Idx + characters.length) % characters.length;
    }
    return 1;
  });
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq) {
      setReducedMotion(mq.matches);
      const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener('change', listener);
      return () => mq.removeEventListener('change', listener);
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setFeaturedIndex((i) => (i + 1) % characters.length);
    }, 11400);
    return () => window.clearInterval(timer);
  }, [characters.length]);

  const safeOffset = opponentOffset % characters.length === 0 ? 1 : opponentOffset % characters.length;
  const fighterA = characters[featuredIndex] ?? selectedP1;
  const fighterB = characters[(featuredIndex + safeOffset) % characters.length] ?? selectedP2;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    setMouse({ x: nx, y: ny });
  };

  const handleNextClash = () => {
    soundEngine.playMenuClick();
    setFeaturedIndex((i) => (i + 1) % characters.length);
    setOpponentOffset((o) => ((o + 1) % Math.max(1, characters.length - 1)) + 1);
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setMouse({ x: 0, y: 0 })}
      className="relative w-full h-full overflow-hidden bg-[#09090D] text-[#E8E5DF]"
    >
      {/* Full-bleed live animated fight scene with real playable fighters & arena */}
      <div className="absolute inset-0 scale-[1.03]">
        <MenuFightShowcase
          arena={selectedArena}
          fighterA={fighterA}
          fighterB={fighterB}
          reducedMotion={reducedMotion}
          mouseX={mouse.x}
          mouseY={mouse.y}
        />
      </div>

      {/* Subtle atmospheric smoke + embers */}
      <AtmosphereLayer accentColor="#8D101C" showEmbers={showEmbers} />

      {/* Dramatic 3D tilted rotating metallic floor ring beneath the fight stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute right-[-4%] bottom-[-14%] w-[640px] h-[640px] opacity-40"
      >
        <div
          className="w-full h-full rounded-full animate-kk-floor-spin"
          style={{
            border: '2px solid rgba(198,164,91,0.45)',
            boxShadow:
              '0 0 80px rgba(141,16,28,0.42), inset 0 0 70px rgba(198,164,91,0.16)',
            background:
              'radial-gradient(circle, rgba(141,16,28,0.18) 0%, transparent 62%)',
          }}
        />
      </div>

      {/* Readability scrims: crisp dark obsidian on left, clear open live-fight window on right */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(96deg, #09090D 0%, rgba(9,9,13,0.92) 30%, rgba(9,9,13,0.46) 56%, rgba(9,9,13,0.16) 100%)',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-transparent to-[#09090D]/68 pointer-events-none" />

      {/* Right-side floating 3D matchup badge & live duel controls */}
      <div className="hidden lg:flex flex-col justify-between items-end absolute right-10 top-10 bottom-8 z-10 pointer-events-none">
        {/* 3D Floating Featured Versus Slab */}
        <div
          className="relative flex items-stretch gap-2 p-2 bg-[#111118]/78 border border-[#C6A45B]/40 backdrop-blur-sm shadow-[0_24px_60px_rgba(0,0,0,0.8)] animate-kk-card-float"
          style={{
            transform: `perspective(950px) rotateY(${mouse.x * -9}deg) rotateX(${mouse.y * 6}deg) translateZ(20px)`,
            transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
            transformStyle: 'preserve-3d',
          }}
        >
          <div className="relative w-[88px] h-[112px] overflow-hidden border border-[#C6A45B]/35 bg-[#09090D]">
            <img
              key={fighterA.id}
              src={fighterA.portraitUrl}
              alt={fighterA.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top animate-hero-swap"
            />
            <div className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 bg-gradient-to-t from-[#09090D] via-[#09090D]/80 to-transparent">
              <div className="font-display font-black text-xs tracking-wide leading-none text-[#E8E5DF] truncate">
                {fighterA.name}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center px-1.5">
            <span className="font-display font-black text-2xl italic tracking-tighter text-[#C6A45B] drop-shadow-[0_2px_10px_rgba(198,164,91,0.6)]">
              VS
            </span>
          </div>

          <div className="relative w-[88px] h-[112px] overflow-hidden border border-[#8D101C]/55 bg-[#09090D]">
            <img
              key={fighterB.id}
              src={fighterB.portraitUrl}
              alt={fighterB.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top animate-hero-swap"
            />
            <div className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 bg-gradient-to-t from-[#09090D] via-[#09090D]/80 to-transparent">
              <div className="font-display font-black text-xs tracking-wide leading-none text-[#E8E5DF] truncate text-right">
                {fighterB.name}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom-right live showcase switcher */}
        <div className="pointer-events-auto flex flex-col items-end gap-3">
          <div className="text-right">
            <div className="font-ui font-bold text-[11px] tracking-[0.24em] uppercase text-[#C6A45B]">
              {selectedArena.name}
            </div>
            <div className="font-display font-black text-4xl tracking-wide leading-none text-[#E8E5DF] drop-shadow-[0_6px_22px_rgba(0,0,0,0.95)] mt-0.5">
              {fighterA.name}{' '}
              <span className="text-[#B81A28] italic text-3xl">vs</span>{' '}
              {fighterB.name}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {characters.map((c, idx) => {
              const active = idx === featuredIndex;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-label={`Showcase ${c.name}`}
                  onClick={() => {
                    soundEngine.playMenuClick();
                    setFeaturedIndex(idx);
                  }}
                  className={`flex items-center justify-center h-8 px-2.5 font-mono-num text-[11px] font-bold transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#8D101C] border-[#C6A45B] text-[#E8E5DF] w-11 shadow-[0_0_16px_rgba(141,16,28,0.6)]'
                      : 'bg-[#14141A]/85 border-[#292932] text-[#E8E5DF]/55 hover:border-[#C6A45B]/60 hover:text-[#E8E5DF]'
                  }`}
                >
                  0{idx + 1}
                </button>
              );
            })}

            <button
              type="button"
              onClick={handleNextClash}
              className="flex items-center gap-1.5 h-8 px-3 bg-[#14141A]/90 border border-[#C6A45B]/45 text-[#E4C989] hover:bg-[#8D101C]/80 hover:border-[#E4C989] font-ui font-bold text-[11px] tracking-[0.16em] uppercase transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Swords className="w-3.5 h-3.5" />
              Next Clash
            </button>
          </div>
        </div>
      </div>

      {/* Left-side 3D perspective hero logo & main menu controls */}
      <div className="relative z-10 flex flex-col justify-between h-full px-6 py-6 md:px-14 md:py-10 max-w-2xl animate-screen-in">
        <div className="flex flex-wrap items-center gap-3 text-xs font-ui font-semibold tracking-[0.14em] uppercase text-[#E8E5DF]/65">
          <Trophy className="w-3.5 h-3.5 text-[#C6A45B] shrink-0" />
          <span className="font-mono-num text-[#E8E5DF]">{stats.totalMatches} Matches</span>
          <span className="text-[#C6A45B]/50" aria-hidden="true">/</span>
          <span className="font-mono-num">P1 Wins {stats.p1Wins}</span>
          <span className="text-[#C6A45B]/50" aria-hidden="true">/</span>
          <span className="font-mono-num">Best Combo {stats.highestCombo}x</span>
          <span className="text-[#C6A45B]/50" aria-hidden="true">/</span>
          <span className="font-mono-num text-[#C6A45B]">
            Rivalries {stats.unlockedRivalries.length}/6
          </span>
        </div>

        <div className="my-auto py-4">
          <div className="flex items-center gap-3 mb-2">
            <span className="w-8 h-[2px] bg-[#C6A45B]" aria-hidden="true" />
            <span className="text-xs md:text-sm font-ui font-bold tracking-[0.26em] uppercase text-[#C6A45B]">
              Choose your fighter. Start the kalesh.
            </span>
          </div>

          {/* 3D Extruded Metallic Title reacting to pointer depth */}
          <div
            className="relative overflow-hidden inline-block"
            style={{
              transform: `perspective(1050px) rotateY(${mouse.x * 7}deg) rotateX(${mouse.y * -5}deg)`,
              transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
              transformStyle: 'preserve-3d',
            }}
          >
            <h1
              className="font-display font-black leading-[0.84] tracking-tight text-[#E8E5DF] uppercase kk-3d-title"
              style={{ fontSize: 'clamp(4.4rem, 9vw, 8rem)', textWrap: 'balance' }}
            >
              KALESH
              <span className="block text-[#B81A28] kk-3d-title-crimson">
                KOMBAT
              </span>
            </h1>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#E4C989]/35 to-transparent animate-kk-logo-sheen"
            />
          </div>

          <div className="kk-gold-rule max-w-[340px] my-4" />

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs md:text-sm font-ui font-semibold tracking-[0.12em] uppercase text-[#E8E5DF]/75">
            <span className="text-[#E8E5DF]">{selectedP1.name}</span>
            <span className="text-[#C6A45B] font-black">vs</span>
            <span className="text-[#E8E5DF]">{selectedP2.name}</span>
            <span className="text-[#292932]" aria-hidden="true">|</span>
            <span className="text-[#C6A45B]/90">{selectedArena.name}</span>
          </div>

          <div className="mt-5 inline-flex items-center bg-[#14141A] border border-[#292932] p-0.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                onToggleMode('AI');
              }}
              className={`px-4 py-1.5 text-xs font-ui font-bold tracking-[0.16em] uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                gameMode === 'AI'
                  ? 'bg-[#C6A45B] text-[#09090D]'
                  : 'text-[#E8E5DF]/60 hover:text-[#E8E5DF]'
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
              className={`px-4 py-1.5 text-xs font-ui font-bold tracking-[0.16em] uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                gameMode === 'LOCAL_2P'
                  ? 'bg-[#C6A45B] text-[#09090D]'
                  : 'text-[#E8E5DF]/60 hover:text-[#E8E5DF]'
              }`}
            >
              2P Local
            </button>
          </div>

          <nav className="mt-6 flex flex-col gap-2.5 w-full max-w-[350px]">
            <button
              type="button"
              onClick={() => {
                soundEngine.playSelect();
                onPlay();
              }}
              className="kk-btn-primary group flex items-center justify-between px-6 py-4 text-[#E8E5DF] font-display font-black text-3xl tracking-[0.12em] uppercase cursor-pointer whitespace-nowrap"
            >
              <span className="flex items-center gap-3 relative z-10">
                <Play className="w-5 h-5 fill-[#E4C989] text-[#E4C989]" />
                PLAY
              </span>
              <span className="relative z-10 flex items-center gap-1 text-[11px] font-ui font-bold tracking-[0.18em] text-[#E4C989]/90 group-hover:translate-x-1 transition-transform">
                ENTER ARENA
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                onOpenCharacters();
              }}
              className="kk-btn-steel flex items-center justify-between px-6 py-3 text-[#E8E5DF] font-ui font-bold text-base tracking-[0.16em] uppercase cursor-pointer whitespace-nowrap"
            >
              <span className="flex items-center gap-3">
                <Users className="w-4 h-4 text-[#C6A45B]" />
                CHARACTER SELECT
              </span>
              <span className="font-mono-num text-[11px] text-[#E8E5DF]/45">06</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                onOpenArenas();
              }}
              className="kk-btn-steel flex items-center justify-between px-6 py-3 text-[#E8E5DF] font-ui font-bold text-base tracking-[0.16em] uppercase cursor-pointer whitespace-nowrap"
            >
              <span className="flex items-center gap-3">
                <Map className="w-4 h-4 text-[#C6A45B]" />
                ARENA SELECT
              </span>
              <span className="font-mono-num text-[11px] text-[#E8E5DF]/45">07</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playMenuClick();
                  onOpenHowToPlay();
                }}
                className="kk-btn-steel flex items-center justify-center gap-2 px-4 py-2.5 text-[#E8E5DF]/80 hover:text-[#E8E5DF] font-ui font-bold text-xs tracking-[0.16em] uppercase cursor-pointer whitespace-nowrap"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[#C6A45B]" />
                HOW TO PLAY
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playMenuClick();
                  onOpenSettings();
                }}
                className="kk-btn-steel flex items-center justify-center gap-2 px-4 py-2.5 text-[#E8E5DF]/80 hover:text-[#E8E5DF] font-ui font-bold text-xs tracking-[0.16em] uppercase cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5 text-[#C6A45B]" />
                SETTINGS
              </button>
            </div>
          </nav>
        </div>

        <div className="text-[11px] font-ui tracking-[0.12em] uppercase text-[#E8E5DF]/45 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>P1: A/D Move</span>
          <span className="text-[#C6A45B]/40">·</span>
          <span>W Jump</span>
          <span className="text-[#C6A45B]/40">·</span>
          <span>S Block</span>
          <span className="text-[#C6A45B]/40">·</span>
          <span>F/G Attack</span>
          <span className="text-[#C6A45B]/40">·</span>
          <span>H Special</span>
          <span className="text-[#C6A45B]/40">·</span>
          <span>Space Ultimate</span>
        </div>
      </div>
    </div>
  );
}
