import { Pause, Volume2, VolumeX } from 'lucide-react';
import type { FighterHudState, HudSnapshot } from '../types/game';

interface FightHudProps {
  hud: HudSnapshot;
  isMuted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
}

export function FightHud({ hud, isMuted, onToggleMute, onPause }: FightHudProps) {
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between z-20 p-2.5 md:p-4">
      <div className="w-full max-w-[1400px] mx-auto">
        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2 md:gap-4">
          <FighterBar fighter={hud.p1} align="left" />

          <div className="flex flex-col items-center shrink-0">
            <div className="flex flex-col items-center justify-center min-w-[64px] md:min-w-[82px] px-2.5 py-1 bg-[#09090D]/88 border border-[#C6A45B]/55 shadow-[0_8px_24px_rgba(0,0,0,0.85)]">
              <div className="text-[10px] font-ui font-bold tracking-[0.24em] text-[#C6A45B] uppercase leading-none">
                R{hud.round}
              </div>
              <div className="font-mono-num font-bold text-2xl md:text-4xl leading-none text-[#E8E5DF] mt-0.5">
                {hud.isInfiniteTimer ? '∞' : String(hud.timer).padStart(2, '0')}
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1 mt-1.5">
              <button
                type="button"
                aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                onClick={onToggleMute}
                className="p-1.5 bg-[#09090D]/75 hover:bg-[#292932] text-[#E8E5DF]/80 hover:text-[#E8E5DF] border border-[#292932] cursor-pointer transition-colors"
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                aria-label="Pause game"
                onClick={onPause}
                className="p-1.5 bg-[#09090D]/75 hover:bg-[#292932] text-[#E8E5DF]/80 hover:text-[#E8E5DF] border border-[#292932] cursor-pointer transition-colors"
              >
                <Pause className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <FighterBar fighter={hud.p2} align="right" />
        </div>

        {hud.lastSpecial && hud.phase !== 'ULTIMATE' && (
          <div
            key={hud.lastSpecial.id}
            className={`mt-2 flex ${hud.lastSpecial.playerIndex === 0 ? 'justify-start' : 'justify-end'}`}
          >
            <div
              className="animate-special-flash flex items-center gap-2.5 px-4 py-1.5 bg-[#09090D]/88 border shadow-[0_6px_22px_rgba(0,0,0,0.85)]"
              style={{ borderColor: hud.lastSpecial.color }}
            >
              <span
                className="w-2 h-2 rotate-45 shrink-0"
                style={{ backgroundColor: hud.lastSpecial.color }}
              />
              <span className="font-ui font-bold text-[11px] tracking-[0.18em] uppercase text-[#C6A45B]">
                {hud.lastSpecial.fighterName}
              </span>
              <span className="font-display font-black text-xl tracking-wide uppercase text-[#E8E5DF] leading-none">
                {hud.lastSpecial.moveName}
              </span>
            </div>
          </div>
        )}

        {hud.environmentalEvent && hud.phase === 'FIGHTING' && (
          <div className="mt-1.5 flex justify-center">
            <div className="px-4 py-1 bg-[#09090D]/85 border border-[#C6A45B]/55 font-ui font-bold text-xs tracking-[0.22em] uppercase text-[#E4C989]">
              {hud.environmentalEvent}
            </div>
          </div>
        )}
      </div>

      {hud.bannerText && hud.phase !== 'ULTIMATE' && (
        <div
          key={hud.bannerKey}
          className="fixed inset-0 flex flex-col items-center justify-center pointer-events-none animate-banner-slam"
        >
          <div
            className="font-display font-black text-7xl md:text-9xl tracking-wide uppercase leading-none text-[#E8E5DF]"
            style={{
              textShadow: '0 8px 34px rgba(141, 16, 28, 0.9), 0 2px 6px rgba(0, 0, 0, 0.95)',
            }}
          >
            {hud.bannerText}
          </div>
          {hud.bannerSubtext && (
            <div className="mt-2 font-ui font-bold text-base md:text-2xl tracking-[0.26em] uppercase text-[#E4C989] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
              {hud.bannerSubtext}
            </div>
          )}
        </div>
      )}

      {hud.phase === 'ULTIMATE' && hud.ultimateName && (
        <div className="fixed inset-x-0 top-1/4 flex items-center justify-center pointer-events-none px-4">
          <div
            className="kk-corner-frame flex items-center gap-4 px-6 py-3 bg-[#09090D]/92 border-2 shadow-2xl max-w-2xl w-full"
            style={{
              borderColor: hud.ultimateColor,
              boxShadow: `0 0 46px ${hud.ultimateColor}55`,
            }}
          >
            {hud.ultimateActorPortrait && (
              <img
                src={hud.ultimateActorPortrait}
                alt={hud.ultimateActorName}
                referrerPolicy="no-referrer"
                className="w-16 h-20 object-cover object-top shrink-0 border border-[#C6A45B]/50"
              />
            )}
            <div className="min-w-0">
              <div
                className="font-ui font-bold text-xs tracking-[0.24em] uppercase"
                style={{ color: hud.ultimateColor }}
              >
                {hud.ultimateActorName} · Ultimate Attack
              </div>
              <div className="font-display font-black text-3xl md:text-5xl uppercase text-[#E8E5DF] leading-none tracking-wide truncate mt-0.5">
                {hud.ultimateName}
              </div>
              <div className="font-ui text-sm text-[#E8E5DF]/75 mt-0.5">{hud.ultimateSubtitle}</div>
            </div>
          </div>
        </div>
      )}

      <div className="hidden sm:grid grid-cols-[1fr_auto_1fr] gap-4 w-full max-w-[1400px] mx-auto items-end">
        <MeterStrip fighter={hud.p1} align="left" hotkey="H" ultKey="SPACE" />
        <div className="flex items-center gap-2 px-3 py-1 bg-[#09090D]/70 border border-[#292932] text-[10px] font-ui font-semibold tracking-[0.14em] uppercase text-[#E8E5DF]/55 whitespace-nowrap">
          <span>A/D</span>
          <span className="text-[#C6A45B]/50">·</span>
          <span>W</span>
          <span className="text-[#C6A45B]/50">·</span>
          <span>S</span>
          <span className="text-[#C6A45B]/50">·</span>
          <span>F/G</span>
          <span className="text-[#C6A45B]/50">·</span>
          <span>H</span>
          <span className="text-[#C6A45B]/50">·</span>
          <span>SPACE</span>
        </div>
        <MeterStrip fighter={hud.p2} align="right" hotkey="L" ultKey="ENTER" />
      </div>
    </div>
  );
}

function FighterBar({ fighter, align }: { fighter: FighterHudState; align: 'left' | 'right' }) {
  const isLeft = align === 'left';
  const hpPct = Math.max(0, Math.min(100, (fighter.health / fighter.maxHealth) * 100));
  const trailPct = Math.max(0, Math.min(100, (fighter.displayHealth / fighter.maxHealth) * 100));
  const isLow = hpPct < 26;

  return (
    <div className={`flex items-start gap-2.5 ${isLeft ? '' : 'flex-row-reverse'}`}>
      <div
        className="w-11 h-14 md:w-14 md:h-16 shrink-0 overflow-hidden bg-[#14141A] border-2 shadow-lg"
        style={{
          borderColor: fighter.meter >= 100 ? '#E4C989' : isLeft ? '#8D101C' : '#C6A45B',
          boxShadow: fighter.meter >= 100 ? '0 0 18px rgba(198,164,91,0.55)' : undefined,
        }}
      >
        <img
          src={fighter.portraitUrl}
          alt={fighter.name}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover object-top ${isLeft ? '' : '-scale-x-100'}`}
        />
      </div>

      <div className={`flex-1 min-w-0 flex flex-col ${isLeft ? 'items-start' : 'items-end'}`}>
        <div
          className={`w-full flex items-center justify-between gap-2 mb-1 ${
            isLeft ? '' : 'flex-row-reverse'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display font-black text-lg md:text-2xl uppercase tracking-wide text-[#E8E5DF] leading-none truncate drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              {fighter.name}
            </span>
            {fighter.isAI && (
              <span className="text-[10px] font-ui font-bold tracking-wider uppercase text-[#C6A45B]/80 shrink-0">
                CPU
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {[0, 1].map((pip) => (
              <div
                key={pip}
                className={`w-2.5 h-2.5 rotate-45 border ${
                  fighter.roundsWon > pip
                    ? 'bg-[#C6A45B] border-[#E4C989] shadow-[0_0_8px_rgba(198,164,91,0.65)]'
                    : 'bg-[#09090D]/80 border-[#C6A45B]/45'
                }`}
              />
            ))}
          </div>
        </div>

        <div
          className="relative w-full h-4 md:h-5 bg-[#09090D]/88 border border-[#C6A45B]/45 overflow-hidden"
          style={{
            clipPath: isLeft
              ? 'polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%)'
              : 'polygon(10px 0, 100% 0, 100% 100%, 0 100%)',
          }}
        >
          <div
            className="absolute inset-y-0 bg-[#E8E5DF]/75 transition-all duration-200"
            style={{
              width: `${trailPct}%`,
              left: isLeft ? 0 : 'auto',
              right: isLeft ? 'auto' : 0,
            }}
          />
          <div
            className="absolute inset-y-0 transition-all duration-75"
            style={{
              width: `${hpPct}%`,
              left: isLeft ? 0 : 'auto',
              right: isLeft ? 'auto' : 0,
              background: isLow
                ? 'linear-gradient(90deg, #8D101C, #DC2626)'
                : isLeft
                ? `linear-gradient(90deg, #8D101C 0%, ${fighter.accentColor} 88%)`
                : `linear-gradient(270deg, #8D101C 0%, ${fighter.accentColor} 88%)`,
            }}
          />
          <div
            className={`relative z-10 h-full flex items-center px-2.5 font-mono-num text-[10px] md:text-[11px] font-bold text-[#E8E5DF] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] ${
              isLeft ? 'justify-start' : 'justify-end'
            }`}
          >
            {fighter.health}/{fighter.maxHealth}
          </div>
        </div>

        <div
          className={`mt-1 flex flex-wrap items-center gap-x-2 text-xs font-ui font-bold uppercase ${
            isLeft ? '' : 'justify-end'
          }`}
        >
          {fighter.comboCount >= 2 && (
            <span className="font-mono-num text-[#E4C989] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              {fighter.comboCount} HIT COMBO
            </span>
          )}
          {fighter.statusLabels.map((lbl) => (
            <span
              key={lbl}
              className="text-[11px] text-[#E8E5DF]/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]"
            >
              {lbl}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function MeterStrip({
  fighter,
  align,
  hotkey,
  ultKey,
}: {
  fighter: FighterHudState;
  align: 'left' | 'right';
  hotkey: string;
  ultKey: string;
}) {
  const isLeft = align === 'left';
  const ultReady = fighter.meter >= 100;
  const cdPct = fighter.nextAbilityReady ? 100 : Math.max(12, 100 - fighter.nextAbilityCooldown * 18);

  return (
    <div
      className={`flex flex-col gap-1 max-w-[360px] w-full ${
        isLeft ? 'items-start' : 'items-end ml-auto'
      }`}
    >
      <div
        className={`w-full flex items-center justify-between gap-2 text-[11px] font-ui font-bold uppercase tracking-wider ${
          isLeft ? '' : 'flex-row-reverse'
        }`}
      >
        <span className="text-[#E8E5DF]/85 truncate">
          [{hotkey}] {fighter.nextAbilityName}
          {fighter.nextAbilityCooldown > 0 ? ` (${fighter.nextAbilityCooldown}s)` : ''}
        </span>
        <span
          className={`font-mono-num shrink-0 ${
            ultReady ? 'text-[#E4C989] animate-ultimate-ready' : 'text-[#E8E5DF]/60'
          }`}
        >
          {ultReady ? `[${ultKey}] ULT READY` : `ULT ${fighter.meter}%`}
        </span>
      </div>

      <div className="w-full grid grid-cols-5 gap-1.5 items-center">
        <div
          className={`col-span-2 h-1.5 bg-[#09090D]/80 border border-[#292932] overflow-hidden ${
            isLeft ? 'order-1' : 'order-2'
          }`}
        >
          <div
            className="h-full transition-all duration-100"
            style={{
              width: `${cdPct}%`,
              marginLeft: isLeft ? 0 : 'auto',
              backgroundColor: fighter.nextAbilityReady ? '#E8E5DF' : '#8D101C',
            }}
          />
        </div>

        <div
          className={`col-span-3 h-2 bg-[#09090D]/85 border border-[#C6A45B]/45 overflow-hidden ${
            isLeft ? 'order-2' : 'order-1'
          }`}
        >
          <div
            className="h-full transition-all duration-100"
            style={{
              width: `${fighter.meter}%`,
              marginLeft: isLeft ? 0 : 'auto',
              background: ultReady
                ? 'linear-gradient(90deg, #C6A45B, #E4C989)'
                : `linear-gradient(90deg, #8D101C, ${fighter.accentColor})`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
