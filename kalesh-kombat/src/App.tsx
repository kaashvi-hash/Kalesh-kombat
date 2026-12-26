import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ArenaDef,
  FighterDef,
  GameMode,
  GameSettings,
  HudSnapshot,
  MatchEndData,
  MatchStatsRecord,
  ScreenId,
} from './types/game';
import { CHARACTER_REGISTRY, getRandomCharacter } from './data/characters';
import { ARENA_REGISTRY } from './data/arenas';
import { KaleshEngine, type InputState } from './game/engine';
import { loadSettings, loadStats, resetStats, saveSettings, saveStats } from './game/storage';
import { soundEngine } from './game/audio';
import { MainMenu } from './components/MainMenu';
import { CharacterSelect } from './components/CharacterSelect';
import { ArenaSelect } from './components/ArenaSelect';
import { VersusScreen } from './components/VersusScreen';
import { FightHud } from './components/FightHud';
import { MobileControls } from './components/MobileControls';
import { VictoryScreen } from './components/VictoryScreen';
import { HowToPlayModal } from './components/HowToPlayModal';
import { SettingsModal } from './components/SettingsModal';

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('MENU');
  const [gameMode, setGameMode] = useState<GameMode>('AI');
  const [p1, setP1] = useState<FighterDef>(CHARACTER_REGISTRY[0]);
  const [p2, setP2] = useState<FighterDef>(CHARACTER_REGISTRY[5]);
  const [arena, setArena] = useState<ArenaDef>(ARENA_REGISTRY[0]);
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [stats, setStats] = useState<MatchStatsRecord>(() => loadStats());

  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [paused, setPaused] = useState(false);

  const [matchKey, setMatchKey] = useState(0);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [matchEnd, setMatchEnd] = useState<MatchEndData | null>(null);
  const [isTouchViewport, setIsTouchViewport] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<KaleshEngine | null>(null);

  useEffect(() => {
    soundEngine.configure(settings);
  }, [settings]);

  useEffect(() => {
    const check = () => {
      setIsTouchViewport(
        window.innerWidth < 900 || 'ontouchstart' in window || navigator.maxTouchPoints > 0
      );
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const handleSettingsChange = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    soundEngine.configure(next);
    engineRef.current?.setSettings(next);
  }, []);

  const handleResetStats = useCallback(() => {
    const empty = resetStats();
    setStats(empty);
  }, []);

  const beginVersus = useCallback(() => {
    soundEngine.unlock();
    setPaused(false);
    setMatchEnd(null);
    setScreen('VERSUS');
  }, []);

  const startFightDirect = useCallback(() => {
    soundEngine.unlock();
    setPaused(false);
    setMatchEnd(null);
    setMatchKey((k) => k + 1);
    setScreen('FIGHTING');
  }, []);

  useEffect(() => {
    if (screen !== 'FIGHTING') {
      engineRef.current?.destroy();
      engineRef.current = null;
      setHud(null);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new KaleshEngine(
      canvas,
      p1,
      p2,
      arena,
      gameMode === 'AI',
      settings,
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onRivalryUnlocked: (rivalryId) => {
          setStats((prev) => {
            if (prev.unlockedRivalries.includes(rivalryId)) return prev;
            const next: MatchStatsRecord = {
              ...prev,
              unlockedRivalries: [...prev.unlockedRivalries, rivalryId],
            };
            saveStats(next);
            return next;
          });
        },
        onMatchEnd: (data) => {
          setStats((prev) => {
            const next: MatchStatsRecord = {
              p1Wins: prev.p1Wins + (data.winnerIndex === 0 ? 1 : 0),
              p2Wins: prev.p2Wins + (data.winnerIndex === 1 && !data.winnerIsAI ? 1 : 0),
              aiWins: prev.aiWins + (data.winnerIndex === 1 && data.winnerIsAI ? 1 : 0),
              totalMatches: prev.totalMatches + 1,
              highestCombo: Math.max(prev.highestCombo, data.p1MaxCombo, data.p2MaxCombo),
              characterWins: {
                ...prev.characterWins,
                [data.winnerDef.id]: (prev.characterWins[data.winnerDef.id] ?? 0) + 1,
              },
              unlockedRivalries: prev.unlockedRivalries,
            };
            saveStats(next);
            return next;
          });
          setMatchEnd(data);
          setScreen('VICTORY');
        },
      }
    );
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, matchKey, p1.id, p2.id, arena.id, gameMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (screen !== 'FIGHTING' || !canvas) return;
    const syncSize = () => {
      const dpr =
        settings.graphicsQuality === 'HIGH'
          ? Math.min(2, window.devicePixelRatio || 1)
          : settings.graphicsQuality === 'MEDIUM'
          ? 1
          : 0.75;
      canvas.width = Math.max(320, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(240, Math.floor(window.innerHeight * dpr));
    };
    syncSize();
    window.addEventListener('resize', syncSize);
    return () => window.removeEventListener('resize', syncSize);
  }, [screen, settings.graphicsQuality]);

  useEffect(() => {
    engineRef.current?.setPaused(paused || showSettings || showHowToPlay);
  }, [paused, showSettings, showHowToPlay]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && screen === 'FIGHTING' && !showHowToPlay && !showSettings) {
        setPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, showHowToPlay, showSettings]);

  const handleTouchInput = useCallback((patch: Partial<InputState>) => {
    engineRef.current?.setTouchInput(0, patch);
  }, []);

  const handleRandomize = useCallback(() => {
    const r1 = getRandomCharacter();
    const r2 = getRandomCharacter(r1.id);
    setP1(r1);
    setP2(r2);
  }, []);

  const showEmbers = settings.graphicsQuality !== 'LOW' && !settings.reducedMotion;

  const showTouch =
    screen === 'FIGHTING' &&
    !paused &&
    (settings.showTouchControls === 'ALWAYS' ||
      (settings.showTouchControls === 'AUTO' && isTouchViewport));

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#09090D] text-[#E8E5DF]">
      {screen === 'MENU' && (
        <MainMenu
          characters={CHARACTER_REGISTRY}
          selectedP1={p1}
          selectedP2={p2}
          selectedArena={arena}
          gameMode={gameMode}
          showEmbers={showEmbers}
          stats={stats}
          onPlay={beginVersus}
          onOpenCharacters={() => setScreen('CHARACTER_SELECT')}
          onOpenArenas={() => setScreen('ARENA_SELECT')}
          onOpenHowToPlay={() => setShowHowToPlay(true)}
          onOpenSettings={() => setShowSettings(true)}
          onToggleMode={setGameMode}
        />
      )}

      {screen === 'CHARACTER_SELECT' && (
        <CharacterSelect
          characters={CHARACTER_REGISTRY}
          p1={p1}
          p2={p2}
          gameMode={gameMode}
          showEmbers={showEmbers}
          onSelectP1={setP1}
          onSelectP2={setP2}
          onToggleMode={setGameMode}
          onRandomize={handleRandomize}
          onBack={() => setScreen('MENU')}
          onNext={() => setScreen('ARENA_SELECT')}
        />
      )}

      {screen === 'ARENA_SELECT' && (
        <ArenaSelect
          arenas={ARENA_REGISTRY}
          selectedArena={arena}
          p1={p1}
          p2={p2}
          gameMode={gameMode}
          showEmbers={showEmbers}
          onSelectArena={setArena}
          onBack={() => setScreen('CHARACTER_SELECT')}
          onStartFight={beginVersus}
        />
      )}

      {screen === 'VERSUS' && (
        <VersusScreen
          p1={p1}
          p2={p2}
          arena={arena}
          gameMode={gameMode}
          showEmbers={showEmbers}
          onContinue={startFightDirect}
        />
      )}

      {screen === 'FIGHTING' && (
        <div className="relative w-full h-full bg-[#09090D]">
          <canvas ref={canvasRef} className="block w-full h-full" />

          {hud && (
            <FightHud
              hud={hud}
              isMuted={!settings.sfxEnabled && !settings.musicEnabled}
              onToggleMute={() => {
                const muted = !settings.sfxEnabled && !settings.musicEnabled;
                handleSettingsChange({
                  ...settings,
                  sfxEnabled: muted,
                  musicEnabled: muted,
                });
              }}
              onPause={() => setPaused((p) => !p)}
            />
          )}

          {showTouch && (
            <MobileControls
              onInputChange={handleTouchInput}
              ultimateReady={Boolean(hud && hud.p1.meter >= 100)}
            />
          )}

          {paused && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#09090D]/80 p-4 animate-screen-in">
              <div className="kk-corner-frame w-full max-w-sm bg-[#14141A] border border-[#C6A45B]/40 p-6 space-y-3 shadow-[0_24px_80px_rgba(0,0,0,0.95)]">
                <h3 className="font-display font-black text-4xl text-center tracking-[0.12em] uppercase text-[#E8E5DF] mb-3">
                  PAU<span className="text-[#C6A45B]">SED</span>
                </h3>
                <div className="kk-gold-rule mb-3" />
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="kk-btn-primary w-full py-3 text-[#E8E5DF] font-display font-black text-2xl tracking-[0.12em] uppercase cursor-pointer"
                >
                  <span className="relative z-10">Resume</span>
                </button>
                <button
                  type="button"
                  onClick={startFightDirect}
                  className="kk-btn-steel w-full py-2.5 text-[#E8E5DF] font-ui font-bold text-xs tracking-[0.16em] uppercase cursor-pointer"
                >
                  Restart Match
                </button>
                <button
                  type="button"
                  onClick={() => setShowHowToPlay(true)}
                  className="kk-btn-steel w-full py-2.5 text-[#E8E5DF]/85 font-ui font-bold text-xs tracking-[0.16em] uppercase cursor-pointer"
                >
                  Controls &amp; Moves
                </button>
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="kk-btn-steel w-full py-2.5 text-[#E8E5DF]/85 font-ui font-bold text-xs tracking-[0.16em] uppercase cursor-pointer"
                >
                  Settings
                </button>
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPaused(false);
                      setScreen('CHARACTER_SELECT');
                    }}
                    className="py-2 bg-[#09090D] hover:bg-[#292932] text-[#E8E5DF]/75 border border-[#292932] font-ui font-bold text-xs tracking-[0.14em] uppercase cursor-pointer"
                  >
                    Fighters
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaused(false);
                      setScreen('MENU');
                    }}
                    className="py-2 bg-[#09090D] hover:bg-[#292932] text-[#E8E5DF]/75 border border-[#292932] font-ui font-bold text-xs tracking-[0.14em] uppercase cursor-pointer"
                  >
                    Main Menu
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {screen === 'VICTORY' && matchEnd && (
        <VictoryScreen
          data={matchEnd}
          stats={stats}
          showEmbers={showEmbers}
          onRematch={beginVersus}
          onChangeCharacter={() => setScreen('CHARACTER_SELECT')}
          onChangeArena={() => setScreen('ARENA_SELECT')}
          onMainMenu={() => setScreen('MENU')}
        />
      )}

      {showHowToPlay && <HowToPlayModal onClose={() => setShowHowToPlay(false)} />}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onChange={handleSettingsChange}
          onResetStats={handleResetStats}
          onClose={() => setShowSettings(false)}
        />
      )}
    </main>
  );
}
