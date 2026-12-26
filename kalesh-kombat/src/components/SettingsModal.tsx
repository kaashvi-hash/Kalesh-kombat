import { useEffect, useState } from 'react';
import { X, RotateCcw, Maximize2, Minimize2, Volume2, VolumeX, Music } from 'lucide-react';
import type { Difficulty, GameSettings, GraphicsQuality } from '../types/game';
import { soundEngine } from '../game/audio';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onResetStats: () => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onChange, onResetStats, onClose }: SettingsModalProps) {
  const [tab, setTab] = useState<'AUDIO_DISPLAY' | 'GAMEPLAY' | 'CONTROLS'>('AUDIO_DISPLAY');
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    syncFs();
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  const update = (patch: Partial<GameSettings>) => {
    soundEngine.playMenuClick();
    onChange({ ...settings, ...patch });
  };

  const toggleFullscreen = async () => {
    soundEngine.playMenuClick();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted inside sandboxed frames
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090D]/85 p-4 animate-screen-in">
      <div className="kk-corner-frame w-full max-w-xl bg-[#14141A] border border-[#C6A45B]/35 shadow-[0_24px_80px_rgba(0,0,0,0.95)] overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#292932] bg-[#09090D]/60">
          <h3 className="font-display text-3xl font-black tracking-[0.08em] uppercase text-[#E8E5DF]">
            SET<span className="text-[#C6A45B]">TINGS</span>
          </h3>
          <button
            type="button"
            aria-label="Close settings"
            onClick={() => {
              soundEngine.playMenuClick();
              onClose();
            }}
            className="p-1.5 text-[#E8E5DF]/60 hover:text-[#E8E5DF] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-1 px-6 pt-3 pb-2 border-b border-[#292932]">
          {(
            [
              ['AUDIO_DISPLAY', 'Audio & Display'],
              ['GAMEPLAY', 'Gameplay'],
              ['CONTROLS', 'Keyboard'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                setTab(id);
              }}
              className={`px-3.5 py-1.5 text-xs font-ui font-bold tracking-[0.14em] uppercase cursor-pointer whitespace-nowrap transition-colors ${
                tab === id
                  ? 'bg-[#C6A45B] text-[#09090D]'
                  : 'text-[#E8E5DF]/60 hover:text-[#E8E5DF]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-5 text-sm overflow-y-auto kalesh-scroll">
          {tab === 'AUDIO_DISPLAY' && (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-ui font-bold text-[#E8E5DF] uppercase tracking-wider text-xs">
                    <Music className="w-3.5 h-3.5 text-[#C6A45B]" />
                    Music Volume
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-xs text-[#C6A45B]">
                      {Math.round(settings.musicVolume * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => update({ musicEnabled: !settings.musicEnabled })}
                      className={`px-2 py-0.5 text-[10px] font-ui font-bold uppercase tracking-wider border cursor-pointer ${
                        settings.musicEnabled
                          ? 'bg-[#292932] border-[#C6A45B]/60 text-[#E4C989]'
                          : 'bg-[#09090D] border-[#292932] text-[#E8E5DF]/45'
                      }`}
                    >
                      {settings.musicEnabled ? 'ON' : 'MUTED'}
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.musicVolume}
                  onChange={(e) =>
                    onChange({ ...settings, musicVolume: Number(e.target.value) })
                  }
                  className="w-full accent-[#C6A45B] cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-ui font-bold text-[#E8E5DF] uppercase tracking-wider text-xs">
                    {settings.sfxEnabled ? (
                      <Volume2 className="w-3.5 h-3.5 text-[#C6A45B]" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-[#E8E5DF]/40" />
                    )}
                    Sound Effects Volume
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-xs text-[#C6A45B]">
                      {Math.round(settings.sfxVolume * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => update({ sfxEnabled: !settings.sfxEnabled })}
                      className={`px-2 py-0.5 text-[10px] font-ui font-bold uppercase tracking-wider border cursor-pointer ${
                        settings.sfxEnabled
                          ? 'bg-[#292932] border-[#C6A45B]/60 text-[#E4C989]'
                          : 'bg-[#09090D] border-[#292932] text-[#E8E5DF]/45'
                      }`}
                    >
                      {settings.sfxEnabled ? 'ON' : 'MUTED'}
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.sfxVolume}
                  onChange={(e) =>
                    onChange({ ...settings, sfxVolume: Number(e.target.value) })
                  }
                  className="w-full accent-[#C6A45B] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <ToggleButton
                  label="Character Voices"
                  active={settings.voiceEnabled}
                  onClick={() => update({ voiceEnabled: !settings.voiceEnabled })}
                />
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-ui font-bold tracking-[0.14em] uppercase bg-[#09090D] text-[#E8E5DF] border border-[#292932] hover:border-[#C6A45B]/60 cursor-pointer transition-colors"
                >
                  <span>Fullscreen</span>
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4 text-[#C6A45B]" />
                  ) : (
                    <Maximize2 className="w-4 h-4 text-[#C6A45B]" />
                  )}
                </button>
              </div>

              <div className="space-y-2">
                <div className="font-ui font-bold text-xs uppercase tracking-[0.16em] text-[#E8E5DF]/80">
                  Graphics Quality
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 bg-[#09090D] border border-[#292932]">
                  {(['HIGH', 'MEDIUM', 'LOW'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => update({ graphicsQuality: q })}
                      className={`py-2 text-xs font-ui font-bold tracking-[0.14em] uppercase cursor-pointer transition-colors ${
                        settings.graphicsQuality === q
                          ? 'bg-[#8D101C] text-[#E8E5DF] border border-[#C6A45B]/50'
                          : 'text-[#E8E5DF]/55 hover:text-[#E8E5DF]'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <ToggleButton
                label="Reduce Camera Shake & Particles"
                active={settings.reducedMotion}
                onClick={() => update({ reducedMotion: !settings.reducedMotion })}
              />
            </>
          )}

          {tab === 'GAMEPLAY' && (
            <>
              <div className="space-y-2">
                <div className="font-ui font-bold text-xs uppercase tracking-[0.16em] text-[#E8E5DF]/80">
                  AI Difficulty
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 bg-[#09090D] border border-[#292932]">
                  {(['EASY', 'NORMAL', 'SAVAGE'] as Difficulty[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => update({ difficulty: d })}
                      className={`py-2 text-xs font-ui font-bold tracking-[0.14em] uppercase cursor-pointer transition-colors ${
                        settings.difficulty === d
                          ? 'bg-[#C6A45B] text-[#09090D]'
                          : 'text-[#E8E5DF]/55 hover:text-[#E8E5DF]'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-ui font-bold text-xs uppercase tracking-[0.16em] text-[#E8E5DF]/80">
                  Round Timer
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 bg-[#09090D] border border-[#292932]">
                  {([60, 99, 0] as const).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => update({ roundTimeSec: sec })}
                      className={`py-2 text-xs font-ui font-bold tracking-[0.14em] uppercase cursor-pointer transition-colors ${
                        settings.roundTimeSec === sec
                          ? 'bg-[#C6A45B] text-[#09090D]'
                          : 'text-[#E8E5DF]/55 hover:text-[#E8E5DF]'
                      }`}
                    >
                      {sec === 0 ? 'Infinite' : `${sec}s`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-ui font-bold text-xs uppercase tracking-[0.16em] text-[#E8E5DF]/80">
                  On-Screen Touch Controls
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 bg-[#09090D] border border-[#292932]">
                  {(['AUTO', 'ALWAYS', 'OFF'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => update({ showTouchControls: opt })}
                      className={`py-2 text-xs font-ui font-bold tracking-[0.14em] uppercase cursor-pointer transition-colors ${
                        settings.showTouchControls === opt
                          ? 'bg-[#C6A45B] text-[#09090D]'
                          : 'text-[#E8E5DF]/55 hover:text-[#E8E5DF]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'CONTROLS' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <div className="font-ui font-bold text-xs tracking-[0.2em] uppercase text-[#B81A28] mb-2.5">
                  Player 1
                </div>
                <KeyRow k="A / D" label="Move / Double-tap Dodge" />
                <KeyRow k="W" label="Jump" />
                <KeyRow k="S" label="Block" />
                <KeyRow k="Q" label="Quick Back-Dodge" />
                <KeyRow k="F" label="Punch" />
                <KeyRow k="G" label="Kick" />
                <KeyRow k="H" label="Cycle Special Attack" />
                <KeyRow k="SPACE" label="Ultimate (100%)" />
              </div>

              <div>
                <div className="font-ui font-bold text-xs tracking-[0.2em] uppercase text-[#C6A45B] mb-2.5">
                  Player 2 (Local)
                </div>
                <KeyRow k="← / →" label="Move / Double-tap Dodge" />
                <KeyRow k="↑" label="Jump" />
                <KeyRow k="↓" label="Block" />
                <KeyRow k="J" label="Punch" />
                <KeyRow k="K" label="Kick" />
                <KeyRow k="L" label="Cycle Special Attack" />
                <KeyRow k="ENTER" label="Ultimate (100%)" />
                <KeyRow k="ESC" label="Pause Match" />
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-[#292932] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                onResetStats();
              }}
              className="flex items-center gap-1.5 text-xs font-ui font-bold tracking-wider uppercase text-[#B81A28] hover:text-[#E4C989] cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Score History
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playSelect();
                onClose();
              }}
              className="kk-btn-primary px-6 py-2 text-[#E8E5DF] font-ui font-bold text-xs tracking-[0.18em] uppercase cursor-pointer"
            >
              <span className="relative z-10">Done</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center justify-between px-4 py-2.5 text-xs font-ui font-bold tracking-[0.14em] uppercase border cursor-pointer transition-colors ${
        active
          ? 'bg-[#292932]/85 text-[#E8E5DF] border-[#C6A45B]'
          : 'bg-[#09090D] text-[#E8E5DF]/55 border-[#292932] hover:text-[#E8E5DF]'
      }`}
    >
      <span className="text-left">{label}</span>
      <span className={active ? 'text-[#E4C989] shrink-0' : 'text-[#E8E5DF]/40 shrink-0'}>
        {active ? 'ON' : 'OFF'}
      </span>
    </button>
  );
}

function KeyRow({ k, label }: { k: string; label: string }) {
  return (
    <div className="flex items-center justify-between gap-2 py-1.5 border-b border-[#292932]/80 text-xs">
      <span className="font-mono-num font-bold text-[#C6A45B] whitespace-nowrap">{k}</span>
      <span className="text-[#E8E5DF]/75 text-right">{label}</span>
    </div>
  );
}
