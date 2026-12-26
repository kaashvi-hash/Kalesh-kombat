import type {
  BikeSequenceState,
  ButterIllusion,
  FighterRuntimeState,
  HazardZone,
  Projectile,
  SummonEntity,
} from '../types/game';

function adjustHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

export function drawFighter(ctx: CanvasRenderingContext2D, f: FighterRuntimeState, groundY: number): void {
  const { def } = f;
  const palette = def.palette;
  const t = f.animTime;
  const isAir = f.y < groundY - 2;
  const progress = f.actionDuration > 0 ? Math.min(1, 1 - f.actionTimer / f.actionDuration) : 0;

  const heightAbove = Math.max(0, groundY - f.y);
  const shadowScale = Math.max(0.28, 1 - heightAbove / 440);
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${0.26 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(f.x - f.facing * 18, groundY + 7, def.width * 0.92 * shadowScale, 15 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const coreShadow = ctx.createRadialGradient(
    f.x,
    groundY + 3,
    4,
    f.x,
    groundY + 3,
    def.width * 0.72 * shadowScale
  );
  coreShadow.addColorStop(0, `rgba(0,0,0,${0.62 * shadowScale})`);
  coreShadow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = coreShadow;
  ctx.beginPath();
  ctx.ellipse(f.x, groundY + 3, def.width * 0.72 * shadowScale, 12 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (f.dodgeFlashTimer > 0 || f.action === 'DODGE') {
    for (let g = 1; g <= 2; g++) {
      ctx.save();
      ctx.globalAlpha = 0.24 / g;
      ctx.translate(f.x - f.facing * 30 * g, f.y);
      ctx.scale(f.facing, 1);
      const trailGrad = ctx.createLinearGradient(0, -def.height, 0, 0);
      trailGrad.addColorStop(0, palette.accent);
      trailGrad.addColorStop(1, 'rgba(9,9,13,0)');
      ctx.fillStyle = trailGrad;
      ctx.beginPath();
      ctx.roundRect(-def.width * 0.34, -def.height * 0.96, def.width * 0.68, def.height * 0.92, 16);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(f.x, f.y);

  const auraActive = f.angerModeTimer > 0 || f.action === 'ULTIMATE' || f.meter >= 100;
  if (auraActive && f.action !== 'KO') {
    const isAnger = f.angerModeTimer > 0;
    const isUlt = f.action === 'ULTIMATE';
    const auraColor = isAnger ? '#EF4444' : isUlt ? def.ultimate.color : palette.primary;
    const auraR = def.height * (isUlt ? 0.76 : 0.64) + Math.sin(t * 16) * 8;
    const aura = ctx.createRadialGradient(0, -def.height * 0.5, 10, 0, -def.height * 0.5, auraR);
    aura.addColorStop(0, isUlt ? `${auraColor}52` : isAnger ? 'rgba(239,68,68,0.34)' : `${auraColor}1e`);
    aura.addColorStop(0.65, isUlt ? `${auraColor}1e` : 'rgba(198,164,91,0.06)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -def.height * 0.5, auraR, 0, Math.PI * 2);
    ctx.fill();
  }

  if (f.poisonTimer > 0) {
    const pg = ctx.createRadialGradient(Math.sin(t * 7) * 5, -def.height * 0.5, 8, 0, -def.height * 0.5, def.width * 0.85);
    pg.addColorStop(0, 'rgba(132, 204, 22, 0.28)');
    pg.addColorStop(1, 'rgba(132, 204, 22, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, -def.height * 0.5, def.width * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  if (f.ignoreModeTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 7]);
    ctx.rotate(t * 1.4);
    ctx.beginPath();
    ctx.arc(0, -def.height * 0.5, def.height * 0.54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if ((f.action === 'PUNCH' || f.action === 'KICK') && progress > 0.14 && progress < 0.82) {
    ctx.save();
    ctx.scale(f.facing, 1);
    const isKick = f.action === 'KICK';
    const cy = -def.height * (isKick ? 0.36 : 0.62);
    const rOuter = isKick ? 84 : 66;
    const alpha = Math.sin(progress * Math.PI) * 0.78;
    const smear = ctx.createRadialGradient(18, cy, rOuter * 0.45, 22, cy, rOuter);
    smear.addColorStop(0, 'rgba(255,255,255,0)');
    smear.addColorStop(0.6, `${palette.accent}${Math.round(alpha * 145).toString(16).padStart(2, '0')}`);
    smear.addColorStop(0.9, `rgba(255,248,220,${alpha * 0.85})`);
    smear.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = smear;
    ctx.beginPath();
    ctx.arc(20, cy, rOuter, isKick ? -1.05 : -0.95, isKick ? 0.55 : 0.65);
    ctx.arc(20, cy, rOuter * 0.58, isKick ? 0.55 : 0.65, isKick ? -1.05 : -0.95, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.scale(f.facing, 1);

  let bodyTilt = 0;
  let bobY = Math.sin(t * 4.8) * 2.5;
  let leftUpperArm = 0.22;
  let leftForeArm = -0.78;
  let rightUpperArm = -0.35;
  let rightForeArm = -0.95;
  let leftThigh = -0.18;
  let leftShin = 0.22;
  let rightThigh = 0.16;
  let rightShin = 0.14;
  let headOffsetY = 0;

  if (f.action === 'IDLE') {
    const breath = Math.sin(t * 4.2);
    bobY = breath * 2.8;
    if (def.visualArchetype === 'anjo') {
      // Subtle playful height-comparison hand gesture held flat near head level
      leftUpperArm = -2.25 + breath * 0.04;
      leftForeArm = -1.18;
      rightUpperArm = -0.35 - breath * 0.04;
      rightForeArm = -1.05;
    } else if (def.visualArchetype === 'darinda') {
      bodyTilt = 0.08;
      leftUpperArm = 0.28 + breath * 0.03;
      leftForeArm = -0.82;
      rightUpperArm = -0.22 - breath * 0.03;
      rightForeArm = -0.95;
    } else {
      leftUpperArm = 0.18 + breath * 0.04;
      leftForeArm = -1.25;
      rightUpperArm = -0.45 - breath * 0.04;
      rightForeArm = -1.15;
    }
    leftThigh = -0.22;
    leftShin = 0.24;
    rightThigh = 0.2;
    rightShin = 0.1;
  } else if (f.action === 'WALK') {
    bobY = Math.abs(Math.sin(t * 13)) * -6.5;
    const s = Math.sin(t * 13);
    leftThigh = s * 0.55;
    leftShin = Math.max(0.08, -s * 0.52 + 0.24);
    rightThigh = -s * 0.55;
    rightShin = Math.max(0.08, s * 0.52 + 0.24);
    leftUpperArm = -s * 0.45;
    leftForeArm = -1.05;
    rightUpperArm = s * 0.45 - 0.15;
    rightForeArm = -1.15;
    bodyTilt = 0.11;
  } else if (f.action === 'JUMP' || isAir) {
    bobY = 0;
    leftThigh = -0.58;
    leftShin = 0.92;
    rightThigh = 0.38;
    rightShin = 0.65;
    leftUpperArm = -0.75;
    leftForeArm = -0.6;
    rightUpperArm = -0.35;
    rightForeArm = -0.9;
  } else if (f.action === 'BLOCK') {
    bobY = 7;
    bodyTilt = -0.11;
    leftUpperArm = -1.28;
    leftForeArm = -0.75;
    rightUpperArm = -1.38;
    rightForeArm = -0.82;
    leftThigh = -0.34;
    leftShin = 0.42;
    rightThigh = 0.24;
    rightShin = 0.32;
  } else if (f.action === 'DODGE') {
    bobY = 14;
    bodyTilt = -0.45;
    leftUpperArm = 0.62;
    leftForeArm = -0.25;
    rightUpperArm = -0.95;
    rightForeArm = -0.45;
    leftThigh = -0.4;
    leftShin = 0.5;
    rightThigh = 0.35;
    rightShin = 0.2;
  } else if (f.action === 'CRAWL') {
    bodyTilt = 1.08;
    bobY = 48 + Math.sin(t * 22) * 5;
    leftUpperArm = -1.25 + Math.sin(t * 22) * 0.45;
    leftForeArm = -0.4;
    rightUpperArm = -1.25 - Math.sin(t * 22) * 0.45;
    rightForeArm = -0.4;
    leftThigh = Math.sin(t * 22) * 0.55;
    leftShin = 0.55;
    rightThigh = -Math.sin(t * 22) * 0.55;
    rightShin = 0.55;
  } else if (f.action === 'FLIRT_POSE') {
    bodyTilt = -0.14;
    bobY = Math.sin(t * 7) * -2.5;
    leftUpperArm = -2.1;
    leftForeArm = -0.5;
    rightUpperArm = -0.85;
    rightForeArm = -1.35;
  } else if (f.action === 'PINNED_BIKE') {
    bodyTilt = -1.52;
    bobY = -8;
    leftForeArm = -0.1;
    rightForeArm = -0.1;
  } else if (f.action === 'PUNCH') {
    const ext = Math.sin(progress * Math.PI);
    bodyTilt = ext * 0.28;
    rightUpperArm = -1.56 * ext + -0.3 * (1 - ext);
    rightForeArm = -0.08 * ext - 1.1 * (1 - ext);
    leftUpperArm = 0.55 * ext;
    leftForeArm = -1.3;
    leftThigh = -0.3 * ext;
    rightThigh = 0.35 * ext;
    bobY = -2;
  } else if (f.action === 'KICK') {
    const ext = Math.sin(progress * Math.PI);
    bodyTilt = -0.34 * ext;
    rightThigh = -1.68 * ext;
    rightShin = 0.08;
    leftThigh = 0.18;
    leftShin = 0.16;
    leftUpperArm = -0.55;
    leftForeArm = -0.9;
    rightUpperArm = 0.85;
    rightForeArm = -0.4;
    bobY = -9 * ext;
  } else if (f.action === 'SPECIAL' || f.action === 'ULTIMATE') {
    const ext = Math.sin(progress * Math.PI);
    bodyTilt = 0.18 * ext;
    leftUpperArm = -1.3 - ext * 0.35;
    leftForeArm = -0.3;
    rightUpperArm = -1.2 - ext * 0.55;
    rightForeArm = -0.25;
    bobY = -10 * ext;
  } else if (f.action === 'HITSTUN') {
    bodyTilt = -0.32;
    leftUpperArm = 0.85;
    leftForeArm = -0.3;
    rightUpperArm = 0.92;
    rightForeArm = -0.25;
    leftThigh = -0.24;
    rightThigh = 0.22;
    headOffsetY = 4;
  } else if (f.action === 'STUNNED') {
    bodyTilt = Math.sin(t * 9.5) * 0.15;
    leftUpperArm = 0.35;
    leftForeArm = -0.6;
    rightUpperArm = 0.42;
    rightForeArm = -0.55;
  } else if (f.action === 'DANCING') {
    bobY = Math.abs(Math.sin(t * 17)) * -18;
    bodyTilt = Math.sin(t * 8.5) * 0.18;
    leftUpperArm = -2.1 + Math.sin(t * 17) * 0.4;
    leftForeArm = -0.7;
    rightUpperArm = -2.1 - Math.sin(t * 17) * 0.4;
    rightForeArm = -0.7;
    leftThigh = Math.sin(t * 17) * 0.48;
    rightThigh = -Math.sin(t * 17) * 0.48;
  } else if (f.action === 'SURRENDER') {
    bodyTilt = 0.05;
    bobY = 8;
    leftUpperArm = -2.4;
    leftForeArm = -0.25;
    rightUpperArm = -2.3;
    rightForeArm = -0.25;
  } else if (f.action === 'SLEEP_TRAP') {
    bodyTilt = -0.95;
    bobY = 48;
  } else if (f.action === 'FEARED') {
    ctx.translate(Math.sin(t * 60) * 4, 0);
    bodyTilt = -0.24;
    leftUpperArm = -1.55;
    leftForeArm = -0.95;
    rightUpperArm = -1.65;
    rightForeArm = -0.85;
  } else if (f.action === 'DISTRACTED') {
    bodyTilt = Math.sin(t * 6) * 0.08;
    rightUpperArm = -1.25;
    rightForeArm = -1.1;
  } else if (f.action === 'KO') {
    bodyTilt = -1.48;
    bobY = -12;
    leftForeArm = -0.1;
    rightForeArm = -0.2;
  } else if (f.action === 'VICTORY') {
    bobY = Math.abs(Math.sin(t * 6.5)) * -7;
    leftUpperArm = -2.25;
    leftForeArm = -0.35;
    rightUpperArm = -2.5;
    rightForeArm = -0.25;
  }

  if (f.flashTimer > 0) {
    ctx.filter = 'brightness(2.15) contrast(1.15)';
  }

  const isDarinda = def.visualArchetype === 'darinda';
  const isKashvi = def.visualArchetype === 'kashvi';
  const isAnjo = def.visualArchetype === 'anjo';
  const torsoW = isDarinda ? 42 : isKashvi ? 40 : def.visualArchetype === 'nonni' ? 46 : def.visualArchetype === 'vatsal' ? 44 : 34;
  const waistW = isDarinda ? 34 : isKashvi ? 36 : def.visualArchetype === 'nonni' ? 48 : def.visualArchetype === 'vatsal' ? 32 : 28;
  const torsoH = isDarinda ? 60 : isAnjo ? 53 : 56;
  const thighLen = isDarinda ? 33 : isAnjo ? 32 : 34;
  const shinLen = isDarinda ? 31 : isAnjo ? 30 : 32;
  const upperArmLen = isDarinda ? 28 : isAnjo ? 25 : 27;
  const foreArmLen = isDarinda ? 26 : isAnjo ? 24 : 25;
  const headR = isDarinda ? 19.5 : 18.5;
  const hipY = -(thighLen + shinLen - 4) + bobY;
  const shoulderY = hipY - torsoH;

  if (f.action === 'KO') {
    ctx.translate(-14, -26);
  }
  ctx.rotate(bodyTilt);

  drawArticulatedLimb(
    ctx,
    -torsoW * 0.34,
    shoulderY + 9,
    upperArmLen,
    foreArmLen,
    isDarinda ? 14 : isKashvi ? 14.5 : 12.5,
    leftUpperArm,
    leftForeArm,
    adjustHex(palette.outfitTop, 0.72),
    adjustHex(palette.skin, 0.78),
    'hand',
    palette.accent,
    false
  );

  drawArticulatedLimb(
    ctx,
    -waistW * 0.28,
    hipY + 2,
    thighLen,
    shinLen,
    isDarinda ? 15 : 14.5,
    leftThigh,
    leftShin,
    adjustHex(palette.outfitBottom, 0.72),
    adjustHex(palette.shoes, 0.78),
    'boot',
    palette.accent,
    false
  );

  drawBackHair(ctx, def.visualArchetype, 0, shoulderY - headR + headOffsetY, headR, palette.hair, t);

  const torsoGrad = ctx.createLinearGradient(-torsoW / 2, shoulderY, torsoW / 2, hipY);
  torsoGrad.addColorStop(0, adjustHex(palette.outfitTop, 0.62));
  torsoGrad.addColorStop(0.55, palette.outfitTop);
  torsoGrad.addColorStop(1, adjustHex(palette.outfitTop, 1.28));

  ctx.fillStyle = torsoGrad;
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-torsoW * 0.5, shoulderY + 4);
  ctx.quadraticCurveTo(0, shoulderY - 6, torsoW * 0.5, shoulderY + 4);
  ctx.lineTo(waistW * 0.52, hipY + 4);
  ctx.lineTo(-waistW * 0.52, hipY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(228, 201, 137, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(torsoW * 0.46, shoulderY + 5);
  ctx.lineTo(waistW * 0.48, hipY + 1);
  ctx.stroke();

  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.moveTo(-torsoW * 0.3, shoulderY + 26);
  ctx.lineTo(torsoW * 0.1, shoulderY + 34);
  ctx.lineTo(-torsoW * 0.12, shoulderY + 38);
  ctx.closePath();
  ctx.fill();

  drawOutfitDetails(ctx, def.visualArchetype, torsoW, waistW, torsoH, shoulderY, hipY, t);

  drawArticulatedLimb(
    ctx,
    waistW * 0.28,
    hipY + 2,
    thighLen,
    shinLen,
    isDarinda ? 15.5 : 15,
    rightThigh,
    rightShin,
    palette.outfitBottom,
    palette.shoes,
    'boot',
    palette.accent,
    true
  );

  ctx.fillStyle = adjustHex(palette.skin, 0.78);
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 1.8;
  ctx.fillRect(-5, shoulderY - 12, 12, 16);
  ctx.strokeRect(-5, shoulderY - 12, 12, 16);

  const headX = isDarinda ? 5 : 3;
  const headY = shoulderY - headR - 1 + headOffsetY;
  const headGrad = ctx.createRadialGradient(headX + 6, headY - 5, 3, headX, headY, headR * 1.15);
  headGrad.addColorStop(0, adjustHex(palette.skin, 1.24));
  headGrad.addColorStop(0.65, palette.skin);
  headGrad.addColorStop(1, adjustHex(palette.skin, 0.58));
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.ellipse(headX, headY, headR * 0.94, headR * 1.08, isDarinda ? 0.06 : -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawFaceAndFrontHair(ctx, def.visualArchetype, headX, headY, headR, palette, f, t);

  drawArticulatedLimb(
    ctx,
    torsoW * 0.36,
    shoulderY + 10,
    upperArmLen,
    foreArmLen,
    isDarinda ? 14.5 : isKashvi ? 15 : 13,
    rightUpperArm,
    rightForeArm,
    palette.outfitTop,
    palette.skin,
    'hand',
    palette.accent,
    true
  );

  if (def.visualArchetype === 'butter' && f.action !== 'PUNCH' && f.action !== 'KO') {
    ctx.fillStyle = '#09090D';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(headX + 12, headY - 7, 8, 16, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.fillRect(headX + 13.5, headY - 5, 5, 11);
  }

  if (def.visualArchetype === 'nonni' && f.action === 'SPECIAL') {
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(headX + 26, headY + 10, 10, 16);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(headX + 28, headY + 12, 4, 4);
  }

  if (f.action === 'SURRENDER') {
    ctx.strokeStyle = '#E8E5DF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(22, shoulderY + 10);
    ctx.lineTo(38, shoulderY - 56);
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(38, shoulderY - 56, 30, 20);
  }

  if (f.waxStripsCount > 0) {
    const count = Math.min(4, f.waxStripsCount);
    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.translate(-8 + i * 7, shoulderY + 14 + (i % 2) * 18);
      ctx.rotate(-0.4 + i * 0.25);
      ctx.fillStyle = '#F472B6';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-10, -4, 20, 8);
      ctx.strokeRect(-10, -4, 20, 8);
      ctx.restore();
    }
  }

  if (def.visualArchetype === 'nonni' && f.action !== 'KO') {
    for (let i = 0; i < 3; i++) {
      const fx = Math.sin(t * 2.4 + i * 2.1) * 26;
      const fy = shoulderY - 22 - ((t * 24 + i * 22) % 46);
      const sg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 11);
      sg.addColorStop(0, 'rgba(132, 204, 22, 0.5)');
      sg.addColorStop(1, 'rgba(132, 204, 22, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(fx, fy, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    const droolLen = 6 + Math.sin(t * 6) * 2;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(headX + 12, headY + 9);
    ctx.lineTo(headX + 12, headY + 9 + droolLen);
    ctx.stroke();
  }

  if (f.action === 'BLOCK') {
    const shieldGrad = ctx.createLinearGradient(12, -def.height * 0.8, 36, -def.height * 0.2);
    shieldGrad.addColorStop(0, 'rgba(228, 201, 137, 0.2)');
    shieldGrad.addColorStop(0.5, 'rgba(228, 201, 137, 0.78)');
    shieldGrad.addColorStop(1, 'rgba(141, 16, 28, 0.35)');
    ctx.strokeStyle = shieldGrad;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(16, -def.height * 0.52, def.height * 0.36, -Math.PI * 0.38, Math.PI * 0.38);
    ctx.stroke();
  }

  ctx.restore();

  if (f.action === 'STUNNED') {
    for (let i = 0; i < 3; i++) {
      const ang = t * 6 + (i * Math.PI * 2) / 3;
      const sx = f.x + Math.cos(ang) * 28;
      const sy = f.y - def.height - 16 + Math.sin(ang) * 7;
      ctx.fillStyle = '#E4C989';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', sx, sy);
    }
  } else if (f.action === 'DANCING') {
    ctx.fillStyle = '#E4C989';
    ctx.font = '700 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♪', f.x - 24 + Math.sin(t * 8) * 6, f.y - def.height - 18);
    ctx.fillText('♫', f.x + 24 - Math.sin(t * 8) * 6, f.y - def.height - 28);
  } else if (f.action === 'SLEEP_TRAP') {
    ctx.fillStyle = '#93C5FD';
    ctx.font = '700 18px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Zzz...', f.x + 12, f.y - 88 - ((t * 25) % 24));
  }

  if (f.speechBubble && f.speechBubble.timer > 0) {
    const text = f.speechBubble.text;
    ctx.save();
    ctx.font = '700 13px "Barlow Condensed", sans-serif';
    const tw = ctx.measureText(text).width + 22;
    const bx = Math.max(85, Math.min(1195, f.x));
    const by = Math.max(125, f.y - def.height - 42);
    ctx.fillStyle = 'rgba(9, 9, 13, 0.9)';
    ctx.strokeStyle = f.speechBubble.color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(bx - tw / 2, by - 14, tw, 24, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E8E5DF';
    ctx.textAlign = 'center';
    ctx.fillText(text, bx, by + 2.5);
    ctx.restore();
  }
}

function drawArticulatedLimb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len1: number,
  len2: number,
  thickness: number,
  angle1: number,
  angle2: number,
  limbColor: string,
  tipColor: string,
  tipKind: 'hand' | 'boot',
  rimColor: string,
  drawRim: boolean
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle1);

  const g1 = ctx.createLinearGradient(-thickness / 2, 0, thickness / 2, 0);
  g1.addColorStop(0, adjustHex(limbColor, 0.62));
  g1.addColorStop(0.65, limbColor);
  g1.addColorStop(1, adjustHex(limbColor, 1.3));
  ctx.fillStyle = g1;
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-thickness * 0.52, -4, thickness * 1.04, len1 + 5, thickness * 0.48);
  ctx.fill();
  ctx.stroke();

  if (drawRim) {
    ctx.strokeStyle = `${rimColor}66`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(thickness * 0.42, 0);
    ctx.lineTo(thickness * 0.42, len1 - 2);
    ctx.stroke();
  }

  ctx.translate(0, len1);
  ctx.rotate(angle2);

  const t2 = thickness * 0.86;
  const g2 = ctx.createLinearGradient(-t2 / 2, 0, t2 / 2, 0);
  g2.addColorStop(0, adjustHex(limbColor, 0.58));
  g2.addColorStop(0.65, limbColor);
  g2.addColorStop(1, adjustHex(limbColor, 1.25));
  ctx.fillStyle = g2;
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-t2 * 0.5, -3, t2, len2 + 3, t2 * 0.45);
  ctx.fill();
  ctx.stroke();

  if (tipKind === 'hand') {
    ctx.fillStyle = tipColor;
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(1, len2 - 1, t2 * 0.62, t2 * 0.56, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(3, len2 - 3, t2 * 0.25, t2 * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = tipColor;
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-t2 * 0.52, len2 - 6);
    ctx.lineTo(t2 * 0.92, len2 - 1);
    ctx.lineTo(t2 * 0.95, len2 + 7);
    ctx.lineTo(-t2 * 0.56, len2 + 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#09090D';
    ctx.fillRect(-t2 * 0.58, len2 + 4, t2 * 1.54, 3.5);
  }

  ctx.restore();
}

function drawOutfitDetails(
  ctx: CanvasRenderingContext2D,
  archetype: FighterRuntimeState['def']['visualArchetype'],
  torsoW: number,
  waistW: number,
  torsoH: number,
  shoulderY: number,
  hipY: number,
  t: number
): void {
  if (archetype === 'anjo') {
    // Modest crew-neck maroon sweatshirt seam (no low neckline)
    ctx.strokeStyle = '#3B111C';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, shoulderY + 3, 10, 0.12, Math.PI - 0.12);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232, 229, 223, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, shoulderY + 5, 11.5, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.fillStyle = '#3B111C';
    ctx.fillRect(-waistW * 0.5, hipY - 4, waistW, 6);
  } else if (archetype === 'butter') {
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-9, shoulderY + 4);
    ctx.lineTo(8, hipY - 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.moveTo(4, shoulderY + 2);
    ctx.lineTo(15, shoulderY + 6);
    ctx.lineTo(11, shoulderY + 36);
    ctx.lineTo(2, shoulderY + 32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0B0D14';
    ctx.beginPath();
    ctx.moveTo(-15, shoulderY + 2);
    ctx.lineTo(-22, shoulderY - 12);
    ctx.lineTo(-3, shoulderY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.fillRect(-waistW * 0.52, hipY - 5, waistW * 1.04, 5);
  } else if (archetype === 'vatsal') {
    ctx.fillStyle = '#141418';
    ctx.fillRect(-8, shoulderY + 2, 16, torsoH);
    ctx.strokeStyle = '#C6A45B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, shoulderY + 2);
    ctx.lineTo(-8, hipY);
    ctx.moveTo(8, shoulderY + 2);
    ctx.lineTo(8, hipY);
    ctx.stroke();
    ctx.fillStyle = '#C6A45B';
    ctx.fillRect(-waistW * 0.52, hipY - 4, waistW * 1.04, 5);
  } else if (archetype === 'kashvi') {
    // Oversized modest pullover hoodie with bunched collar, drawstrings & front pocket
    ctx.fillStyle = '#6E1430';
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-16, shoulderY - 6, 32, 14, 6);
    ctx.fill();
    ctx.stroke();
    // Drawstrings
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, shoulderY + 7);
    ctx.lineTo(-6, shoulderY + 26);
    ctx.moveTo(5, shoulderY + 7);
    ctx.lineTo(6, shoulderY + 24);
    ctx.stroke();
    // Kangaroo pocket
    ctx.fillStyle = '#6E1430';
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-14, hipY - 22, 28, 15, 3);
    ctx.fill();
    ctx.stroke();
    // Ribbed hem
    ctx.fillStyle = '#530E24';
    ctx.fillRect(-waistW * 0.52, hipY - 5, waistW * 1.04, 7);
  } else if (archetype === 'nonni') {
    ctx.fillStyle = '#4B5939';
    ctx.fillRect(-torsoW * 0.52, shoulderY + 22, torsoW * 1.04, 24);
    ctx.fillStyle = '#6B2814';
    ctx.fillRect(-waistW * 0.54, shoulderY + 42, waistW * 1.08, 18);
    ctx.fillStyle = '#7C3511';
    ctx.fillRect(-torsoW * 0.48, shoulderY - 5, torsoW * 0.96, 15);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-8, shoulderY - 5, 5, 15);
    ctx.fillRect(6, shoulderY - 5, 5, 15);
    ctx.fillStyle = '#7C3511';
    ctx.fillRect(8, shoulderY + 8, 9, 26 + Math.sin(t * 6) * 2.5);
  } else if (archetype === 'darinda') {
    // Plain charcoal undershirt inside open navy banana-skull Hawaiian shirt
    ctx.fillStyle = '#272930';
    ctx.fillRect(-9, shoulderY + 2, 18, torsoH);
    // Shirt lapels / collar
    ctx.fillStyle = '#152036';
    ctx.beginPath();
    ctx.moveTo(-14, shoulderY + 1);
    ctx.lineTo(-9, shoulderY + 14);
    ctx.lineTo(-4, shoulderY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, shoulderY + 1);
    ctx.lineTo(9, shoulderY + 14);
    ctx.lineTo(4, shoulderY + 4);
    ctx.closePath();
    ctx.fill();
    // Tacky yellow banana print
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(-14, shoulderY + 26, 4.5, 0.2, Math.PI - 0.1);
    ctx.arc(14, shoulderY + 38, 4.5, 0.2, Math.PI - 0.1);
    ctx.arc(-12, shoulderY + 46, 3.8, 0.2, Math.PI - 0.1);
    ctx.fill();
    // Cheap chunky gold chain
    ctx.strokeStyle = '#C6A45B';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, shoulderY + 10, 9.5, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.fillStyle = '#E4C989';
    ctx.fillRect(-2.5, shoulderY + 18, 5, 5);
  }
}

function drawBackHair(
  ctx: CanvasRenderingContext2D,
  archetype: FighterRuntimeState['def']['visualArchetype'],
  hx: number,
  hy: number,
  r: number,
  color: string,
  t: number
): void {
  const sway = Math.sin(t * 4.5) * 4.5;
  const hairGrad = ctx.createLinearGradient(hx - r * 1.5, hy, hx + 8, hy + 72);
  hairGrad.addColorStop(0, adjustHex(color, 1.35));
  hairGrad.addColorStop(1, color);
  ctx.fillStyle = hairGrad;

  if (archetype === 'anjo') {
    ctx.beginPath();
    ctx.moveTo(hx - r * 0.9, hy);
    ctx.quadraticCurveTo(hx - r * 1.7 + sway, hy + 46, hx - r * 0.85 + sway * 1.5, hy + 84);
    ctx.lineTo(hx + 7, hy + 72);
    ctx.closePath();
    ctx.fill();
  } else if (archetype === 'butter') {
    ctx.beginPath();
    ctx.moveTo(hx - r * 0.9, hy - 4);
    ctx.quadraticCurveTo(hx - r * 1.48 + sway, hy + 28, hx - r * 0.4, hy + 46);
    ctx.lineTo(hx + 8, hy + 30);
    ctx.closePath();
    ctx.fill();
  } else if (archetype === 'kashvi') {
    ctx.beginPath();
    ctx.moveTo(hx - r * 0.7, hy - r * 0.7);
    ctx.quadraticCurveTo(hx - r * 2.15 + sway, hy - 4, hx - r * 1.3 + sway, hy + 50);
    ctx.quadraticCurveTo(hx - r * 0.4, hy + 24, hx - r * 0.3, hy - 6);
    ctx.closePath();
    ctx.fill();
  } else if (archetype === 'nonni') {
    ctx.beginPath();
    ctx.arc(hx - 2, hy + 4, r + 9, 0, Math.PI * 2);
    ctx.fill();
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(hx - 14 + i * 7, hy + 10, 5, 29 + ((i * 7) % 10));
    }
  }
}

function drawFaceAndFrontHair(
  ctx: CanvasRenderingContext2D,
  archetype: FighterRuntimeState['def']['visualArchetype'],
  hx: number,
  hy: number,
  r: number,
  palette: FighterRuntimeState['def']['palette'],
  f: FighterRuntimeState,
  t: number
): void {
  if (archetype === 'darinda') {
    // Messy uneven bowl-cut / shaggy dark hair
    ctx.fillStyle = palette.hair;
    ctx.beginPath();
    ctx.arc(hx - 1, hy - 3, r + 2.5, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 16, hy - r + 2);
    ctx.lineTo(hx - 8, hy - 8);
    ctx.lineTo(hx - 1, hy - 12);
    ctx.lineTo(hx + 6, hy - 6);
    ctx.lineTo(hx + 14, hy - 11);
    ctx.lineTo(hx + 19, hy - 5);
    ctx.lineTo(hx + 17, hy - r - 2);
    ctx.closePath();
    ctx.fill();
    // Light chin stubble
    ctx.fillStyle = 'rgba(40, 35, 32, 0.35)';
    ctx.beginPath();
    ctx.ellipse(hx + 7, hy + 11, 9, 5, 0, 0, Math.PI);
    ctx.fill();
    // Narrow squinting shady eyes
    ctx.fillStyle = '#E8E5DF';
    ctx.fillRect(hx + 2, hy - 5, 6.5, 2.8);
    ctx.fillRect(hx + 11, hy - 4.5, 6, 2.8);
    ctx.fillStyle = '#09090D';
    ctx.fillRect(hx + 6, hy - 4.8, 2.5, 2.4);
    ctx.fillRect(hx + 14.5, hy - 4.3, 2.4, 2.4);
    // Smug angled eyebrows
    ctx.strokeStyle = palette.hair;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(hx + 1.5, hy - 8.5);
    ctx.lineTo(hx + 8.5, hy - 7);
    ctx.moveTo(hx + 10.5, hy - 9);
    ctx.lineTo(hx + 17.5, hy - 6.8);
    ctx.stroke();
    // Slightly crooked thick dark rectangular glasses
    ctx.save();
    ctx.translate(hx + 9.5, hy - 3.5);
    ctx.rotate(0.08);
    ctx.fillStyle = 'rgba(200, 225, 255, 0.16)';
    ctx.fillRect(-8.5, -3.5, 8, 6.5);
    ctx.fillRect(1, -3.5, 7.5, 6.5);
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 2.3;
    ctx.strokeRect(-8.5, -3.5, 8, 6.5);
    ctx.strokeRect(1, -3.5, 7.5, 6.5);
    ctx.beginPath();
    ctx.moveTo(-0.5, -0.5);
    ctx.lineTo(1, -0.5);
    ctx.stroke();
    ctx.restore();
    // Nose
    ctx.strokeStyle = adjustHex(palette.skin, 0.65);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hx + 11, hy - 1);
    ctx.lineTo(hx + 13.5, hy + 4);
    ctx.lineTo(hx + 10.5, hy + 4.8);
    ctx.stroke();
    // Sly smirk
    ctx.strokeStyle = '#2B1612';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(hx + 6, hy + 9.5);
    ctx.quadraticCurveTo(hx + 11, hy + 11.5, hx + 15.5, hy + 7.5);
    ctx.stroke();
    // Animated thin trail of slipping drool/saliva
    const droolDrop = 7 + Math.sin(t * 5.2) * 3.5;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.92)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx + 8, hy + 9.8);
    ctx.lineTo(hx + 8.5, hy + 9.8 + droolDrop);
    ctx.stroke();
    ctx.fillStyle = 'rgba(240, 249, 255, 0.95)';
    ctx.beginPath();
    ctx.arc(hx + 8.5, hy + 10.5 + droolDrop, 1.8, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  ctx.fillStyle = palette.hair;
  ctx.beginPath();
  ctx.arc(hx, hy - 2, r + 1.5, Math.PI * 0.92, Math.PI * 2.08);
  ctx.fill();
  ctx.strokeStyle = 'rgba(228,201,137,0.3)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(hx, hy - 2, r + 0.5, Math.PI * 1.45, Math.PI * 1.92);
  ctx.stroke();

  if (archetype === 'vatsal') {
    ctx.fillStyle = palette.hair;
    ctx.beginPath();
    ctx.moveTo(hx - 14, hy - r + 4);
    ctx.lineTo(hx + 4, hy - r - 12);
    ctx.lineTo(hx + 16, hy - r - 6);
    ctx.lineTo(hx + 20, hy - r + 6);
    ctx.closePath();
    ctx.fill();
  }

  if (archetype === 'nonni') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(hx + 6, hy - 1, 6, 0, Math.PI * 2);
    ctx.arc(hx + 14.5, hy - 1, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = f.action === 'SPECIAL' ? '#84CC16' : '#09090D';
    ctx.beginPath();
    ctx.arc(hx + 8, hy - 1, 2.4, 0, Math.PI * 2);
    ctx.arc(hx + 15.5, hy - 1, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.hair;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx - 2, hy - r);
    ctx.lineTo(hx - 4, hy + 16);
    ctx.moveTo(hx + 10, hy - r);
    ctx.lineTo(hx + 11, hy + 4);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(hx + 3, hy - 5, 6, 3.5);
    ctx.fillRect(hx + 11.5, hy - 5, 5.5, 3.5);
    ctx.fillStyle = '#18181B';
    ctx.fillRect(hx + 5.5, hy - 4.8, 3, 3.2);
    ctx.fillRect(hx + 13.5, hy - 4.8, 3, 3.2);
    ctx.strokeStyle = palette.hair;
    ctx.lineWidth = archetype === 'kashvi' ? 2.3 : 1.8;
    ctx.beginPath();
    if (archetype === 'kashvi') {
      // Fierce short-tempered brows
      ctx.moveTo(hx + 2, hy - 9);
      ctx.lineTo(hx + 9.5, hy - 6);
      ctx.moveTo(hx + 11, hy - 6);
      ctx.lineTo(hx + 18, hy - 9);
    } else {
      ctx.moveTo(hx + 2.5, hy - 7.5);
      ctx.lineTo(hx + 9.5, hy - 6.8);
      ctx.moveTo(hx + 11, hy - 6.8);
      ctx.lineTo(hx + 17.5, hy - 7.5);
    }
    ctx.stroke();
  }

  // Comedic crimson anger vein mark for short-tempered Kashvi
  if (archetype === 'kashvi' && (f.action === 'IDLE' || f.action === 'SPECIAL' || f.action === 'ULTIMATE' || f.angerModeTimer > 0)) {
    ctx.save();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 2;
    const vx = hx - 5;
    const vy = hy - 12;
    ctx.beginPath();
    ctx.moveTo(vx - 3, vy - 1);
    ctx.lineTo(vx - 1, vy - 1);
    ctx.lineTo(vx - 1, vy - 3);
    ctx.moveTo(vx + 3, vy - 1);
    ctx.lineTo(vx + 1, vy - 1);
    ctx.lineTo(vx + 1, vy - 3);
    ctx.moveTo(vx - 3, vy + 2);
    ctx.lineTo(vx - 1, vy + 2);
    ctx.lineTo(vx - 1, vy + 4);
    ctx.moveTo(vx + 3, vy + 2);
    ctx.lineTo(vx + 1, vy + 2);
    ctx.lineTo(vx + 1, vy + 4);
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = adjustHex(palette.skin, 0.65);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(hx + 11, hy - 2);
  ctx.lineTo(hx + 13.5, hy + 3);
  ctx.lineTo(hx + 11, hy + 4);
  ctx.stroke();

  if (archetype === 'anjo') {
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(hx + 1, hy - 7, 9, 7.5);
    ctx.strokeRect(hx + 11, hy - 7, 8, 7.5);
    ctx.beginPath();
    ctx.moveTo(hx + 10, hy - 3.5);
    ctx.lineTo(hx + 11, hy - 3.5);
    ctx.stroke();
    if (f.action === 'SPECIAL' || f.action === 'ULTIMATE' || Math.sin(t * 2.5) > 0.9) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(hx + 2, hy - 6, 4, 5.5);
    }
  }

  ctx.strokeStyle = '#3B1D14';
  ctx.lineWidth = 1.8;
  if (f.action === 'HITSTUN' || f.action === 'FEARED' || (archetype === 'kashvi' && f.action === 'SPECIAL')) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(hx + 10, hy + 9, 4.8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(hx + 6.5, hy + 9);
    ctx.quadraticCurveTo(hx + 11, hy + (archetype === 'vatsal' ? 12 : 10.5), hx + 15, hy + 8);
    ctx.stroke();
  }
}

export function drawSummon(ctx: CanvasRenderingContext2D, s: SummonEntity, groundY: number): void {
  ctx.save();
  ctx.translate(s.x, groundY);
  const t = s.maxLife - s.life;

  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 4, s.kind === 'FANGIRLS' ? 66 : 36, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (s.kind === 'FANGIRLS') {
    for (let i = -1; i <= 1; i++) {
      const fx = i * 42;
      const bob = Math.abs(Math.sin(t * 14 + i)) * -10;
      ctx.fillStyle = i === 0 ? '#B81A28' : '#E11D48';
      ctx.beginPath();
      ctx.roundRect(fx - 12, -88 + bob, 24, 52, 8);
      ctx.fill();
      ctx.fillStyle = '#D69A72';
      ctx.beginPath();
      ctx.arc(fx, -104 + bob, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FB7185';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('♥', fx, -124 + bob);
    }
    ctx.restore();
    return;
  }

  if (s.kind === 'MOTORCYCLE_CAMEO') {
    drawMotorcycleMesh(ctx, 0, -4, s.facing, t, false);
    ctx.restore();
    return;
  }

  if (s.kind === 'BACKUP_CREW') {
    ctx.scale(s.facing, 1);
    for (let i = 0; i < 3; i++) {
      const bx = -i * 52;
      const bob = Math.abs(Math.sin(t * 22 + i)) * -8;
      const cg = ctx.createLinearGradient(bx - 16, -98, bx + 16, -44);
      cg.addColorStop(0, i % 2 === 0 ? '#5C0B13' : '#92400E');
      cg.addColorStop(1, i % 2 === 0 ? '#B81A28' : '#D97706');
      ctx.fillStyle = cg;
      ctx.strokeStyle = '#09090D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx - 16, -98 + bob, 32, 54, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#C98A63';
      ctx.beginPath();
      ctx.arc(bx, -112 + bob, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  ctx.scale(s.facing, 1);
  const bob = Math.abs(Math.sin(t * 20)) * -9;

  ctx.strokeStyle = s.color;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.moveTo(-26, -70);
  ctx.lineTo(-92, -70);
  ctx.moveTo(-20, -45);
  ctx.lineTo(-74, -45);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#18181F';
  ctx.fillRect(-10, -48 + bob, 12, 48);
  ctx.fillRect(4, -48 - bob * 0.6, 12, 48);

  const bg = ctx.createLinearGradient(-20, -108, 20, -46);
  bg.addColorStop(0, '#09090D');
  bg.addColorStop(0.5, s.kind === 'RAMAKANT' ? '#8D101C' : '#065F46');
  bg.addColorStop(1, s.kind === 'RAMAKANT' ? '#B81A28' : '#10B981');
  ctx.fillStyle = bg;
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-20, -108 + bob, 40, 62, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#C98A63';
  ctx.beginPath();
  ctx.arc(2, -124 + bob, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#09090D';
  ctx.fillRect(0, -130 + bob, 16, 6);

  ctx.fillStyle = '#C98A63';
  ctx.beginPath();
  ctx.roundRect(8, -94 + bob, 36, 13, 6);
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  ctx.save();
  ctx.font = '700 12px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(9,9,13,0.9)';
  ctx.strokeStyle = s.color;
  ctx.lineWidth = 1.5;
  ctx.fillRect(s.x - 42, groundY - 172, 84, 20);
  ctx.strokeRect(s.x - 42, groundY - 172, 84, 20);
  ctx.fillStyle = '#E8E5DF';
  ctx.fillText(s.name, s.x, groundY - 157);
  ctx.restore();
}

export function drawHazardZone(ctx: CanvasRenderingContext2D, z: HazardZone, time: number): void {
  const alpha = Math.min(1, z.life / 0.8);
  ctx.save();
  ctx.translate(z.x, z.y);

  if (z.kind === 'ODOUR_CLOUD') {
    for (let i = 0; i < 7; i++) {
      const ox = Math.cos(time * 2.2 + i * 1.1) * z.radius * 0.48;
      const oy = Math.sin(time * 1.7 + i * 1.6) * 28 - 22;
      const r = z.radius * 0.5 + Math.sin(time * 4 + i) * 10;
      const g = ctx.createRadialGradient(ox, oy, 8, ox, oy, r);
      g.addColorStop(0, `rgba(132, 204, 22, ${0.42 * alpha})`);
      g.addColorStop(1, 'rgba(132, 204, 22, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (z.kind === 'DANCE_FLOOR') {
    const tileColors = ['#C6A45B', '#A855F7', '#10B981', '#8D101C', '#38BDF8'];
    for (let i = -5; i <= 5; i++) {
      const col = tileColors[(Math.abs(i) + Math.floor(time * 7)) % tileColors.length];
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.36 * alpha;
      ctx.fillRect(i * 68 - 32, -8, 64, 20);
    }
    ctx.globalAlpha = 0.14 * alpha;
    const beam = ctx.createLinearGradient(0, -420, 0, 0);
    beam.addColorStop(0, '#E4C989');
    beam.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-40, -420);
    ctx.lineTo(40, -420);
    ctx.lineTo(280, 0);
    ctx.lineTo(-280, 0);
    ctx.closePath();
    ctx.fill();
  } else if (z.kind === 'DOUBLE_KALESH') {
    ctx.strokeStyle = '#C6A45B';
    ctx.lineWidth = 8;
    ctx.globalAlpha = 0.85 * alpha;
    ctx.beginPath();
    ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#8D101C';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, z.radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();
  } else if (z.kind === 'KALESH_STORM' || z.kind === 'VIBE_RING' || z.kind === 'RIZZ_AURA') {
    ctx.strokeStyle = z.color;
    ctx.lineWidth = 7;
    ctx.globalAlpha = 0.76 * alpha;
    ctx.beginPath();
    ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.42 * alpha;
    ctx.beginPath();
    ctx.arc(0, 0, z.radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile): void {
  ctx.save();
  ctx.translate(p.x, p.y);

  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius * 1.9);
  glow.addColorStop(0, `${p.color}55`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius * 1.9, 0, Math.PI * 2);
  ctx.fill();

  if (p.kind === 'SPIT') {
    ctx.fillStyle = '#A3E635';
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 1.4, p.radius * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ECFCCB';
    ctx.beginPath();
    ctx.arc(4, -2, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'CHAPPAL') {
    ctx.rotate(p.life * 22);
    ctx.fillStyle = '#C6A45B';
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#8D101C';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(10, 0);
    ctx.lineTo(-6, 6);
    ctx.stroke();
  } else if (p.kind === 'PHONE_BOOMERANG') {
    ctx.rotate(p.life * 18);
    ctx.fillStyle = '#09090D';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-10, -16, 20, 32, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-7, -11, 14, 18);
  } else if (p.kind === 'GOSSIP_BOMB') {
    ctx.fillStyle = '#5C0B2E';
    ctx.strokeStyle = '#E4C989';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-42, -16, 84, 32, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E8E5DF';
    ctx.font = '700 13px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.text || 'BIG GOSSIP!', 0, 5);
  } else if (p.kind === 'QUESTION_BUBBLE') {
    ctx.fillStyle = '#2E1065';
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-44, -15, 88, 30, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F3E8FF';
    ctx.font = '700 12px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.text || 'WAIT, WHAT IF?', 0, 4);
  } else if (p.kind === 'SONIC_WAVE') {
    ctx.strokeStyle = '#C6A45B';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius + 10, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
  } else if (p.kind === 'WAX_STRIP') {
    ctx.rotate(p.life * 14);
    ctx.fillStyle = '#F472B6';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.fillRect(-16, -7, 32, 14);
    ctx.strokeRect(-16, -7, 32, 14);
  } else if (p.kind === 'JOKE_BOMB') {
    ctx.fillStyle = '#14141A';
    ctx.strokeStyle = '#C6A45B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-42, -16, 84, 32, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E4C989';
    ctx.font = '700 13px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.text || 'BAD JOKE!', 0, 5);
  } else if (p.kind === 'CUSS_WORD') {
    ctx.fillStyle = '#8D101C';
    ctx.strokeStyle = '#E4C989';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-38, -16, 76, 32, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E8E5DF';
    ctx.font = '800 15px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(p.text || '#$@!%', 0, 5);
  } else if (p.kind === 'ROSE') {
    ctx.rotate(p.life * 9);
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(-14, -2, 20, 4);
    ctx.fillStyle = '#B81A28';
    ctx.beginPath();
    ctx.arc(8, 0, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'HEART') {
    ctx.fillStyle = '#FB7185';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♥', 0, 9);
  } else if (p.kind === 'SIDE_EYE') {
    ctx.fillStyle = '#B81A28';
    ctx.strokeStyle = '#E4C989';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#09090D';
    ctx.beginPath();
    ctx.arc(6, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'CAMERA_FLASH') {
    ctx.fillStyle = 'rgba(254, 249, 195, 0.92)';
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#C6A45B';
    ctx.lineWidth = 2;
    ctx.strokeRect(-14, -14, 28, 28);
  } else if (p.kind === 'FOOTBALL') {
    ctx.rotate(p.x * 0.08);
    ctx.fillStyle = '#E8E5DF';
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#14141A';
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawMotorcycle(
  ctx: CanvasRenderingContext2D,
  bike: BikeSequenceState,
  time: number
): void {
  ctx.save();
  drawMotorcycleMesh(ctx, bike.x, bike.y, bike.facing, time, bike.stage === 'ENTER');
  ctx.restore();
}

function drawMotorcycleMesh(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  time: number,
  showRider: boolean
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  ctx.fillStyle = 'rgba(0,0,0,0.58)';
  ctx.beginPath();
  ctx.ellipse(0, 5, 126, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  const beam = ctx.createLinearGradient(88, -68, 340, -35);
  beam.addColorStop(0, 'rgba(254, 249, 195, 0.78)');
  beam.addColorStop(0.5, 'rgba(228, 201, 137, 0.2)');
  beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(88, -76);
  ctx.lineTo(340, -140);
  ctx.lineTo(340, 14);
  ctx.lineTo(88, -56);
  ctx.closePath();
  ctx.fill();

  [-68, 68].forEach((wx) => {
    ctx.save();
    ctx.translate(wx, -34);
    ctx.fillStyle = '#09090D';
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3F3F46';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#C6A45B';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(time * 26);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-19, 0);
    ctx.lineTo(19, 0);
    ctx.moveTo(0, -19);
    ctx.lineTo(0, 19);
    ctx.stroke();
    ctx.restore();
  });

  const exGrad = ctx.createLinearGradient(-114, -44, -46, -32);
  exGrad.addColorStop(0, '#E4C989');
  exGrad.addColorStop(0.5, '#94A3B8');
  exGrad.addColorStop(1, '#334155');
  ctx.fillStyle = exGrad;
  ctx.fillRect(-108, -42, 62, 10);
  ctx.fillStyle = '#C6A45B';
  ctx.fillRect(-114, -44, 10, 14);

  const bodyGrad = ctx.createLinearGradient(-78, -88, 82, -32);
  bodyGrad.addColorStop(0, '#4A0810');
  bodyGrad.addColorStop(0.45, '#8D101C');
  bodyGrad.addColorStop(0.7, '#B81A28');
  bodyGrad.addColorStop(1, '#2B0509');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-78, -52);
  ctx.lineTo(-18, -86);
  ctx.lineTo(52, -88);
  ctx.lineTo(82, -56);
  ctx.lineTo(42, -32);
  ctx.lineTo(-42, -32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#E4C989';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-40, -68);
  ctx.lineTo(48, -72);
  ctx.stroke();

  ctx.fillStyle = '#14141A';
  ctx.beginPath();
  ctx.roundRect(-52, -92, 68, 16, 6);
  ctx.fill();

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(54, -84);
  ctx.lineTo(36, -118);
  ctx.moveTo(54, -84);
  ctx.lineTo(74, -46);
  ctx.stroke();

  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(88, -68, 13, 0, Math.PI * 2);
  ctx.fill();

  if (showRider) {
    // Darinda on motorcycle: banana-skull shirt, East Asian skin, messy hair, crooked glasses
    ctx.fillStyle = '#1D2A44';
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-28, -156, 40, 66, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(-12, -130, 4, 0, Math.PI);
    ctx.arc(0, -116, 4, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#C6A45B';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-4, -148, 8, 0.2, Math.PI - 0.2);
    ctx.stroke();
    // Head
    ctx.fillStyle = '#DFBCA0';
    ctx.beginPath();
    ctx.arc(-4, -176, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Messy dark hair
    ctx.fillStyle = '#141317';
    ctx.beginPath();
    ctx.arc(-6, -180, 20, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
    // Crooked glasses
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(0, -179, 9, 6);
    ctx.strokeRect(9, -178, 8, 6);
    // Tiny drool streak
    ctx.strokeStyle = 'rgba(224,242,254,0.9)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(8, -166);
    ctx.lineTo(7, -158);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawButterIllusion(ctx: CanvasRenderingContext2D, il: ButterIllusion, groundY: number): void {
  ctx.save();
  ctx.translate(il.x, groundY);
  ctx.scale(il.facing, 1);
  ctx.globalAlpha = Math.min(0.65, il.life * 0.6);

  const g = ctx.createLinearGradient(0, -160, 0, 0);
  g.addColorStop(0, '#E4C989');
  g.addColorStop(0.5, '#C6A45B');
  g.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-18, -118, 36, 68, 10);
  ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(0, -138, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(14, -142, 8, 14);
  ctx.restore();
}
