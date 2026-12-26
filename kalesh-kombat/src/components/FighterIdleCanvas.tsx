import { useEffect, useRef } from 'react';
import type { FighterAction, FighterDef, FighterRuntimeState } from '../types/game';
import { drawFighter } from '../game/fighterRenderer';

interface FighterIdleCanvasProps {
  fighter: FighterDef;
  action?: FighterAction;
  facing?: 1 | -1;
  className?: string;
}

export function FighterIdleCanvas({
  fighter,
  action = 'IDLE',
  facing = 1,
  className = '',
}: FighterIdleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const mockState: FighterRuntimeState = {
      playerIndex: 0,
      def: fighter,
      x: 130,
      y: 232,
      vx: 0,
      vy: 0,
      facing,
      health: fighter.maxHealth,
      displayHealth: fighter.maxHealth,
      meter: 50,
      action,
      actionTimer: 0.4,
      actionDuration: 0.6,
      hasHitCurrentAction: false,
      hitstunTimer: 0,
      statusTimer: 0,
      invulnTimer: 0,
      flashTimer: 0,
      comboCount: 0,
      comboTimer: 0,
      maxCombo: 0,
      nextAbilityIndex: 0,
      cooldowns: {},
      angerModeTimer: 0,
      ignoreModeTimer: 0,
      waxStripsCount: 0,
      poisonTimer: 0,
      poisonTickTimer: 0,
      dodgeFlashTimer: 0,
      animTime: 0,
      roundsWon: 0,
      totalDamageDealt: 0,
      isAI: false,
      lastTapDir: 0,
      lastTapTime: 0,
    };

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      mockState.animTime = t;
      mockState.action = action;
      mockState.actionTimer = action === 'IDLE' || action === 'VICTORY' ? 0 : (Math.sin(t * 2.5) * 0.5 + 0.5) * 0.55;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawFighter(ctx, mockState, 232);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [fighter, action, facing]);

  return (
    <canvas
      ref={canvasRef}
      width={260}
      height={260}
      className={`block pointer-events-none ${className}`}
    />
  );
}
