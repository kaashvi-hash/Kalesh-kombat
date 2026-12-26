import { useEffect, useRef } from 'react';
import type { ArenaDef } from '../types/game';
import { drawArena } from '../game/arenaRenderer';

interface ArenaPreviewProps {
  arena: ArenaDef;
  className?: string;
  animate?: boolean;
}

export function ArenaPreview({ arena, className = '', animate = true }: ArenaPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = (now - start) / 1000;
      const w = 1280;
      const h = 720;
      drawArena(ctx, arena, w, h, {
        time: t,
        busTilt: arena.id === 'BUS' ? Math.sin(t * 0.7) * 0.015 : 0,
        lightFlicker: arena.id === 'BUILDING_INSIDE' ? 0.75 + Math.sin(t * 3.1) * 0.25 : 1,
        truckRumble: arena.id === 'UNDERPASS' ? Math.max(0, Math.sin(t * 0.6)) * 0.35 : 0,
        dustBoost: arena.id === 'OPEN_PLACE' ? 0.35 : 0,
        crowdExcitement: 0.22,
      });
      if (animate) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [arena, animate]);

  return (
    <canvas
      ref={canvasRef}
      width={1280}
      height={720}
      className={`block w-full h-full object-cover ${className}`}
    />
  );
}
