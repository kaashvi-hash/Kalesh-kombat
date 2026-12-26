import { useEffect, useRef } from 'react';
import type { ArenaDef, FighterAction, FighterDef, FighterRuntimeState } from '../types/game';
import { drawArena } from '../game/arenaRenderer';
import { drawFighter } from '../game/fighterRenderer';

interface MenuFightShowcaseProps {
  arena: ArenaDef;
  fighterA: FighterDef;
  fighterB: FighterDef;
  reducedMotion?: boolean;
  mouseX: number; // -1..1
  mouseY: number; // -1..1
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface Ring {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface PropShot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  color: string;
  life: number;
  label: string;
}

function makeDemoState(
  def: FighterDef,
  playerIndex: 0 | 1,
  x: number,
  groundY: number,
  facing: 1 | -1
): FighterRuntimeState {
  return {
    playerIndex,
    def,
    x,
    y: groundY,
    vx: 0,
    vy: 0,
    facing,
    health: def.maxHealth,
    displayHealth: def.maxHealth,
    meter: 65,
    action: 'IDLE',
    actionTimer: 0,
    actionDuration: 0,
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
    animTime: playerIndex * 1.4,
    roundsWon: 0,
    totalDamageDealt: 0,
    isAI: true,
    lastTapDir: 0,
    lastTapTime: 0,
  };
}

function setAction(f: FighterRuntimeState, action: FighterAction, duration: number) {
  f.action = action;
  f.actionDuration = duration;
  f.actionTimer = duration;
}

export function MenuFightShowcase({
  arena,
  fighterA,
  fighterB,
  reducedMotion = false,
  mouseX,
  mouseY,
}: MenuFightShowcaseProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: mouseX, y: mouseY });
  mouseRef.current.x = mouseX;
  mouseRef.current.y = mouseY;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1280;
    const H = 720;
    const groundY = H * arena.groundYRatio;
    const centerX = 870; // Positioned dramatically in the right-center viewport open area

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;
    let beat = 0;
    let beatTriggered = -1;
    let hitstop = 0;
    let shake = 0;
    let camZoom = 1.04;
    let targetZoom = 1.04;
    let flashAlpha = 0;
    let flashColor = '#E4C989';

    const p1 = makeDemoState(fighterA, 0, centerX - 150, groundY, 1);
    const p2 = makeDemoState(fighterB, 1, centerX + 150, groundY, -1);

    const sparks: Spark[] = [];
    const rings: Ring[] = [];
    const shots: PropShot[] = [];
    const embers = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 32,
      vy: -24 - Math.random() * 68,
      depth: 0.4 + (i % 4) * 0.35,
      size: 1.4 + (i % 3) * 1.1,
      gold: i % 3 !== 0,
    }));

    const spawnBurst = (x: number, y: number, color: string, count: number, ringRadius = 96) => {
      rings.push({
        x,
        y,
        radius: 14,
        maxRadius: ringRadius,
        life: 0.38,
        maxLife: 0.38,
        color,
      });
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 170 + Math.random() * 440;
        sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 90,
          life: 0.28 + Math.random() * 0.28,
          maxLife: 0.56,
          color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? color : '#E4C989',
          size: 2.2 + Math.random() * 2.6,
        });
      }
    };

    const drawFrame = (dt: number) => {
      if (hitstop > 0) {
        hitstop -= dt;
      } else {
        elapsed += dt;
        const cycleDur = 11.4;
        const tCycle = elapsed % cycleDur;
        const curBeat = Math.floor(tCycle / 0.95);
        if (curBeat !== beat) {
          beat = curBeat;
          beatTriggered = -1;
        }

        // Choreographed multi-phase arcade exchange
        if (beatTriggered !== beat) {
          beatTriggered = beat;
          if (beat === 0) {
            setAction(p1, 'WALK', 0.85);
            setAction(p2, 'WALK', 0.85);
            targetZoom = 1.06;
          } else if (beat === 1) {
            setAction(p1, 'PUNCH', 0.46);
            setAction(p2, 'HITSTUN', 0.42);
            p2.flashTimer = 0.14;
            p2.vx = 180;
            hitstop = 0.055;
            shake = 9;
            targetZoom = 1.13;
            spawnBurst((p1.x + p2.x) * 0.5, groundY - 98, p1.def.palette.accent, 22, 85);
          } else if (beat === 2) {
            setAction(p1, 'KICK', 0.5);
            setAction(p2, 'BLOCK', 0.5);
            shake = 7;
            flashAlpha = 0.16;
            flashColor = '#E4C989';
            spawnBurst((p1.x + p2.x) * 0.5 + 8, groundY - 82, '#E4C989', 18, 72);
          } else if (beat === 3) {
            setAction(p2, 'KICK', 0.52);
            setAction(p1, 'HITSTUN', 0.45);
            p1.flashTimer = 0.14;
            p1.vx = -220;
            hitstop = 0.06;
            shake = 12;
            targetZoom = 1.15;
            spawnBurst((p1.x + p2.x) * 0.5 - 6, groundY - 88, p2.def.palette.primary, 26, 108);
          } else if (beat === 4) {
            setAction(p1, 'IDLE', 0.9);
            setAction(p2, 'SPECIAL', 0.72);
            shots.push({
              x: p2.x - 36,
              y: groundY - 94,
              vx: -540,
              vy: -30,
              rot: 0,
              color: p2.def.palette.accent,
              life: 0.75,
              label: p2.def.id === 'kashvi_idiot' ? '#$@!' : '✦',
            });
            targetZoom = 1.07;
          } else if (beat === 5) {
            setAction(p1, 'DODGE', 0.55);
            p1.dodgeFlashTimer = 0.45;
            p1.vx = 140;
            setAction(p2, 'IDLE', 0.7);
            targetZoom = 1.05;
          } else if (beat === 6) {
            setAction(p1, 'SPECIAL', 0.65);
            setAction(p2, 'IDLE', 0.55);
            p1.meter = 100;
            targetZoom = 1.12;
            spawnBurst(p1.x, groundY - 92, p1.def.palette.primary, 24, 128);
          } else if (beat === 7) {
            // Dramatic clash center stage
            setAction(p1, 'ULTIMATE', 0.85);
            setAction(p2, 'ULTIMATE', 0.85);
            p2.meter = 100;
            hitstop = 0.095;
            shake = 18;
            flashAlpha = 0.36;
            flashColor = '#E4C989';
            targetZoom = 1.2;
            spawnBurst((p1.x + p2.x) * 0.5, groundY - 96, '#B81A28', 42, 165);
            spawnBurst((p1.x + p2.x) * 0.5, groundY - 96, '#E4C989', 24, 120);
          } else if (beat === 8) {
            setAction(p2, 'JUMP', 0.72);
            p2.vy = -520;
            p2.vx = 260;
            setAction(p1, 'PUNCH', 0.48);
            p1.meter = 70;
            p2.meter = 70;
            targetZoom = 1.06;
          } else if (beat === 9) {
            setAction(p1, 'IDLE', 0.9);
            setAction(p2, 'BLOCK', 0.55);
            p1.vx = 0;
            p2.vx = 0;
          } else if (beat === 10) {
            setAction(p1, 'WALK', 0.8);
            setAction(p2, 'WALK', 0.8);
            targetZoom = 1.04;
          } else {
            setAction(p1, 'IDLE', 0.9);
            setAction(p2, 'IDLE', 0.9);
            targetZoom = 1.04;
          }
        }

        // Smooth positions toward classic duel spacing
        const desiredGap = beat === 7 ? 74 : beat >= 1 && beat <= 3 ? 112 : beat === 4 ? 260 : 185;
        const p1TargetX = centerX - desiredGap * 0.5;
        const p2TargetX = centerX + desiredGap * 0.5;

        [p1, p2].forEach((f, idx) => {
          f.animTime += dt;
          if (f.actionTimer > 0) {
            f.actionTimer = Math.max(0, f.actionTimer - dt);
            if (f.actionTimer === 0 && f.action !== 'IDLE') {
              f.action = 'IDLE';
            }
          }
          if (f.flashTimer > 0) f.flashTimer = Math.max(0, f.flashTimer - dt);
          if (f.dodgeFlashTimer > 0) f.dodgeFlashTimer = Math.max(0, f.dodgeFlashTimer - dt);

          const targetX = idx === 0 ? p1TargetX : p2TargetX;
          f.x += f.vx * dt;
          f.vx *= Math.pow(0.08, dt);
          f.x += (targetX - f.x) * Math.min(1, dt * 4.2);

          if (f.y < groundY || f.vy < 0) {
            f.vy += 1450 * dt;
            f.y += f.vy * dt;
            if (f.y >= groundY) {
              f.y = groundY;
              f.vy = 0;
              spawnBurst(f.x, groundY - 4, '#E4C989', 10, 48);
            }
          }
          f.facing = idx === 0 ? 1 : -1;
        });

        // Update particles & projectiles
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.life -= dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.vy += 760 * dt;
          if (s.life <= 0) sparks.splice(i, 1);
        }

        for (let i = rings.length - 1; i >= 0; i--) {
          const r = rings[i];
          r.life -= dt;
          const k = 1 - Math.max(0, r.life / r.maxLife);
          r.radius = 12 + (r.maxRadius - 12) * (1 - Math.pow(1 - k, 3));
          if (r.life <= 0) rings.splice(i, 1);
        }

        for (let i = shots.length - 1; i >= 0; i--) {
          const sh = shots[i];
          sh.life -= dt;
          sh.x += sh.vx * dt;
          sh.y += sh.vy * dt;
          sh.rot += 12 * dt;
          if (Math.abs(sh.x - p1.x) < 42) {
            spawnBurst(sh.x, sh.y, sh.color, 12, 58);
            shots.splice(i, 1);
            continue;
          }
          if (sh.life <= 0) shots.splice(i, 1);
        }

        embers.forEach((em) => {
          em.x += em.vx * dt;
          em.y += em.vy * dt * em.depth;
          if (em.y < -20) {
            em.y = H + 20;
            em.x = Math.random() * W;
          }
          if (em.x < -20) em.x = W + 20;
          if (em.x > W + 20) em.x = -20;
        });
      }

      camZoom += (targetZoom - camZoom) * Math.min(1, dt * 4.5);
      shake = Math.max(0, shake - dt * 36);
      flashAlpha = Math.max(0, flashAlpha - dt * 1.4);

      const mx = reducedMotion ? 0 : mouseRef.current.x;
      const my = reducedMotion ? 0 : mouseRef.current.y;
      const sx = (Math.random() - 0.5) * shake;
      const sy = (Math.random() - 0.5) * shake;

      ctx.save();
      ctx.clearRect(0, 0, W, H);

      // Subtle 3D camera parallax zoom anchored near center of the fight
      const anchorX = centerX;
      const anchorY = groundY - 120;
      ctx.translate(anchorX + sx - mx * 18, anchorY + sy - my * 10);
      ctx.scale(camZoom, camZoom);
      ctx.translate(-anchorX, -anchorY);

      drawArena(ctx, arena, W, H, {
        time: elapsed,
        busTilt: arena.id === 'BUS' ? Math.sin(elapsed * 0.7) * 0.015 : 0,
        lightFlicker: 0.92 + Math.sin(elapsed * 19) * 0.05,
        truckRumble: arena.id === 'UNDERPASS' ? (Math.sin(elapsed * 0.45) * 0.5 + 0.5) * 0.4 : 0,
        dustBoost: 0.35,
        crowdExcitement: 0.85,
        showNonniLurker: fighterA.id !== 'nonni' && fighterB.id !== 'nonni',
        showDarindaLurker: fighterA.id !== 'darinda' && fighterB.id !== 'darinda',
        focusX: (p1.x + p2.x) * 0.5,
      });

      // Dramatic overhead volumetric crimson & gold arena beams
      ctx.save();
      const beam1 = ctx.createLinearGradient(p1.x, 0, p1.x, groundY);
      beam1.addColorStop(0, `${fighterA.palette.primary}38`);
      beam1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = beam1;
      ctx.beginPath();
      ctx.moveTo(p1.x - 45, 0);
      ctx.lineTo(p1.x + 45, 0);
      ctx.lineTo(p1.x + 170, groundY + 24);
      ctx.lineTo(p1.x - 160, groundY + 24);
      ctx.closePath();
      ctx.fill();

      const beam2 = ctx.createLinearGradient(p2.x, 0, p2.x, groundY);
      beam2.addColorStop(0, 'rgba(198, 164, 91, 0.24)');
      beam2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = beam2;
      ctx.beginPath();
      ctx.moveTo(p2.x - 42, 0);
      ctx.lineTo(p2.x + 42, 0);
      ctx.lineTo(p2.x + 165, groundY + 24);
      ctx.lineTo(p2.x - 165, groundY + 24);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 3D perspective arena energy ring on the floor around the duel
      ctx.save();
      ctx.translate(centerX, groundY + 6);
      ctx.scale(1, 0.22);
      ctx.strokeStyle = 'rgba(198, 164, 91, 0.42)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 265, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(184, 26, 40, 0.48)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([28, 18]);
      ctx.rotate(elapsed * 0.45);
      ctx.beginPath();
      ctx.arc(0, 0, 232, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Actual playable fighters clashing live
      drawFighter(ctx, p1, groundY);
      drawFighter(ctx, p2, groundY);

      // Projectile flash props
      for (const sh of shots) {
        ctx.save();
        ctx.translate(sh.x, sh.y);
        ctx.rotate(sh.rot);
        ctx.fillStyle = sh.color;
        ctx.strokeStyle = '#09090D';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 13px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(sh.label, 0, 4);
        ctx.restore();
      }

      // Impact shockwave rings
      for (const r of rings) {
        const a = Math.max(0, r.life / r.maxLife);
        ctx.save();
        ctx.globalAlpha = a * 0.85;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2 + a * 5;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Velocity-stretched glowing sparks
      for (const s of sparks) {
        const a = Math.max(0, s.life / s.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size * a;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.032, s.y - s.vy * 0.032);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();

      // Foreground multi-depth parallax embers
      embers.forEach((em) => {
        ctx.save();
        const px = em.x + mx * 24 * em.depth;
        const py = em.y + my * 14 * em.depth;
        ctx.fillStyle = em.gold ? `rgba(228, 201, 137, ${0.28 + em.depth * 0.25})` : `rgba(184, 26, 40, ${0.3 + em.depth * 0.22})`;
        ctx.beginPath();
        ctx.arc(px, py, em.size * (0.7 + em.depth * 0.35), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Dramatic clash flash overlay
      if (flashAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = flashAlpha;
        ctx.fillStyle = flashColor;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    };

    if (reducedMotion) {
      setAction(p1, 'PUNCH', 0.46);
      p1.actionTimer = 0.23;
      setAction(p2, 'BLOCK', 0.5);
      p2.actionTimer = 0.25;
      spawnBurst(centerX, groundY - 94, '#E4C989', 20, 105);
      drawFrame(0.016);
      return;
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      drawFrame(dt);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [arena, fighterA, fighterB, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      width={1280}
      height={720}
      className="w-full h-full object-cover"
    />
  );
}
