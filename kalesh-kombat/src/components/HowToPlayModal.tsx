import { useState } from 'react';
import { X } from 'lucide-react';
import { soundEngine } from '../game/audio';

interface HowToPlayModalProps {
  onClose: () => void;
}

export function HowToPlayModal({ onClose }: HowToPlayModalProps) {
  const [tab, setTab] = useState<'CONTROLS' | 'MECHANICS' | 'CHAOS'>('CONTROLS');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090D]/85 p-4 animate-screen-in">
      <div className="kk-corner-frame w-full max-w-2xl bg-[#14141A] border border-[#C6A45B]/35 shadow-[0_24px_80px_rgba(0,0,0,0.95)] overflow-hidden flex flex-col max-h-[86vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#292932] bg-[#09090D]/60">
          <h3 className="font-display text-3xl font-black tracking-[0.08em] uppercase text-[#E8E5DF]">
            HOW TO <span className="text-[#C6A45B]">PLAY</span>
          </h3>
          <button
            type="button"
            aria-label="Close"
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
          {(['CONTROLS', 'MECHANICS', 'CHAOS'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                setTab(t);
              }}
              className={`px-4 py-1.5 text-xs font-ui font-bold tracking-[0.14em] uppercase cursor-pointer transition-colors whitespace-nowrap ${
                tab === t
                  ? 'bg-[#C6A45B] text-[#09090D]'
                  : 'text-[#E8E5DF]/60 hover:text-[#E8E5DF]'
              }`}
            >
              {t === 'CONTROLS' ? 'Controls' : t === 'MECHANICS' ? 'Combat Rules' : 'Rivalries'}
            </button>
          ))}
        </div>

        <div className="p-6 overflow-y-auto kalesh-scroll space-y-5 text-sm text-[#E8E5DF]/80">
          {tab === 'CONTROLS' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <div className="font-ui font-bold text-xs tracking-[0.22em] uppercase text-[#B81A28] mb-3">
                  Player 1
                </div>
                <KeyRow k="A / D" label="Move (Double-tap to Dodge)" />
                <KeyRow k="W" label="Jump" />
                <KeyRow k="S" label="Block" />
                <KeyRow k="Q" label="Quick Back-Dodge" />
                <KeyRow k="F" label="Punch" />
                <KeyRow k="G" label="Kick" />
                <KeyRow k="H" label="Cycle Special Attack" />
                <KeyRow k="SPACE" label="Ultimate Attack (at 100%)" />
              </div>

              <div>
                <div className="font-ui font-bold text-xs tracking-[0.22em] uppercase text-[#C6A45B] mb-3">
                  Player 2 (Local Mode)
                </div>
                <KeyRow k="← / →" label="Move (Double-tap to Dodge)" />
                <KeyRow k="↑" label="Jump" />
                <KeyRow k="↓" label="Block" />
                <KeyRow k="J" label="Punch" />
                <KeyRow k="K" label="Kick" />
                <KeyRow k="L" label="Cycle Special Attack" />
                <KeyRow k="ENTER" label="Ultimate Attack (at 100%)" />
              </div>
            </div>
          )}

          {tab === 'MECHANICS' && (
            <div className="space-y-3 leading-relaxed">
              <p>
                <strong className="text-[#E8E5DF]">Best of Three Rounds:</strong> First fighter to win two rounds claims the match.
              </p>
              <p>
                <strong className="text-[#E8E5DF]">Special Cycling:</strong> Each character has 4–6 signature abilities. Pressing <span className="font-mono-num text-[#C6A45B]">H</span> (P1) or <span className="font-mono-num text-[#C6A45B]">L</span> (P2) fires your next ready special attack automatically and advances the queue.
              </p>
              <p>
                <strong className="text-[#E8E5DF]">Ultimate Finishers:</strong> Landing hits, blocking, and taking damage builds your power meter. At <span className="font-mono-num text-[#C6A45B]">100%</span>, press <span className="font-mono-num text-[#E8E5DF]">Space</span> / <span className="font-mono-num text-[#E8E5DF]">Enter</span> to trigger a slow-motion cinematic finisher.
              </p>
              <p>
                <strong className="text-[#E8E5DF]">Arena Events:</strong> Every arena fires a live hazard mid-fight — sharp bus turns, corridor bell flickers, overhead truck rumbles, dust gusts, and stray college footballs you can kick right back.
              </p>
            </div>
          )}

          {tab === 'CHAOS' && (
            <div className="space-y-3 leading-relaxed">
              <p>
                <strong className="text-[#C6A45B]">Darinda vs Butter Paglu:</strong> Darinda tries flirting, Butter ignores him, teleports behind him and hits with “NOT AGAIN!”
              </p>
              <p>
                <strong className="text-[#B81A28]">Anjo vs Vatsal:</strong> Anjo summons Ramakant and Vatsal summons Sahil for a center-stage mini showdown.
              </p>
              <p>
                <strong className="text-[#E4C989]">Nonni vs Butter Paglu:</strong> Nonni secretly pulls out her camera and Butter fires a boomerang phone right back.
              </p>
              <p>
                <strong className="text-[#E8E5DF]">Kashvi vs Anjo:</strong> Their argument erupts into Double Kalesh, unleashing a shared gold-crimson shockwave.
              </p>
              <p>
                <strong className="text-[#C6A45B]">Vatsal vs Darinda:</strong> Both flirt with the audience; the crowd cheers one and the loser gets bonked.
              </p>
              <p>
                <strong className="text-[#B81A28]">Nonni vs Kashvi:</strong> Nonni unleashes Odour Tsunami and Kashvi retaliates with Waxing Apocalypse.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KeyRow({ k, label }: { k: string; label: string }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-[#292932]/80 text-xs">
      <span className="font-mono-num font-bold text-[#C6A45B]">{k}</span>
      <span className="text-[#E8E5DF]/75 text-right">{label}</span>
    </div>
  );
}
