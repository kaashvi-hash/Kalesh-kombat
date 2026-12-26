import { ArrowLeft, ArrowRight, ArrowUp, Shield, Zap, Flame } from 'lucide-react';
import type { InputState } from '../game/engine';

interface MobileControlsProps {
  onInputChange: (patch: Partial<InputState>) => void;
  ultimateReady: boolean;
}

export function MobileControls({ onInputChange, ultimateReady }: MobileControlsProps) {
  const bindHold = (key: keyof InputState) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      onInputChange({ [key]: true });
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      onInputChange({ [key]: false });
    },
    onPointerCancel: () => onInputChange({ [key]: false }),
    onPointerLeave: () => onInputChange({ [key]: false }),
  });

  return (
    <div className="absolute inset-x-0 bottom-0 z-30 flex items-end justify-between p-3 pb-4 pointer-events-none select-none touch-none">
      <div className="grid grid-cols-3 gap-1.5 pointer-events-auto">
        <div />
        <button
          type="button"
          aria-label="Jump"
          {...bindHold('up')}
          className="w-12 h-12 flex items-center justify-center bg-[#09090D]/72 active:bg-[#292932] text-[#E8E5DF] border border-[#C6A45B]/35"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
        <div />
        <button
          type="button"
          aria-label="Move Left"
          {...bindHold('left')}
          className="w-12 h-12 flex items-center justify-center bg-[#09090D]/72 active:bg-[#292932] text-[#E8E5DF] border border-[#C6A45B]/35"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label="Block"
          {...bindHold('down')}
          className="w-12 h-12 flex items-center justify-center bg-[#09090D]/72 active:bg-[#C6A45B]/35 text-[#C6A45B] border border-[#C6A45B]/45"
        >
          <Shield className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label="Move Right"
          {...bindHold('right')}
          className="w-12 h-12 flex items-center justify-center bg-[#09090D]/72 active:bg-[#292932] text-[#E8E5DF] border border-[#C6A45B]/35"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 pointer-events-auto">
        <button
          type="button"
          {...bindHold('special')}
          className="w-14 h-12 flex flex-col items-center justify-center bg-[#C6A45B]/90 active:bg-[#E4C989] text-[#09090D] font-ui font-black text-[11px] border border-[#E4C989]/70"
        >
          <Zap className="w-4 h-4" />
          SP
        </button>
        <button
          type="button"
          {...bindHold('ultimate')}
          className={`w-14 h-12 flex flex-col items-center justify-center font-ui font-black text-[11px] border transition-colors ${
            ultimateReady
              ? 'bg-[#8D101C] text-[#E4C989] border-[#E4C989] animate-ultimate-ready'
              : 'bg-[#14141A]/80 text-[#E8E5DF]/40 border-[#292932]'
          }`}
        >
          <Flame className="w-4 h-4" />
          ULT
        </button>
        <button
          type="button"
          {...bindHold('punch')}
          className="w-14 h-12 flex items-center justify-center bg-[#09090D]/80 active:bg-[#8D101C] text-[#E8E5DF] border border-[#C6A45B]/40 font-ui font-black text-xs tracking-wider"
        >
          PUNCH
        </button>
        <button
          type="button"
          {...bindHold('kick')}
          className="w-14 h-12 flex items-center justify-center bg-[#09090D]/80 active:bg-[#8D101C] text-[#E8E5DF] border border-[#C6A45B]/40 font-ui font-black text-xs tracking-wider"
        >
          KICK
        </button>
      </div>
    </div>
  );
}
