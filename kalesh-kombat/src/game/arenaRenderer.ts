import type { ArenaDef } from '../types/game';

export interface ArenaRenderContext {
  time: number;
  busTilt: number;         // radians, for sudden turn on BUS arena
  lightFlicker: number;    // 0..1 intensity multiplier for BUILDING_INSIDE
  truckRumble: number;     // 0..1 sweep for UNDERPASS
  dustBoost: number;       // 0..1 for OPEN_PLACE
  crowdExcitement: number; // 0..1 cheer intensity across arenas
  showNonniLurker?: boolean;
  showDarindaLurker?: boolean;
  focusX?: number;
}

export function drawArena(
  ctx: CanvasRenderingContext2D,
  arena: ArenaDef,
  width: number,
  height: number,
  env: ArenaRenderContext
): void {
  const groundY = height * arena.groundYRatio;
  ctx.save();

  switch (arena.id) {
    case 'BUILDING_INSIDE':
      drawBuildingInside(ctx, width, height, groundY, env);
      break;
    case 'BUS':
      drawBusArena(ctx, width, height, groundY, env);
      break;
    case 'OPEN_PLACE':
      drawOpenPlace(ctx, width, height, groundY, env);
      break;
    case 'UNDERPASS':
      drawUnderpass(ctx, width, height, groundY, env);
      break;
    case 'COLLEGE_GROUND':
      drawCollegeGround(ctx, width, height, groundY, env);
      break;
    case 'CIVIL_LINES':
      drawCivilLines(ctx, width, height, groundY, env);
      break;
    case 'PRIYAS_HOUSE':
      drawPriyasHouse(ctx, width, height, groundY, env);
      break;
  }

  // Atmospheric horizon haze for figure-ground separation (Mortal Kombat stage depth)
  const haze = ctx.createLinearGradient(0, groundY - 140, 0, groundY + 18);
  haze.addColorStop(0, 'rgba(9, 9, 13, 0)');
  haze.addColorStop(
    0.65,
    arena.id === 'OPEN_PLACE'
      ? 'rgba(245, 158, 11, 0.14)'
      : arena.id === 'COLLEGE_GROUND'
      ? 'rgba(147, 197, 253, 0.1)'
      : arena.id === 'PRIYAS_HOUSE'
      ? 'rgba(244, 114, 182, 0.1)'
      : arena.id === 'CIVIL_LINES'
      ? 'rgba(228, 201, 137, 0.12)'
      : 'rgba(9, 9, 13, 0.34)'
  );
  haze.addColorStop(1, 'rgba(9, 9, 13, 0.08)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, groundY - 140, width, 158);

  if (env.showNonniLurker || env.showDarindaLurker) {
    drawCreepySpectators(ctx, width, groundY, env);
  }

  // Subtle ambient ground reflection / contact sheen across stage centerline
  const stageGlow = ctx.createRadialGradient(
    width * 0.5,
    groundY + 16,
    24,
    width * 0.5,
    groundY + 16,
    width * 0.42
  );
  stageGlow.addColorStop(0, `${arena.accentColor}22`);
  stageGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = stageGlow;
  ctx.fillRect(0, groundY - 24, width, height - groundY + 24);

  // Drifting volumetric dust motes caught in stage lighting
  ctx.save();
  for (let i = 0; i < 18; i++) {
    const mx = ((i * 197 + env.time * (14 + (i % 4) * 6)) % (width + 40)) - 20;
    const my = 80 + ((i * 83) % Math.max(120, Math.floor(groundY - 90))) + Math.sin(env.time * 1.1 + i) * 14;
    const r = 1.2 + (i % 3) * 0.9;
    ctx.fillStyle = arena.id === 'UNDERPASS' ? 'rgba(224,242,254,0.22)' : 'rgba(254,243,199,0.24)';
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Gritty angled rain streaks in the Underpass
  if (arena.id === 'UNDERPASS') {
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 42; i++) {
      const rx = ((i * 91 - env.time * 240) % (width + 120) + width + 120) % (width + 120) - 60;
      const ry = ((i * 67 + env.time * 760) % (height + 80)) - 40;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 26);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Deep cinematic edge vignette for MK-style dramatic framing
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.46,
    height * 0.28,
    width * 0.5,
    height * 0.5,
    width * 0.72
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.7, 'rgba(0,0,0,0.22)');
  vig.addColorStop(1, 'rgba(0,0,0,0.68)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

function drawBuildingInside(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  env: ArenaRenderContext
): void {
  const flicker = 0.72 + env.lightFlicker * 0.28;

  // Ceiling
  const ceilGrad = ctx.createLinearGradient(0, 0, 0, h * 0.2);
  ceilGrad.addColorStop(0, '#14151A');
  ceilGrad.addColorStop(1, '#262520');
  ctx.fillStyle = ceilGrad;
  ctx.fillRect(0, 0, w, h * 0.22);

  // Back corridor wall
  const wallGrad = ctx.createLinearGradient(0, h * 0.16, 0, groundY);
  wallGrad.addColorStop(0, '#3C362D');
  wallGrad.addColorStop(0.58, '#4F4639');
  wallGrad.addColorStop(0.59, '#2D3A34'); // classic Indian corridor lower painted dado
  wallGrad.addColorStop(1, '#1E2723');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, h * 0.16, w, groundY - h * 0.16);

  // Dado trim strip
  ctx.fillStyle = '#18181B';
  ctx.fillRect(0, h * 0.525, w, 6);

  // Classroom doors with transoms & signs
  const doorPositions = [95, 410, 740, 1060];
  const doorLabels = ['ROOM 201', 'ROOM 202', 'LAB 03', 'STAFF'];
  doorPositions.forEach((dx, i) => {
    const dw = 112;
    const dh = 235;
    const dy = groundY - dh;

    // Frame shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(dx - 6, dy - 6, dw + 18, dh + 6);

    // Frame
    ctx.fillStyle = '#2A1D15';
    ctx.fillRect(dx - 5, dy - 5, dw + 10, dh + 5);

    // Door wood
    ctx.fillStyle = i === 3 ? '#5A2A27' : '#5E3B26';
    ctx.fillRect(dx, dy + 42, dw, dh - 42);

    // Recessed door panels
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(dx + 14, dy + 58, dw - 28, 72);
    ctx.fillRect(dx + 14, dy + 146, dw - 28, 66);

    // Transom window glass
    ctx.fillStyle = i % 2 === 0 ? `rgba(254, 240, 138, ${0.22 * flicker})` : 'rgba(148, 163, 184, 0.16)';
    ctx.fillRect(dx + 6, dy + 6, dw - 12, 30);
    ctx.strokeStyle = '#2A1D15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(dx + dw / 2, dy + 6);
    ctx.lineTo(dx + dw / 2, dy + 36);
    ctx.stroke();

    // Brass handle
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(dx + dw - 20, dy + 132, 6, 18);

    // Signboard above door
    ctx.fillStyle = '#18181B';
    ctx.fillRect(dx + 12, dy - 28, dw - 24, 18);
    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(doorLabels[i], dx + dw / 2, dy - 15);
  });

  // Notice Board between Room 201 and 202
  ctx.fillStyle = '#3B281B';
  ctx.fillRect(250, groundY - 225, 118, 86);
  ctx.fillStyle = '#1F4D36';
  ctx.fillRect(257, groundY - 218, 104, 72);
  // Pinned notices
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(266, groundY - 208, 28, 34);
  ctx.fillStyle = '#E0F2FE';
  ctx.fillRect(302, groundY - 204, 22, 26);
  ctx.fillStyle = '#FCE7F3';
  ctx.fillRect(328, groundY - 196, 24, 30);
  ctx.fillStyle = '#FCA5A5';
  ctx.fillRect(280, groundY - 170, 38, 18);

  // Staircase on far right background
  ctx.fillStyle = '#22201E';
  ctx.fillRect(920, groundY - 245, 96, 245);
  for (let s = 0; s < 8; s++) {
    ctx.fillStyle = s % 2 === 0 ? '#3E3A36' : '#312E2B';
    ctx.fillRect(926 + s * 4, groundY - 20 - s * 22, 84 - s * 4, 22);
  }
  // Railing
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(926, groundY - 58);
  ctx.lineTo(1008, groundY - 215);
  ctx.stroke();

  // Wooden corridor benches
  const drawBench = (bx: number) => {
    ctx.fillStyle = '#3F2718';
    ctx.fillRect(bx, groundY - 46, 115, 10);
    ctx.fillRect(bx + 10, groundY - 36, 10, 36);
    ctx.fillRect(bx + 95, groundY - 36, 10, 36);
    ctx.fillStyle = '#261810';
    ctx.fillRect(bx + 14, groundY - 22, 88, 6);
  };
  drawBench(252);
  drawBench(575);

  // Hanging tube lights & beams
  const lampXs = [240, 640, 1040];
  lampXs.forEach((lx, i) => {
    const localFlicker = i === 1 ? flicker : 0.92;
    ctx.fillStyle = '#27272A';
    ctx.fillRect(lx - 68, h * 0.12, 136, 8);
    ctx.fillStyle = `rgba(254, 249, 195, ${0.95 * localFlicker})`;
    ctx.fillRect(lx - 62, h * 0.128, 124, 5);

    // Volumetric cone
    const cone = ctx.createLinearGradient(lx, h * 0.13, lx, groundY + 40);
    cone.addColorStop(0, `rgba(253, 224, 71, ${0.2 * localFlicker})`);
    cone.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(lx - 64, h * 0.135);
    ctx.lineTo(lx + 64, h * 0.135);
    ctx.lineTo(lx + 195, groundY + 45);
    ctx.lineTo(lx - 195, groundY + 45);
    ctx.closePath();
    ctx.fill();
  });

  // Spinning ceiling fan in center
  const fanX = w * 0.5;
  const fanY = h * 0.16;
  ctx.fillStyle = '#1F2937';
  ctx.fillRect(fanX - 3, 0, 6, fanY);
  const bladeSpan = Math.cos(env.time * 9) * 85;
  ctx.fillStyle = '#374151';
  ctx.fillRect(fanX - Math.abs(bladeSpan), fanY - 4, Math.abs(bladeSpan) * 2, 7);
  ctx.fillStyle = '#64748B';
  ctx.beginPath();
  ctx.arc(fanX, fanY, 10, 0, Math.PI * 2);
  ctx.fill();

  // Terrazzo tile floor with perspective lines
  const floorGrad = ctx.createLinearGradient(0, groundY, 0, h);
  floorGrad.addColorStop(0, '#4E473D');
  floorGrad.addColorStop(1, '#1E1B18');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, groundY, w, h - groundY);

  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(w, groundY);
  ctx.stroke();

  // Perspective tile lines
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(w / 2 + i * 95, groundY);
    ctx.lineTo(w / 2 + i * 165, h);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, groundY + 48);
  ctx.lineTo(w, groundY + 48);
  ctx.stroke();

  // Floor light sheen
  lampXs.forEach((lx) => {
    const sheen = ctx.createRadialGradient(lx, groundY + 40, 8, lx, groundY + 40, 150);
    sheen.addColorStop(0, `rgba(253, 224, 71, ${0.14 * flicker})`);
    sheen.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(lx - 150, groundY, 300, h - groundY);
  });
}

function drawBusArena(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  env: ArenaRenderContext
): void {
  // Outside city moving backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.6);
  sky.addColorStop(0, '#070B14');
  sky.addColorStop(1, '#18243A');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  // Apply sudden-turn tilt & road vibration
  const bump = Math.sin(env.time * 28) * 1.4;
  ctx.translate(w / 2, h / 2 + bump);
  ctx.rotate(env.busTilt);
  ctx.translate(-w / 2, -h / 2);

  // Moving city silhouette outside windows
  const scroll = (env.time * 420) % 1600;
  for (let pass = -1; pass <= 1; pass++) {
    const base = pass * 1600 - scroll;
    for (let i = 0; i < 12; i++) {
      const bx = base + i * 135;
      const bh = 90 + ((i * 53) % 130);
      ctx.fillStyle = i % 2 === 0 ? '#0F172A' : '#162032';
      ctx.fillRect(bx, h * 0.56 - bh, 118, bh + 120);
      // Warm window dots streaking past
      ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
      for (let wy = 0; wy < 3; wy++) {
        if ((i + wy) % 2 === 0) {
          ctx.fillRect(bx + 18, h * 0.56 - bh + 22 + wy * 26, 16, 8);
          ctx.fillRect(bx + 54, h * 0.56 - bh + 22 + wy * 26, 16, 8);
        }
      }
    }
    // Street lamp streak
    for (let j = 0; j < 4; j++) {
      const sx = base + j * 400 + 200;
      const glow = ctx.createRadialGradient(sx, h * 0.34, 4, sx, h * 0.34, 110);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(sx - 110, h * 0.14, 220, 260);
    }
  }

  // Bus interior ceiling arch
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(-60, -40, w + 120, h * 0.21);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(-60, h * 0.165, w + 120, 14);

  // Overhead LED bus strip
  ctx.fillStyle = 'rgba(224, 242, 254, 0.9)';
  ctx.fillRect(100, h * 0.08, w - 200, 7);
  const stripGlow = ctx.createLinearGradient(0, h * 0.08, 0, h * 0.48);
  stripGlow.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
  stripGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = stripGlow;
  ctx.fillRect(60, h * 0.085, w - 120, h * 0.4);

  // Bus side pillars between windows
  const pillarXs = [-30, 190, 420, 650, 880, 1110, 1300];
  pillarXs.forEach((px) => {
    ctx.fillStyle = '#1E3A5F';
    ctx.fillRect(px, h * 0.17, 34, groundY - h * 0.17);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(px + 12, h * 0.17, 5, h * 0.34);
  });

  // Lower bus wall panel (University Express maroon & gold shuttle)
  ctx.fillStyle = '#4A1221';
  ctx.fillRect(-60, h * 0.52, w + 120, groundY - h * 0.52);
  ctx.fillStyle = '#C6A45B';
  ctx.fillRect(-60, h * 0.515, w + 120, 12);

  // University notice stickers on lower panels
  [260, 720, 1020].forEach((nx, i) => {
    ctx.fillStyle = '#E8E5DF';
    ctx.fillRect(nx, h * 0.555, 62, 42);
    ctx.fillStyle = '#8D101C';
    ctx.fillRect(nx, h * 0.555, 62, 10);
    ctx.fillStyle = '#18181B';
    ctx.font = '700 8px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(i === 0 ? 'CAMPUS PASS' : i === 1 ? 'HOSTEL GATE' : 'EXAM NOTICE', nx + 31, h * 0.555 + 24);
  });

  // University Bus destination board at top-center
  ctx.fillStyle = '#09090D';
  ctx.strokeStyle = '#C6A45B';
  ctx.lineWidth = 2;
  ctx.fillRect(w / 2 - 165, h * 0.025, 330, 38);
  ctx.strokeRect(w / 2 - 165, h * 0.025, 330, 38);
  ctx.fillStyle = '#FACC15';
  ctx.font = '700 19px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('UNIVERSITY BUS · CAMPUS EXPRESS', w / 2, h * 0.025 + 25);

  // Vinyl passenger seats with student backpacks resting on them
  for (let i = 0; i < 6; i++) {
    const sx = 55 + i * 210;
    ctx.fillStyle = '#6E1426';
    ctx.fillRect(sx, groundY - 128, 92, 76);
    ctx.fillStyle = '#8D101C';
    ctx.fillRect(sx + 8, groundY - 120, 76, 60);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(sx - 4, groundY - 56, 100, 18);
    // Occasional student backpack on seat
    if (i === 1 || i === 3 || i === 4) {
      ctx.fillStyle = i === 1 ? '#1E3A5F' : i === 3 ? '#14532D' : '#3F3F46';
      ctx.beginPath();
      ctx.roundRect(sx + 20, groundY - 102, 34, 44, 8);
      ctx.fill();
      ctx.fillStyle = '#C6A45B';
      ctx.fillRect(sx + 26, groundY - 82, 22, 5);
    }
    // Steel seat handle
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx + 4, groundY - 128);
    ctx.lineTo(sx + 4, groundY - 144);
    ctx.lineTo(sx + 88, groundY - 144);
    ctx.lineTo(sx + 88, groundY - 128);
    ctx.stroke();
  }

  // Horizontal steel overhead grab rail + swinging hand straps
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(-40, h * 0.24, w + 80, 7);
  for (let i = 0; i < 8; i++) {
    const rx = 95 + i * 155;
    const swing = Math.sin(env.time * 4.5 + i * 0.7) * 0.14 - env.busTilt * 5.2;
    ctx.save();
    ctx.translate(rx, h * 0.247);
    ctx.rotate(swing);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 44);
    ctx.stroke();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 56, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Vertical floor-to-ceiling grab poles (background depth)
  [300, 640, 980].forEach((px) => {
    ctx.fillStyle = 'rgba(203, 213, 225, 0.52)';
    ctx.fillRect(px - 4, h * 0.17, 8, groundY - h * 0.17);
  });

  // Bus ribbed metal floor
  const floorGrad = ctx.createLinearGradient(0, groundY, 0, h);
  floorGrad.addColorStop(0, '#333B46');
  floorGrad.addColorStop(1, '#14171D');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(-60, groundY, w + 120, h - groundY + 60);

  // Yellow safety aisle stripe
  ctx.fillStyle = 'rgba(234, 179, 8, 0.75)';
  ctx.fillRect(-60, groundY + 12, w + 120, 6);

  ctx.restore();
}

function drawOpenPlace(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  env: ArenaRenderContext
): void {
  // Golden dusk sky
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#1C142B');
  sky.addColorStop(0.45, '#6B2537');
  sky.addColorStop(0.82, '#C2410C');
  sky.addColorStop(1, '#F59E0B');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  // Dramatic low setting sun
  const sunX = w * 0.62;
  const sunY = h * 0.48;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 260);
  sunGlow.addColorStop(0, 'rgba(254, 243, 199, 0.95)');
  sunGlow.addColorStop(0.3, 'rgba(251, 146, 60, 0.5)');
  sunGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 260, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
  ctx.fill();

  // Floating Indian kites in the evening breeze
  const kites = [
    { x: 240, y: 150, c: '#F43F5E', phase: 0 },
    { x: 480, y: 110, c: '#FACC15', phase: 1.7 },
    { x: 960, y: 170, c: '#38BDF8', phase: 3.1 },
  ];
  kites.forEach((k) => {
    const kx = k.x + Math.sin(env.time * 1.4 + k.phase) * 32 + env.dustBoost * 24;
    const ky = k.y + Math.cos(env.time * 1.9 + k.phase) * 14;
    ctx.save();
    ctx.translate(kx, ky);
    ctx.rotate(Math.sin(env.time * 3 + k.phase) * 0.25);
    ctx.fillStyle = k.c;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(13, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-13, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(-6, 36);
    ctx.stroke();
    ctx.restore();
  });

  // Distant apartment skyline + overhead water tank
  ctx.fillStyle = '#2B1D24';
  const buildings = [
    [0, 165, 130], [125, 115, 95], [220, 185, 150], [390, 95, 110],
    [540, 130, 125], [705, 105, 95], [840, 175, 145], [1005, 120, 120], [1135, 155, 155],
  ];
  buildings.forEach(([x, bh, bw], idx) => {
    ctx.fillRect(x, groundY - bh - 45, bw, bh + 45);
    if (idx === 2 || idx === 6) {
      // Water tank silhouette
      ctx.fillRect(x + 36, groundY - bh - 76, 34, 32);
      ctx.fillRect(x + 32, groundY - bh - 80, 42, 6);
    }
    // Faint warm window glow
    ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
    ctx.fillRect(x + 18, groundY - bh - 20, 12, 16);
    ctx.fillRect(x + 48, groundY - bh + 4, 12, 16);
    ctx.fillStyle = '#2B1D24';
  });

  // Neem trees flanking sides
  const drawTree = (tx: number) => {
    ctx.fillStyle = '#1F1619';
    ctx.fillRect(tx - 10, groundY - 170, 20, 170);
    ctx.beginPath();
    ctx.arc(tx, groundY - 185, 58, 0, Math.PI * 2);
    ctx.arc(tx - 38, groundY - 165, 40, 0, Math.PI * 2);
    ctx.arc(tx + 38, groundY - 165, 40, 0, Math.PI * 2);
    ctx.fill();
  };
  drawTree(95);
  drawTree(1180);

  // Cheering spectator silhouettes ringing the open maidan
  const bounceAmp = 4 + env.crowdExcitement * 12;
  for (let i = 0; i < 26; i++) {
    const sx = 30 + i * 49;
    const bob = Math.abs(Math.sin(env.time * (3.2 + env.crowdExcitement * 4) + i * 0.9)) * bounceAmp;
    const sh = 56 + ((i * 19) % 24);
    ctx.fillStyle = '#181114';
    ctx.fillRect(sx - 12, groundY - sh - bob + 18, 24, sh);
    ctx.beginPath();
    ctx.arc(sx, groundY - sh - bob + 10, 10, 0, Math.PI * 2);
    ctx.fill();
    // Raised arms cheering
    if (i % 3 === 0 || env.crowdExcitement > 0.35) {
      ctx.strokeStyle = '#181114';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(sx - 10, groundY - sh - bob + 26);
      ctx.lineTo(sx - 19, groundY - sh - bob + 4);
      ctx.moveTo(sx + 10, groundY - sh - bob + 26);
      ctx.lineTo(sx + 19, groundY - sh - bob + 4);
      ctx.stroke();
    }
    // Occasional glowing phone filming the kalesh!
    if (i % 5 === 2) {
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(sx + 14, groundY - sh - bob - 2, 5, 8);
    }
  }

  // Dusty golden ground
  const floorGrad = ctx.createLinearGradient(0, groundY, 0, h);
  floorGrad.addColorStop(0, '#8A5D3B');
  floorGrad.addColorStop(0.35, '#6B462B');
  floorGrad.addColorStop(1, '#2D1D14');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, groundY, w, h - groundY);

  // Subtle ground haze & dust streak
  if (env.dustBoost > 0.05) {
    ctx.fillStyle = `rgba(251, 191, 36, ${env.dustBoost * 0.14})`;
    ctx.fillRect(0, groundY - 60, w, 120);
  }
}

function drawUnderpass(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  env: ArenaRenderContext
): void {
  // Deep urban night background
  const bg = ctx.createLinearGradient(0, 0, 0, groundY);
  bg.addColorStop(0, '#090C10');
  bg.addColorStop(1, '#1A2029');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, groundY);

  // Sweeping overhead truck headlight beam during rumble
  if (env.truckRumble > 0.02) {
    const beamX = ((env.time * 900) % (w + 600)) - 300;
    const beam = ctx.createRadialGradient(beamX, 110, 10, beamX, 110, 420);
    beam.addColorStop(0, `rgba(254, 249, 195, ${env.truckRumble * 0.4})`);
    beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, w, groundY);
  }

  // Massive concrete flyover deck at top
  ctx.fillStyle = '#20252E';
  ctx.fillRect(0, 0, w, 130);
  ctx.fillStyle = '#14181F';
  ctx.fillRect(0, 112, w, 24);

  // Deck structural ribs
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = '#2B313C';
    ctx.fillRect(i * 138, 12, 26, 104);
  }

  // Distant highway guardrail + passing headlight dots
  ctx.fillStyle = '#2E3440';
  ctx.fillRect(0, groundY - 125, w, 16);
  const carX = (env.time * 310) % (w + 300) - 150;
  ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
  ctx.fillRect(carX, groundY - 148, 34, 8);
  ctx.fillStyle = 'rgba(248, 113, 113, 0.75)';
  ctx.fillRect(w - carX, groundY - 142, 28, 8);

  // Giant concrete pillars
  const pillarXs = [140, 640, 1140];
  pillarXs.forEach((px, idx) => {
    const pGrad = ctx.createLinearGradient(px - 68, 0, px + 68, 0);
    pGrad.addColorStop(0, '#1B1F26');
    pGrad.addColorStop(0.5, '#343B47');
    pGrad.addColorStop(1, '#14181F');
    ctx.fillStyle = pGrad;
    ctx.fillRect(px - 68, 120, 136, groundY - 120);

    // Flared capital top
    ctx.beginPath();
    ctx.moveTo(px - 105, 120);
    ctx.lineTo(px + 105, 120);
    ctx.lineTo(px + 68, 175);
    ctx.lineTo(px - 68, 175);
    ctx.closePath();
    ctx.fill();

    // Painted safety zebra chevron stripe on pillar base
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(px - 68, groundY - 90, 136, 16);
    ctx.fillStyle = '#18181B';
    for (let z = 0; z < 5; z++) {
      ctx.fillRect(px - 60 + z * 28, groundY - 90, 14, 16);
    }

    // Stencil pillar number
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.font = '700 22px "Big Shoulders Display", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`P-0${idx + 6}`, px, groundY - 190);
  });

  // Dramatic sodium-amber hanging lamps
  [390, 890].forEach((lx) => {
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, 120);
    ctx.lineTo(lx, 200);
    ctx.stroke();

    ctx.fillStyle = '#1F2937';
    ctx.beginPath();
    ctx.moveTo(lx - 26, 200);
    ctx.lineTo(lx + 26, 200);
    ctx.lineTo(lx + 10, 185);
    ctx.lineTo(lx - 10, 185);
    ctx.closePath();
    ctx.fill();

    const pool = ctx.createLinearGradient(lx, 200, lx, groundY + 60);
    pool.addColorStop(0, 'rgba(250, 204, 21, 0.34)');
    pool.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.moveTo(lx - 20, 200);
    ctx.lineTo(lx + 20, 200);
    ctx.lineTo(lx + 230, groundY + 60);
    ctx.lineTo(lx - 230, groundY + 60);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(lx, 202, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  // Wet asphalt road floor
  const floorGrad = ctx.createLinearGradient(0, groundY, 0, h);
  floorGrad.addColorStop(0, '#272C35');
  floorGrad.addColorStop(1, '#0E1116');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, groundY, w, h - groundY);

  // Dashed lane line
  ctx.fillStyle = 'rgba(250, 204, 21, 0.52)';
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(40 + i * 150, groundY + 56, 76, 6);
  }

  // Reflective rain puddles under lights
  [390, 890].forEach((lx) => {
    const pud = ctx.createRadialGradient(lx, groundY + 34, 12, lx, groundY + 34, 145);
    pud.addColorStop(0, 'rgba(250, 204, 21, 0.22)');
    pud.addColorStop(0.6, 'rgba(56, 189, 248, 0.08)');
    pud.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pud;
    ctx.beginPath();
    ctx.ellipse(lx, groundY + 34, 145, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawCollegeGround(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  env: ArenaRenderContext
): void {
  // Crisp late-afternoon sky
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#0F2942');
  sky.addColorStop(0.55, '#256085');
  sky.addColorStop(1, '#93C5FD');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  // Soft clouds
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  const drift = (env.time * 14) % (w + 300);
  [[160, 110, 90], [640, 85, 115], [1080, 130, 85]].forEach(([cx, cy, r]) => {
    const x = (cx + drift) % (w + 260) - 130;
    ctx.beginPath();
    ctx.arc(x, cy, r * 0.45, 0, Math.PI * 2);
    ctx.arc(x + r * 0.35, cy - 12, r * 0.36, 0, Math.PI * 2);
    ctx.arc(x - r * 0.35, cy + 4, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  });

  // Grand Indian red-brick college building
  ctx.fillStyle = '#7C2D12';
  ctx.fillRect(140, groundY - 265, 1000, 265);
  // Cream cornice trim
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(130, groundY - 270, 1020, 14);
  ctx.fillRect(136, groundY - 160, 1008, 9);

  // Central clock tower
  ctx.fillStyle = '#9A3412';
  ctx.fillRect(w / 2 - 75, groundY - 375, 150, 120);
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(w / 2 - 84, groundY - 382, 168, 12);
  ctx.beginPath();
  ctx.arc(w / 2, groundY - 325, 28, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFBEB';
  ctx.fill();
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Clock hands
  ctx.beginPath();
  ctx.moveTo(w / 2, groundY - 325);
  ctx.lineTo(w / 2, groundY - 344);
  ctx.moveTo(w / 2, groundY - 325);
  ctx.lineTo(w / 2 + 12, groundY - 318);
  ctx.stroke();

  // Arched classroom windows & corridors
  for (let i = 0; i < 10; i++) {
    const ax = 175 + i * 95;
    ctx.fillStyle = '#291712';
    ctx.beginPath();
    ctx.arc(ax + 24, groundY - 206, 22, Math.PI, 0);
    ctx.lineTo(ax + 46, groundY - 172);
    ctx.lineTo(ax + 2, groundY - 172);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1F1512';
    ctx.fillRect(ax + 4, groundY - 140, 40, 74);
  }

  // Campus Fest Banner overhead
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(85, groundY - 290);
  ctx.lineTo(85, groundY);
  ctx.moveTo(w - 85, groundY - 290);
  ctx.lineTo(w - 85, groundY);
  ctx.stroke();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(85, groundY - 270);
  ctx.quadraticCurveTo(w / 2, groundY - 220, w - 85, groundY - 270);
  ctx.stroke();

  // Cheering students along the green field boundary
  const bounceAmp = 5 + env.crowdExcitement * 11;
  const shirtColors = ['#F59E0B', '#38BDF8', '#E11D48', '#10B981', '#E2E8F0', '#A855F7'];
  for (let i = 0; i < 24; i++) {
    const sx = 100 + i * 47;
    const bob = Math.abs(Math.sin(env.time * (3.8 + env.crowdExcitement * 3.5) + i * 0.8)) * bounceAmp;
    ctx.fillStyle = shirtColors[i % shirtColors.length];
    ctx.fillRect(sx - 10, groundY - 46 - bob, 20, 32);
    ctx.fillStyle = '#C68B63';
    ctx.beginPath();
    ctx.arc(sx, groundY - 56 - bob, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181B';
    ctx.fillRect(sx - 8, groundY - 14 - bob, 6, 14);
    ctx.fillRect(sx + 2, groundY - 14 - bob, 6, 14);
  }

  // Lush striped college turf
  const turf = ctx.createLinearGradient(0, groundY, 0, h);
  turf.addColorStop(0, '#1B7A43');
  turf.addColorStop(1, '#0B3A20');
  ctx.fillStyle = turf;
  ctx.fillRect(0, groundY, w, h - groundY);

  // Diagonal lawn stripes
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 12; i++) {
    ctx.fillRect(i * 120, groundY, 60, h - groundY);
  }

  // White boundary chalk line
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.fillRect(0, groundY + 4, w, 4);

  // Environmental sports props: cricket stumps left & orange cones right
  ctx.fillStyle = '#F5DEB3';
  [54, 65, 76].forEach((sx) => {
    ctx.fillRect(sx, groundY - 44, 5, 48);
  });
  ctx.fillRect(53, groundY - 46, 29, 3);

  [w - 92, w - 58].forEach((cx) => {
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(cx, groundY - 26);
    ctx.lineTo(cx + 12, groundY + 6);
    ctx.lineTo(cx - 12, groundY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.fillRect(cx - 6, groundY - 10, 12, 4);
  });
}

function drawCivilLines(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  env: ArenaRenderContext
): void {
  // Twilight urban sky
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#0D1326');
  sky.addColorStop(0.55, '#251F38');
  sky.addColorStop(1, '#5B3442');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  // Soft distant city skyline silhouettes
  for (let i = 0; i < 14; i++) {
    const bx = i * 98 - 10;
    const bh = 90 + ((i * 47) % 145);
    ctx.fillStyle = i % 2 === 0 ? '#161424' : '#1E1A2E';
    ctx.fillRect(bx, groundY - bh - 40, 88, bh + 40);
    ctx.fillStyle = 'rgba(253, 230, 138, 0.25)';
    for (let wy = 0; wy < 3; wy++) {
      if ((i + wy) % 2 === 0) {
        ctx.fillRect(bx + 18, groundY - bh - 12 + wy * 22, 10, 12);
        ctx.fillRect(bx + 46, groundY - bh - 12 + wy * 22, 10, 12);
      }
    }
  }

  // Lush avenue trees framing the square
  [120, 260, w - 260, w - 120].forEach((tx, idx) => {
    const sway = Math.sin(env.time * 1.6 + idx) * (3 + env.dustBoost * 6);
    ctx.fillStyle = '#2B1F1B';
    ctx.fillRect(tx - 10, groundY - 210, 20, 210);
    ctx.fillStyle = idx % 2 === 0 ? '#173A2C' : '#1F4A36';
    ctx.beginPath();
    ctx.arc(tx + sway, groundY - 220, 72, 0, Math.PI * 2);
    ctx.arc(tx - 38 + sway, groundY - 190, 52, 0, Math.PI * 2);
    ctx.arc(tx + 38 + sway, groundY - 195, 50, 0, Math.PI * 2);
    ctx.fill();
  });

  // Low heritage stone wall across back
  ctx.fillStyle = '#2C272E';
  ctx.fillRect(0, groundY - 62, w, 62);
  ctx.fillStyle = '#C6A45B';
  ctx.fillRect(0, groundY - 64, w, 4);

  // MASSIVE iconic lit "CIVIL LINES" landmark sign center stage
  const signX = w * 0.5;
  const signY = groundY - 275;
  const signW = 540;
  const signH = 128;
  const glowBoost = Math.min(1.4, 0.9 + env.lightFlicker * 0.25);

  // Steel support gantries
  ctx.fillStyle = '#18181F';
  ctx.fillRect(signX - signW * 0.42, signY + signH - 6, 20, groundY - (signY + signH) + 6);
  ctx.fillRect(signX + signW * 0.42 - 20, signY + signH - 6, 20, groundY - (signY + signH) + 6);

  // Sign halo
  const halo = ctx.createRadialGradient(signX, signY + signH / 2, 40, signX, signY + signH / 2, 340);
  halo.addColorStop(0, `rgba(253, 230, 138, ${0.28 * glowBoost})`);
  halo.addColorStop(0.6, `rgba(198, 164, 91, ${0.12 * glowBoost})`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(signX - 360, signY - 120, 720, 380);

  // Board frame
  ctx.fillStyle = '#0D2B22';
  ctx.strokeStyle = '#E4C989';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(signX - signW / 2, signY, signW, signH, 10);
  ctx.fill();
  ctx.stroke();

  // Inner pinstripe border
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(signX - signW / 2 + 12, signY + 12, signW - 24, signH - 24, 6);
  ctx.stroke();

  // Giant unmistakable "CIVIL LINES" illuminated lettering
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(253, 230, 138, 0.85)';
  ctx.shadowBlur = 16 * glowBoost;
  ctx.fillStyle = '#FEF9C3';
  ctx.font = '900 72px "Big Shoulders Display", Impact, sans-serif';
  ctx.fillText('CIVIL LINES', signX, signY + 80);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#E4C989';
  ctx.font = '700 16px "Barlow Condensed", sans-serif';
  ctx.fillText('MAIN SQUARE  ·  HERITAGE AVENUE', signX, signY + 106);
  ctx.restore();

  // Colonial heritage streetlamps
  [210, w - 210].forEach((lx) => {
    ctx.fillStyle = '#18181F';
    ctx.fillRect(lx - 5, groundY - 260, 10, 260);
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(lx, groundY - 264, 14, 0, Math.PI * 2);
    ctx.fill();
    const lg = ctx.createRadialGradient(lx, groundY - 264, 4, lx, groundY - 264, 130);
    lg.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
    lg.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, groundY - 264, 130, 0, Math.PI * 2);
    ctx.fill();
  });

  // Clean wide paved plaza floor
  const floor = ctx.createLinearGradient(0, groundY, 0, h);
  floor.addColorStop(0, '#3C373D');
  floor.addColorStop(1, '#141218');
  ctx.fillStyle = floor;
  ctx.fillRect(0, groundY, w, h - groundY);

  ctx.strokeStyle = 'rgba(228, 201, 137, 0.25)';
  ctx.lineWidth = 2;
  ctx.setLineDash([36, 24]);
  ctx.beginPath();
  ctx.moveTo(0, groundY + 46);
  ctx.lineTo(w, groundY + 46);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawPriyasHouse(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  env: ArenaRenderContext
): void {
  // Warm rose-indigo evening sky
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.45);
  sky.addColorStop(0, '#1D122A');
  sky.addColorStop(1, '#5F2B47');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  // Cozy warm cream-terracotta house facade
  const wallGrad = ctx.createLinearGradient(0, h * 0.14, 0, groundY);
  wallGrad.addColorStop(0, '#5A3742');
  wallGrad.addColorStop(1, '#362128');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(85, h * 0.16, w - 170, groundY - h * 0.16);

  // Decorative wooden eaves & roof trim
  ctx.fillStyle = '#2B1816';
  ctx.fillRect(60, h * 0.14, w - 120, 22);
  ctx.fillStyle = '#C6A45B';
  ctx.fillRect(60, h * 0.168, w - 120, 4);

  // Nameplate "PRIYA'S HOUSE" above the archway
  ctx.fillStyle = '#231317';
  ctx.strokeStyle = '#E4C989';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(w / 2 - 140, h * 0.21, 280, 44, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FEF3C7';
  ctx.font = '800 26px "Big Shoulders Display", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText("PRIYA'S HOUSE", w / 2, h * 0.21 + 31);

  // Central arched doorway / glowing warm interior veranda
  const archX = w * 0.5;
  ctx.fillStyle = '#F59E0B';
  ctx.globalAlpha = 0.24;
  ctx.beginPath();
  ctx.roundRect(archX - 105, groundY - 245, 210, 245, [105, 105, 0, 0]);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#281619';
  ctx.strokeStyle = '#C6A45B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(archX - 96, groundY - 238, 192, 238, [96, 96, 0, 0]);
  ctx.stroke();

  // Left & right warm lit home windows with curtains
  [215, w - 325].forEach((wx) => {
    ctx.fillStyle = '#FDE68A';
    ctx.globalAlpha = 0.35;
    ctx.fillRect(wx, h * 0.34, 110, 128);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#2B1816';
    ctx.lineWidth = 6;
    ctx.strokeRect(wx, h * 0.34, 110, 128);
    ctx.fillStyle = '#9D174D';
    ctx.fillRect(wx + 4, h * 0.34 + 4, 24, 120);
    ctx.fillRect(wx + 82, h * 0.34 + 4, 24, 120);
    // Warm sill glow
    ctx.fillStyle = '#52302B';
    ctx.fillRect(wx - 8, h * 0.34 + 128, 126, 12);
  });

  // Hanging marigold & golden fairy lights garland draped across courtyard
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(85, h * 0.18);
  ctx.quadraticCurveTo(w * 0.3, h * 0.27, w * 0.5, h * 0.18);
  ctx.quadraticCurveTo(w * 0.7, h * 0.27, w - 85, h * 0.18);
  ctx.stroke();
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    const gx = 85 + u * (w - 170);
    const localU = (u * 2) % 1;
    const gy = h * 0.18 + Math.sin(localU * Math.PI) * (h * 0.045);
    const twinkle = 0.65 + Math.sin(env.time * 5 + i * 1.1) * 0.35;
    ctx.fillStyle = i % 2 === 0 ? `rgba(253, 224, 71, ${twinkle})` : `rgba(244, 114, 182, ${twinkle})`;
    ctx.beginPath();
    ctx.arc(gx, gy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Potted courtyard plants on left & right
  [135, 360, w - 360, w - 135].forEach((px, i) => {
    ctx.fillStyle = '#9A3412';
    ctx.beginPath();
    ctx.moveTo(px - 18, groundY - 38);
    ctx.lineTo(px + 18, groundY - 38);
    ctx.lineTo(px + 12, groundY);
    ctx.lineTo(px - 12, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = i % 2 === 0 ? '#15803D' : '#166534';
    ctx.beginPath();
    ctx.arc(px, groundY - 56, 22, 0, Math.PI * 2);
    ctx.arc(px - 16, groundY - 46, 15, 0, Math.PI * 2);
    ctx.arc(px + 16, groundY - 46, 15, 0, Math.PI * 2);
    ctx.fill();
  });

  // Priya's cute non-playable sister cheering warmly inside the glowing archway!
  drawPriyasSister(ctx, archX, groundY, env);

  // Warm terracotta courtyard floor + woven welcome rug center stage
  const floor = ctx.createLinearGradient(0, groundY, 0, h);
  floor.addColorStop(0, '#6B423A');
  floor.addColorStop(1, '#261715');
  ctx.fillStyle = floor;
  ctx.fillRect(0, groundY, w, h - groundY);

  ctx.fillStyle = '#7F1D3A';
  ctx.strokeStyle = '#E4C989';
  ctx.lineWidth = 3;
  ctx.fillRect(w * 0.5 - 240, groundY + 12, 480, 62);
  ctx.strokeRect(w * 0.5 - 240, groundY + 12, 480, 62);
}

function drawPriyasSister(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  env: ArenaRenderContext
): void {
  const t = env.time;
  const cheer = 0.5 + env.crowdExcitement * 0.8;
  const bounce = Math.abs(Math.sin(t * (3.8 + cheer * 2.2))) * (4 + cheer * 5);
  const lookDir = env.focusX !== undefined ? Math.max(-1, Math.min(1, (env.focusX - x) / 360)) : 0;

  ctx.save();
  ctx.translate(x, groundY - 6);

  // Soft warm spotlight around her
  const spot = ctx.createRadialGradient(0, -100, 12, 0, -100, 110);
  spot.addColorStop(0, 'rgba(251, 207, 232, 0.28)');
  spot.addColorStop(1, 'rgba(251, 207, 232, 0)');
  ctx.fillStyle = spot;
  ctx.beginPath();
  ctx.arc(0, -100, 110, 0, Math.PI * 2);
  ctx.fill();

  // Feet / sandals
  ctx.fillStyle = '#500724';
  ctx.fillRect(-13, -12, 10, 12);
  ctx.fillRect(3, -12, 10, 12);

  // Long dark hair behind shoulders
  ctx.fillStyle = '#191318';
  ctx.beginPath();
  ctx.arc(0, -126 - bounce, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-22, -124 - bounce);
  ctx.quadraticCurveTo(-28, -82 - bounce, -16, -64 - bounce);
  ctx.lineTo(16, -64 - bounce);
  ctx.quadraticCurveTo(28, -82 - bounce, 22, -124 - bounce);
  ctx.closePath();
  ctx.fill();

  // Modest cute pastel-pink kurti / sweater dress (completely covered, wholesome)
  const dressGrad = ctx.createLinearGradient(-22, -106 - bounce, 22, -14 - bounce);
  dressGrad.addColorStop(0, '#F472B6');
  dressGrad.addColorStop(1, '#BE185D');
  ctx.fillStyle = dressGrad;
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-17, -104 - bounce);
  ctx.lineTo(17, -104 - bounce);
  ctx.lineTo(26, -24 - bounce);
  ctx.lineTo(-26, -24 - bounce);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Modest gold trim hem & neckline
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -103 - bounce, 8, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(-25, -28 - bounce, 50, 4);

  // Cheering waving arms
  const wave = Math.sin(t * 7.5) * 0.35;
  ctx.save();
  ctx.translate(-18, -98 - bounce);
  ctx.rotate(-2.2 + wave);
  ctx.fillStyle = '#F472B6';
  ctx.fillRect(-5, 0, 10, 28);
  ctx.fillStyle = '#DFAD8A';
  ctx.beginPath();
  ctx.arc(0, 30, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(18, -98 - bounce);
  ctx.rotate(2.2 - wave);
  ctx.fillStyle = '#F472B6';
  ctx.fillRect(-5, 0, 10, 28);
  ctx.fillStyle = '#DFAD8A';
  ctx.beginPath();
  ctx.arc(0, 30, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head
  ctx.fillStyle = '#DFAD8A';
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -124 - bounce, 16, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cute hair fringe & tiny pink flower clip
  ctx.fillStyle = '#191318';
  ctx.beginPath();
  ctx.arc(0, -129 - bounce, 17, Math.PI * 0.96, Math.PI * 2.04);
  ctx.fill();
  ctx.fillStyle = '#FBCFE8';
  ctx.beginPath();
  ctx.arc(11, -135 - bounce, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Bright happy eyes tracking fighters + rosy cheeks + warm smile
  ctx.fillStyle = '#18181B';
  ctx.beginPath();
  ctx.arc(-5 + lookDir * 2.5, -124 - bounce, 2.3, 0, Math.PI * 2);
  ctx.arc(5 + lookDir * 2.5, -124 - bounce, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
  ctx.beginPath();
  ctx.arc(-9, -118 - bounce, 3.5, 0, Math.PI * 2);
  ctx.arc(9, -118 - bounce, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7C2D12';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -118 - bounce, 5.5, 0.15, Math.PI - 0.15);
  ctx.stroke();

  // Floating cheerful hearts & label tag
  for (let i = 0; i < 2; i++) {
    const hy = -156 - bounce - ((t * 28 + i * 26) % 42);
    const hx = i === 0 ? -24 + Math.sin(t * 4) * 5 : 24 - Math.sin(t * 4) * 5;
    ctx.fillStyle = i === 0 ? '#F472B6' : '#FDE68A';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(i === 0 ? '♥' : '✦', hx, hy);
  }

  ctx.fillStyle = 'rgba(9, 9, 13, 0.78)';
  ctx.strokeStyle = '#F472B6';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-52, -178, 104, 18, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FBCFE8';
  ctx.font = '700 10px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText("PRIYA'S SISTER", 0, -165);

  ctx.restore();
}

function drawCreepySpectators(
  ctx: CanvasRenderingContext2D,
  w: number,
  groundY: number,
  env: ArenaRenderContext
): void {
  const t = env.time;
  const targetX = env.focusX ?? w * 0.5;

  // NONNI lurking greedily on the left background when NOT playing
  if (env.showNonniLurker) {
    const nx = 68;
    const ny = groundY - 94 + Math.sin(t * 2.2) * 3;
    const look = Math.max(-1, Math.min(1, (targetX - nx) / 500));
    ctx.save();
    ctx.translate(nx, ny);
    ctx.globalAlpha = 0.88;

    // Toxic odour wisps
    for (let i = 0; i < 2; i++) {
      const fx = Math.sin(t * 2.3 + i * 2) * 20;
      const fy = -36 - ((t * 20 + i * 18) % 34);
      const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 14);
      fg.addColorStop(0, 'rgba(132, 204, 22, 0.42)');
      fg.addColorStop(1, 'rgba(132, 204, 22, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fx, fy, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layered sweater shoulders
    ctx.fillStyle = '#4B5939';
    ctx.beginPath();
    ctx.roundRect(-28, 12, 56, 48, 12);
    ctx.fill();
    ctx.fillStyle = '#7C3511';
    ctx.fillRect(-24, 10, 48, 12);

    // Wet hanging hair backdrop
    ctx.fillStyle = '#0F1412';
    ctx.beginPath();
    ctx.arc(0, -10, 26, 0, Math.PI * 2);
    ctx.fill();
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(i * 9 - 2, -6, 5, 34);
    }

    // Pale face
    ctx.fillStyle = '#9EB39C';
    ctx.beginPath();
    ctx.ellipse(0, -8, 18, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Giant hungry eyes tracking the fighters!
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-6, -10, 6.2, 0, Math.PI * 2);
    ctx.arc(7, -10, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#84CC16';
    ctx.beginPath();
    ctx.arc(-5 + look * 3.2, -10, 2.5, 0, Math.PI * 2);
    ctx.arc(8 + look * 3.2, -10, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Creepy wide hungry grin + dripping drool
    ctx.strokeStyle = '#141418';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(1, -1, 8, 0.1, Math.PI - 0.1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.lineWidth = 2;
    const dLen = 7 + Math.sin(t * 5) * 3;
    ctx.beginPath();
    ctx.moveTo(5, 6);
    ctx.lineTo(5, 6 + dLen);
    ctx.stroke();
    ctx.restore();
  }

  // DARINDA lurking awkwardly on the right background when NOT playing
  if (env.showDarindaLurker) {
    const dx = w - 68;
    const dy = groundY - 96 + Math.sin(t * 1.9 + 1.2) * 3;
    const look = Math.max(-1, Math.min(1, (targetX - dx) / 500));
    ctx.save();
    ctx.translate(dx, dy);
    ctx.globalAlpha = 0.88;

    // Banana-skull shirt shoulders + cheap gold chain
    ctx.fillStyle = '#1D2A44';
    ctx.beginPath();
    ctx.roundRect(-26, 12, 52, 48, 10);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(-14, 30, 4, 0, Math.PI);
    ctx.arc(13, 38, 4, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#C6A45B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 14, 10, 0.15, Math.PI - 0.15);
    ctx.stroke();

    // Head
    ctx.fillStyle = '#DFBCA0';
    ctx.beginPath();
    ctx.ellipse(0, -10, 17, 19, -0.06, 0, Math.PI * 2);
    ctx.fill();

    // Messy uneven dark hair
    ctx.fillStyle = '#141317';
    ctx.beginPath();
    ctx.arc(0, -14, 18.5, Math.PI * 0.86, Math.PI * 2.14);
    ctx.fill();

    // Squinting eyes tracking the fighters inside crooked glasses
    ctx.fillStyle = '#E8E5DF';
    ctx.fillRect(-11, -13, 8, 3.5);
    ctx.fillRect(3, -12.5, 8, 3.5);
    ctx.fillStyle = '#09090D';
    ctx.fillRect(-7 + look * 2.5, -13, 3, 3.2);
    ctx.fillRect(7 + look * 2.5, -12.5, 3, 3.2);
    ctx.save();
    ctx.rotate(-0.07);
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(-12, -15, 10, 7);
    ctx.strokeRect(2, -15, 10, 7);
    ctx.restore();

    // Sly creepy smirk + slipping saliva
    ctx.strokeStyle = '#2B1612';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.quadraticCurveTo(0, 3, 8, -2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.lineWidth = 2;
    const dLen = 8 + Math.sin(t * 4.8 + 1) * 3.5;
    ctx.beginPath();
    ctx.moveTo(-4, 2);
    ctx.lineTo(-4.5, 2 + dLen);
    ctx.stroke();
    ctx.restore();
  }
}
