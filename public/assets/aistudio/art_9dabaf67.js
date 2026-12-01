/* ============================================================================
   ART.JS - MOTOR PIXEL ART 16-BIT XL (48 OBJETOS, DESTELLOS Y MARCOS 100x100)
   ============================================================================ */

function setPixelMode(c) {
  c.imageSmoothingEnabled = false;
}

function px(c, x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/* ============================================================================
   1. FONDOS INTERIORES 2.5D EN PIXEL ART (10 UBICACIONES)
   ============================================================================ */
function drawPerspectiveShellPx(c, W, H, pal) {
  const bx1 = Math.round(W * 0.16);
  const bx2 = Math.round(W * 0.84);
  const by1 = Math.round(H * 0.16);
  const by2 = Math.round(H * 0.56);

  c.fillStyle = pal.ceil;
  c.beginPath();
  c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(bx2, by1); c.lineTo(bx1, by1);
  c.closePath(); c.fill();

  c.fillStyle = pal.floor;
  c.beginPath();
  c.moveTo(bx1, by2); c.lineTo(bx2, by2); c.lineTo(W, H); c.lineTo(0, H);
  c.closePath(); c.fill();

  c.fillStyle = pal.side;
  c.beginPath();
  c.moveTo(0, 0); c.lineTo(bx1, by1); c.lineTo(bx1, by2); c.lineTo(0, H);
  c.closePath(); c.fill();

  c.beginPath();
  c.moveTo(W, 0); c.lineTo(bx2, by1); c.lineTo(bx2, by2); c.lineTo(W, H);
  c.closePath(); c.fill();

  px(c, bx1, by1, bx2 - bx1, by2 - by1, pal.back);

  c.strokeStyle = pal.edge;
  c.lineWidth = 2;
  c.strokeRect(bx1, by1, bx2 - bx1, by2 - by1);
  [[0, 0, bx1, by1], [W, 0, bx2, by1], [0, H, bx1, by2], [W, H, bx2, by2]].forEach(([x1, y1, x2, y2]) => {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  });

  c.strokeStyle = pal.grid;
  c.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    c.beginPath();
    c.moveTo(bx1 + (bx2 - bx1) * t, by2);
    c.lineTo(W * t, H);
    c.stroke();
  }
  for (let r = 1; r <= 3; r++) {
    const t = r / 4;
    const y = Math.round(by2 + (H - by2) * (t * t));
    const xl = Math.round(bx1 * (1 - (y - by2) / (H - by2)));
    c.beginPath(); c.moveTo(xl, y); c.lineTo(W - xl, y); c.stroke();
  }

  return { bx1, bx2, by1, by2 };
}

function drawPalletPx(c, cx, cy, w, h) {
  px(c, cx - w * 0.5, cy - h * 0.1, w, h * 0.45, 'rgba(0,0,0,0.45)');
  c.fillStyle = '#6b4226';
  c.strokeStyle = '#1e1008';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(cx - w * 0.44, cy - h * 0.35);
  c.lineTo(cx + w * 0.44, cy - h * 0.35);
  c.lineTo(cx + w * 0.5, cy + h * 0.3);
  c.lineTo(cx - w * 0.5, cy + h * 0.3);
  c.closePath();
  c.fill(); c.stroke();
  px(c, cx - w * 0.44, cy - 2, w * 0.88, 3, '#8c5835');
}

function drawLocationBackground(c, W, H, locId, time, eraId = 0) {
  setPixelMode(c);
  c.save();

  const pals = [
    { ceil: '#181a24', floor: '#1b1f2b', side: '#151822', back: '#242938', edge: '#000', grid: 'rgba(255,255,255,0.06)' },
    { ceil: '#201812', floor: '#2a1d14', side: '#1c140e', back: '#36261a', edge: '#000', grid: 'rgba(217,119,6,0.12)' },
    { ceil: '#0e1726', floor: '#111b2c', side: '#0b121e', back: '#16253b', edge: '#000', grid: 'rgba(56,189,248,0.1)' },
    { ceil: '#2e0d19', floor: '#2b101b', side: '#210912', back: '#421426', edge: '#000', grid: 'rgba(250,204,21,0.1)' },
    { ceil: '#0f1722', floor: '#16212e', side: '#0c121a', back: '#1d2b3b', edge: '#000', grid: 'rgba(16,185,129,0.1)' },
    { ceil: '#1a1a26', floor: '#232332', side: '#15151f', back: '#2d2d3f', edge: '#000', grid: 'rgba(255,255,255,0.06)' },
    { ceil: '#0c1426', floor: '#131d30', side: '#0a101d', back: '#1a2947', edge: '#000', grid: 'rgba(56,189,248,0.12)' },
    { ceil: '#161b17', floor: '#1b211c', side: '#111512', back: '#232b24', edge: '#000', grid: 'rgba(34,197,94,0.1)' },
    { ceil: '#221810', floor: '#3b2617', side: '#1c130d', back: '#0e3a5c', edge: '#000', grid: 'rgba(251,191,36,0.14)' },
    { ceil: '#0a1c30', floor: '#0f2842', side: '#081728', back: '#153454', edge: '#000', grid: 'rgba(56,189,248,0.12)' }
  ];

  if (locId === 9) {
    c.translate(W / 2, H / 2);
    c.rotate(Math.sin(time * 0.9) * 0.01);
    c.translate(-W / 2, -H / 2);
  }

  const box = drawPerspectiveShellPx(c, W, H, pals[locId] || pals[0]);

  if (locId === 0) {
    for (let y = box.by1 + 8; y < box.by2; y += 8) px(c, box.bx1 + 10, y, box.bx2 - box.bx1 - 20, 2, 'rgba(0,0,0,0.3)');
    drawPalletPx(c, W * 0.34, H * 0.65, 92, 32);
    drawPalletPx(c, W * 0.68, H * 0.62, 86, 28);
    const sw = Math.round(Math.sin(time * 1.8) * 14);
    px(c, W / 2 - 1, 0, 2, box.by1 * 0.85, '#64748b');
    px(c, W / 2 + sw - 5, box.by1 * 0.85 - 4, 10, 8, '#facc15');
    c.fillStyle = 'rgba(250, 204, 21, 0.14)';
    c.beginPath(); c.moveTo(W / 2 + sw, box.by1 * 0.85); c.lineTo(W * 0.18 + sw, H * 0.8); c.lineTo(W * 0.82 + sw, H * 0.8); c.closePath(); c.fill();
  } else if (locId === 1) {
    drawPalletPx(c, W * 0.5, H * 0.66, 120, 38);
    c.fillStyle = 'rgba(254,240,138,0.08)';
    c.beginPath(); c.moveTo(W * 0.3, 0); c.lineTo(W * 0.42, 0); c.lineTo(W * 0.62, H * 0.8); c.lineTo(W * 0.44, H * 0.8); c.closePath(); c.fill();
  } else if (locId === 2) {
    px(c, box.bx1 + 18, box.by1 + 8, 8, box.by2 - box.by1 - 8, '#1e293b');
    px(c, box.bx2 - 26, box.by1 + 8, 8, box.by2 - box.by1 - 8, '#1e293b');
    if (Math.sin(time * 9) > 0.4) {
      for (let i = 0; i < 5; i++) px(c, box.bx2 - 34 + (Math.random() - 0.5) * 20, box.by1 + 30 + Math.random() * 20, 4, 4, '#facc15');
    }
  } else if (locId === 3) {
    c.fillStyle = '#991b1b';
    c.beginPath(); c.moveTo(W * 0.4, box.by2); c.lineTo(W * 0.6, box.by2); c.lineTo(W * 0.72, H); c.lineTo(W * 0.28, H); c.closePath(); c.fill();
    px(c, W / 2 - 18, box.by1 * 0.55, 36, 10, '#facc15');
  } else if (locId === 4) {
    const cx = Math.round(W / 2), cy = Math.round((box.by1 + box.by2) / 2);
    c.strokeStyle = '#64748b'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, 34, 0, 6.28); c.stroke();
    const ly = Math.round(box.by1 + (H * 0.76 - box.by1) * (0.5 + 0.45 * Math.sin(time * 1.5)));
    px(c, W * 0.08, ly, W * 0.84, 3, '#10b981');
  } else if (locId === 5) {
    const fx = Math.round(W * (0.5 + 0.22 * Math.sin(time)));
    c.fillStyle = 'rgba(255,255,255,0.12)';
    c.beginPath(); c.moveTo(fx, 10); c.lineTo(fx - 70, H * 0.75); c.lineTo(fx + 70, H * 0.75); c.closePath(); c.fill();
    px(c, box.bx1, box.by2 - 12, box.bx2 - box.bx1, 4, '#dc2626');
  } else if (locId === 6) {
    px(c, box.bx1 + 20, box.by1 + 10, box.bx2 - box.bx1 - 40, box.by2 - box.by1 - 12, '#0f172a');
    if (Math.sin(time * 6) > 0.5) { px(c, box.bx1 + 8, box.by1 + 8, 8, 8, '#ef4444'); px(c, box.bx2 - 16, box.by1 + 8, 8, 8, '#38bdf8'); }
  } else if (locId === 7) {
    px(c, box.bx1 + 16, box.by1 + 14, 34, 34, '#052e16');
    px(c, box.bx1 + 32, box.by1 + 16, 2, 16, '#22c55e');
    const st = Math.round((time * 28) % 45);
    px(c, box.bx2 - 26, box.by2 - 14 - st, 12, 10, 'rgba(226,232,240,0.22)');
  } else if (locId === 8) {
    px(c, box.bx1 + 20, box.by1 + 12, box.bx2 - box.bx1 - 40, box.by2 - box.by1 - 24, '#0284c7');
    px(c, box.bx1 + 20, (box.by1 + box.by2) * 0.52 + Math.sin(time * 2) * 4, box.bx2 - box.bx1 - 40, 26, '#0369a1');
    c.strokeStyle = '#facc15'; c.lineWidth = 4; c.strokeRect(box.bx1 + 20, box.by1 + 12, box.bx2 - box.bx1 - 40, box.by2 - box.by1 - 24);
  } else if (locId === 9) {
    for (let x = box.bx1 + 16; x < box.bx2; x += 24) px(c, x, box.by1, 4, box.by2 - box.by1, 'rgba(56,189,248,0.18)');
    drawPalletPx(c, W * 0.35, H * 0.65, 92, 32);
    drawPalletPx(c, W * 0.66, H * 0.65, 92, 32);
  }

  if (eraId === 1) {
    c.strokeStyle = '#22d3ee'; c.lineWidth = 2; c.strokeRect(box.bx1, box.by1, box.bx2 - box.bx1, box.by2 - box.by1);
    px(c, 0, Math.round((time * 40) % H), W, 3, 'rgba(244,114,182,0.16)');
  } else if (eraId === 3) {
    for (let i = 0; i < 16; i++) px(c, (i * 97 + time * 20) % W, (i * 53) % H, 3, 3, '#fff');
  }
  c.restore();
}

/* ============================================================================
   2. DESTELLOS EN OSCURIDAD, CAJAS ?, JACKPOTS Y 48 PRODUCTOS PIXEL ART
   ============================================================================ */
function drawHiddenGlintPx(c, x, y, time, id) {
  const wave = Math.sin(time * 2.5 + id * 1.9);
  if (wave < 0.72) return;
  const alpha = (wave - 0.72) / 0.28;
  c.save();
  c.globalAlpha = alpha * 0.85;
  const gx = Math.round(x);
  const gy = Math.round(y - 6);
  px(c, gx - 2, gy - 8, 4, 16, '#fef08a');
  px(c, gx - 8, gy - 2, 16, 4, '#fef08a');
  px(c, gx - 2, gy - 2, 4, 4, '#ffffff');
  c.restore();
}

function drawMysteryBoxPx(c, x, y, s = 36, time = 0, glowColor = null) {
  setPixelMode(c);
  c.save();
  c.translate(Math.round(x), Math.round(y));
  const u = Math.max(1.5, s / 14);

  px(c, -10 * u, 7 * u, 20 * u, 4 * u, 'rgba(0,0,0,0.58)');
  if (glowColor) { c.shadowColor = glowColor; c.shadowBlur = 12; }

  const b = (gx, gy, gw, gh, col) => {
    c.fillStyle = col;
    c.fillRect(Math.round(gx * u), Math.round(gy * u), Math.ceil(gw * u), Math.ceil(gh * u));
  };

  b(-9, -8, 18, 16, '#000');
  b(-8, -7, 16, 4, '#d97706');
  b(-8, -3, 16, 10, '#b45309');
  b(-8, -3, 16, 1, '#92400e');
  b(-2, -7, 4, 6, '#fde68a');
  b(-2, 0, 4, 1.5, '#facc15');
  b(1, 1.5, 1.5, 2, '#facc15');
  b(-0.5, 3, 2, 1.5, '#facc15');
  b(-0.5, 5.5, 2, 1.5, '#facc15');
  c.restore();
}

function drawJackpotGlintPx(c, x, y, s, time) {
  setPixelMode(c);
  c.save();
  const u = Math.max(1.5, s / 14);
  for (let i = 0; i < 4; i++) {
    const ang = time * 2.8 + i * 1.57;
    const gx = Math.round(x + Math.cos(ang) * 14 * u);
    const gy = Math.round(y + Math.sin(ang) * 10 * u - 4 * u);
    const sz = Math.sin(time * 8 + i) > 0 ? 5 : 4;
    px(c, gx - sz / 2, gy - sz / 2, sz, sz, i % 2 === 0 ? '#facc15' : '#fff');
  }
  c.restore();
}

function drawItemIllustration(c, key, x, y, s = 36, time = 0, glowColor = null, withFloorShadow = false) {
  setPixelMode(c);
  c.save();
  c.translate(Math.round(x), Math.round(y));
  const u = Math.max(1.3, s / 14);

  if (withFloorShadow) {
    px(c, -10 * u, 7 * u, 20 * u, 3.5 * u, 'rgba(0,0,0,0.55)');
    px(c, -7 * u, 6 * u, 14 * u, 5 * u, 'rgba(0,0,0,0.4)');
  }
  if (glowColor) { c.shadowColor = glowColor; c.shadowBlur = 12; }

  const b = (gx, gy, gw, gh, col) => {
    c.fillStyle = col;
    c.fillRect(Math.round(gx * u), Math.round(gy * u), Math.ceil(gw * u), Math.ceil(gh * u));
  };

  switch (key) {
    case 'gpu':
      b(-10, -5, 20, 10, '#1e293b'); b(-10, -5, 20, 1, '#38bdf8'); b(-10, 4, 20, 1, '#38bdf8');
      b(-8, -3, 6, 6, '#0f172a'); b(2, -3, 6, 6, '#0f172a'); b(-6, -1, 2, 2, '#7dd3fc'); b(4, -1, 2, 2, '#7dd3fc'); b(-7, 5, 10, 2, '#facc15');
      break;
    case 'handheld':
      b(-9, -5, 18, 10, '#2563eb'); b(-5, -4, 10, 8, '#0f172a'); b(-4, -3, 8, 6, '#38bdf8');
      b(-8, -1, 2, 3, '#facc15'); b(6, -2, 2, 2, '#ef4444'); b(6, 1, 2, 2, '#10b981');
      break;
    case 'camera':
      b(-8, -4, 16, 10, '#1f2937'); b(-4, -7, 8, 3, '#334155');
      b(-4, -2, 8, 8, '#0284c7'); b(-2, 0, 4, 4, '#bae6fd'); b(4, -3, 2, 2, '#facc15');
      break;
    case 'synth':
      b(-10, -5, 20, 10, '#312e81'); b(-9, 0, 18, 4, '#f8fafc');
      for (let k = -7; k <= 7; k += 3) b(k, 0, 1.5, 2.5, '#0f172a');
      b(-8, -3, 3, 2, '#ef4444'); b(-3, -3, 3, 2, '#10b981');
      break;
    case 'monitor':
      b(-11, -7, 22, 11, '#0f172a'); b(-10, -6, 20, 9, '#0284c7'); b(-8, -4, 10, 4, '#38bdf8');
      b(-2, 4, 4, 3, '#475569'); b(-5, 7, 10, 2, '#64748b');
      break;
    case 'server':
      b(-7, -9, 14, 18, '#1e293b'); b(-6, -8, 12, 16, '#0f172a');
      for (let r = -6; r <= 4; r += 4) { b(-5, r, 10, 2, '#334155'); b(-4, r, 2, 1.5, '#10b981'); b(2, r, 2, 1.5, '#38bdf8'); }
      break;
    case 'turntable':
      b(-9, -5, 18, 11, '#78350f'); b(-8, -4, 16, 9, '#92400e');
      b(-6, -3, 8, 8, '#0f172a'); b(-3, 0, 2, 2, '#facc15'); b(4, -3, 2, 6, '#cbd5e1');
      break;
    case 'drone':
      b(-10, -5, 5, 2, '#94a3b8'); b(5, -5, 5, 2, '#94a3b8'); b(-10, 3, 5, 2, '#94a3b8'); b(5, 3, 5, 2, '#94a3b8');
      b(-4, -3, 8, 6, '#e2e8f0'); b(-2, -1, 4, 3, '#38bdf8'); b(-7, -3, 14, 1, '#334155');
      break;
    case 'amphora':
      b(-3, -8, 6, 2, '#fde68a'); b(-2, -6, 4, 3, '#d97706'); b(-6, -3, 12, 8, '#d97706'); b(-4, 5, 8, 3, '#b45309');
      b(-8, -3, 2, 5, '#b45309'); b(6, -3, 2, 5, '#b45309'); b(-6, 0, 12, 2, '#451a03');
      break;
    case 'sword':
      b(-1, -10, 2, 12, '#e2e8f0'); b(0, -10, 1, 12, '#fff');
      b(-5, 2, 10, 2, '#facc15'); b(-1, 4, 2, 4, '#78350f'); b(-2, 8, 4, 2, '#facc15');
      break;
    case 'compass':
      b(-6, -6, 12, 12, '#b45309'); b(-5, -5, 10, 10, '#fef3c7');
      b(-1, -4, 2, 4, '#ef4444'); b(-1, 0, 2, 4, '#1e293b'); b(-1, -8, 2, 2, '#facc15');
      break;
    case 'pocketwatch':
      b(-2, -9, 4, 2, '#facc15'); b(-6, -6, 12, 12, '#eab308'); b(-4, -4, 8, 8, '#fffbeb');
      b(-1, -3, 2, 4, '#0f172a'); b(0, 0, 3, 2, '#0f172a');
      break;
    case 'armor':
      b(-3, -9, 6, 4, '#cbd5e1'); b(-2, -7, 4, 1, '#0f172a');
      b(-7, -4, 14, 9, '#94a3b8'); b(-5, -3, 10, 6, '#cbd5e1'); b(-5, 5, 4, 4, '#64748b'); b(1, 5, 4, 4, '#64748b');
      break;
    case 'pendulum':
      b(-4, -10, 8, 19, '#78350f'); b(-3, -8, 6, 5, '#fffbeb'); b(-1, -6, 2, 2, '#0f172a');
      b(-2, -2, 4, 8, '#451a03'); b(-1.5, 2, 3, 3, '#facc15');
      break;
    case 'coin':
      b(-6, -6, 12, 12, '#b45309'); b(-5, -5, 10, 10, '#eab308'); b(-2, -3, 4, 6, '#fef08a');
      break;
    case 'katana':
      b(-10, 3, 4, 2, '#1e293b'); b(-6, 1, 2, 5, '#facc15'); b(-4, 1, 14, 2, '#f8fafc'); b(6, -1, 4, 2, '#e2e8f0');
      break;
    case 'drill':
      b(-7, -5, 11, 5, '#eab308'); b(-5, 0, 4, 7, '#1e293b'); b(4, -4, 3, 3, '#475569'); b(7, -3, 4, 1.5, '#cbd5e1');
      break;
    case 'toolbox':
      b(-9, -3, 18, 9, '#dc2626'); b(-4, -6, 8, 3, '#94a3b8'); b(-6, 0, 3, 2, '#facc15'); b(3, 0, 3, 2, '#facc15');
      break;
    case 'laser':
      b(-9, -3, 18, 6, '#334155'); b(-3, -1, 6, 3, '#22c55e'); b(9, -1, 3, 2, '#ef4444');
      break;
    case 'saw':
      b(-6, -6, 12, 12, '#cbd5e1'); b(-7, -2, 14, 4, '#cbd5e1'); b(-2, -7, 4, 14, '#cbd5e1'); b(-2, -2, 4, 4, '#0284c7');
      break;
    case 'welder':
      b(-8, -5, 14, 11, '#ea580c'); b(-6, -3, 6, 4, '#0f172a'); b(6, 0, 4, 2, '#94a3b8'); b(9, -2, 2, 2, '#38bdf8');
      break;
    case 'generator':
      b(-9, -5, 18, 11, '#b91c1c'); b(-8, -7, 16, 2, '#334155'); b(-6, -3, 7, 6, '#475569'); b(3, -3, 4, 5, '#facc15');
      break;
    case 'compressor':
      b(-8, -1, 16, 7, '#0284c7'); b(-5, -6, 10, 5, '#1e293b'); b(-1, -8, 4, 3, '#f8fafc'); b(-6, 6, 3, 2, '#000'); b(3, 6, 3, 2, '#000');
      break;
    case 'wrenches':
      b(-9, -5, 18, 10, '#1e293b'); b(-7, -3, 3, 6, '#cbd5e1'); b(-2, -4, 3, 8, '#e2e8f0'); b(3, -3, 3, 6, '#94a3b8');
      break;
    case 'robot':
      b(-1, -10, 2, 3, '#f472b6'); b(-4, -7, 8, 5, '#94a3b8'); b(-3, -5, 2, 2, '#facc15'); b(1, -5, 2, 2, '#facc15');
      b(-6, -1, 12, 8, '#64748b'); b(-4, 1, 8, 4, '#f472b6');
      break;
    case 'cartridge':
      b(-6, -7, 12, 14, '#eab308'); b(-4, -4, 8, 7, '#1e1b4b'); b(-3, -2, 6, 3, '#f472b6');
      break;
    case 'train':
      b(-8, -2, 13, 7, '#ef4444'); b(-8, -6, 5, 4, '#b91c1c'); b(1, -5, 3, 3, '#1e293b'); b(-6, 5, 3, 3, '#facc15'); b(0, 5, 3, 3, '#facc15');
      break;
    case 'card':
      b(-6, -8, 12, 16, '#7e22ce'); b(-5, -7, 10, 14, '#a855f7'); b(-4, -6, 8, 7, '#38bdf8'); b(-2, -4, 4, 3, '#facc15'); b(-4, 3, 8, 2, '#facc15');
      break;
    case 'arcade':
      b(-6, -9, 12, 18, '#1d4ed8'); b(-5, -7, 10, 6, '#0f172a'); b(-4, -6, 8, 4, '#38bdf8');
      b(-6, 0, 12, 3, '#facc15'); b(-3, -1, 2, 2, '#ef4444'); b(1, 0, 2, 1.5, '#10b981');
      break;
    case 'plush':
      b(-5, -8, 3, 3, '#f472b6'); b(2, -8, 3, 3, '#f472b6'); b(-4, -6, 8, 6, '#f9a8d4');
      b(-5, 0, 10, 7, '#f472b6'); b(-2, -4, 1.5, 1.5, '#000'); b(1, -4, 1.5, 1.5, '#000');
      break;
    case 'nes':
      b(-9, -4, 18, 9, '#cbd5e1'); b(-9, 1, 18, 4, '#64748b'); b(-5, -3, 10, 3, '#1e293b'); b(5, 2, 2, 2, '#ef4444');
      break;
    case 'lego':
      b(-8, -6, 16, 13, '#dc2626'); b(-6, -4, 12, 8, '#facc15'); b(-4, -2, 4, 4, '#38bdf8'); b(1, -2, 4, 4, '#10b981');
      break;
    case 'painting':
      b(-9, -7, 18, 14, '#b45309'); b(-7, -5, 14, 10, '#38bdf8');
      b(-7, 1, 7, 4, '#7c3aed'); b(0, -1, 7, 6, '#10b981'); b(3, -4, 3, 3, '#fde047');
      break;
    case 'sculpture':
      b(-5, 5, 10, 3, '#78350f'); b(-3, -7, 6, 12, '#d97706'); b(-5, -4, 3, 6, '#f59e0b'); b(2, -5, 3, 5, '#fde68a');
      break;
    case 'vase':
      b(-3, -8, 6, 3, '#f8fafc'); b(-5, -5, 10, 11, '#f8fafc'); b(-2, -2, 4, 5, '#2563eb'); b(-4, -8, 8, 1, '#3b82f6');
      break;
    case 'bust':
      b(-5, 5, 10, 3, '#94a3b8'); b(-4, -7, 8, 8, '#f1f5f9'); b(-6, 1, 12, 4, '#cbd5e1');
      break;
    case 'goldstatue':
      b(-5, 5, 10, 3, '#78350f'); b(-3, -8, 6, 5, '#facc15'); b(-4, -3, 8, 8, '#eab308'); b(-2, -6, 4, 3, '#fef08a');
      break;
    case 'canvas':
      b(-8, -8, 16, 16, '#f8fafc'); b(-6, -6, 6, 6, '#ef4444'); b(0, -6, 6, 6, '#38bdf8'); b(-6, 0, 12, 6, '#facc15');
      break;
    case 'violin':
      b(-1, -10, 2, 7, '#451a03'); b(-4, -3, 8, 5, '#b45309'); b(-5, 2, 10, 6, '#d97706'); b(-1, -3, 2, 10, '#fef3c7');
      break;
    case 'mask':
      b(-6, -8, 12, 16, '#78350f'); b(-5, -6, 10, 12, '#b45309');
      b(-4, -3, 3, 2, '#facc15'); b(1, -3, 3, 2, '#facc15'); b(-3, 2, 6, 2, '#ef4444');
      break;
    case 'ring':
      b(-5, -1, 10, 8, '#facc15'); b(-3, 1, 6, 4, '#0f172a'); b(-4, -6, 8, 5, '#38bdf8'); b(-2, -8, 4, 2, '#bae6fd');
      break;
    case 'ingot':
      b(-8, -2, 16, 7, '#eab308'); b(-6, -5, 12, 3, '#facc15'); b(-5, -4, 7, 2, '#fef08a');
      break;
    case 'bag':
      b(-4, -7, 8, 3, '#facc15'); b(-7, -4, 14, 10, '#be185d'); b(-2, 0, 4, 3, '#facc15');
      break;
    case 'chronograph':
      b(-3, -9, 6, 18, '#475569'); b(-6, -5, 12, 10, '#facc15'); b(-4, -3, 8, 6, '#0f172a'); b(-1, -2, 2, 3, '#facc15'); b(0, 0, 3, 1.5, '#facc15');
      break;
    case 'crown':
      b(-7, 2, 14, 5, '#eab308'); b(-7, -5, 3, 7, '#facc15'); b(-1.5, -7, 3, 9, '#facc15'); b(4, -5, 3, 7, '#facc15');
      b(-1, 3, 2, 3, '#ef4444'); b(-5, 3, 2, 2, '#38bdf8'); b(3, 3, 2, 2, '#38bdf8');
      break;
    case 'briefcase':
      b(-9, -4, 18, 11, '#1e293b'); b(-4, -7, 8, 3, '#475569'); b(-7, -2, 14, 7, '#0f172a');
      b(-4, 0, 3, 3, '#38bdf8'); b(1, 0, 3, 3, '#bae6fd');
      break;
    case 'necklace':
      b(-6, -6, 12, 3, '#facc15'); b(-7, -3, 3, 6, '#facc15'); b(4, -3, 3, 6, '#facc15');
      b(-4, 3, 8, 4, '#eab308'); b(-2, 4, 4, 4, '#10b981');
      break;
    case 'trophy':
      b(-4, 5, 8, 3, '#78350f'); b(-2, 1, 4, 4, '#cbd5e1');
      b(-6, -8, 12, 9, '#e2e8f0'); b(-8, -6, 2, 4, '#94a3b8'); b(6, -6, 2, 4, '#94a3b8'); b(-3, -6, 6, 4, '#fff');
      break;
    default:
      b(-5, -5, 10, 10, '#facc15');
  }
  c.restore();
}

function drawSafeIllustration(c, x, y, sc, time, radarPulse = false) {
  setPixelMode(c);
  c.save();
  c.translate(Math.round(x), Math.round(y));
  const u = sc * 1.75;
  if (radarPulse) {
    const pulse = ((time * 2) % 1);
    c.strokeStyle = `rgba(250, 204, 21, ${1 - pulse})`;
    c.lineWidth = 3;
    c.strokeRect(-18 * u - pulse * 14, -18 * u - pulse * 14, 36 * u + pulse * 28, 36 * u + pulse * 28);
  }
  px(c, -18 * u, 13 * u, 36 * u, 6 * u, 'rgba(0,0,0,0.6)');
  px(c, -15 * u, -15 * u, 30 * u, 30 * u, '#000');
  px(c, -13 * u, -13 * u, 26 * u, 26 * u, '#334155');
  px(c, -11 * u, -11 * u, 22 * u, 22 * u, '#1e293b');
  px(c, -5 * u, -5 * u, 10 * u, 10 * u, '#94a3b8');
  px(c, -2 * u, -2 * u, 4 * u, 4 * u, '#facc15');
  c.fillStyle = '#facc15';
  c.font = 'bold 13px Courier New, monospace';
  c.textAlign = 'center';
  c.fillText('CAJA FUERTE', 0, -18 * u);
  c.restore();
}

/* ============================================================================
   3. RETRATO ANIMADO DE MARCOS (100x100) Y PERSONAJES EN VIVO
   ============================================================================ */
function drawMarcosPortrait(cv, time) {
  if (!cv) return;
  const c = cv.getContext('2d');
  setPixelMode(c);
  c.clearRect(0, 0, 100, 100);

  // Fondo arcade cálido
  px(c, 0, 0, 100, 100, '#1e293b');
  px(c, 6, 6, 88, 88, '#283548');

  const bob = Math.round(Math.sin(time * 4) * 2);

  // Hombros y chaqueta azul/amarilla
  px(c, 16, 68 + bob, 68, 32, '#000');
  px(c, 20, 72 + bob, 60, 28, '#2563eb');
  px(c, 42, 72 + bob, 16, 28, '#facc15');

  // Cabeza y orejas
  px(c, 28, 26 + bob, 44, 44, '#000');
  px(c, 24, 42 + bob, 6, 12, '#eab308');
  px(c, 70, 42 + bob, 6, 12, '#eab308');
  px(c, 32, 30 + bob, 36, 36, '#fed7aa');

  // Gorra roja con visera dorada
  px(c, 24, 14 + bob, 52, 18, '#000');
  px(c, 28, 18 + bob, 44, 12, '#dc2626');
  px(c, 24, 26 + bob, 56, 6, '#facc15');
  px(c, 44, 20 + bob, 12, 6, '#f8fafc');

  // Ojos con parpadeo periódico
  const blink = (time % 3.2) > 3.05;
  if (blink) {
    px(c, 38, 44 + bob, 8, 2, '#000');
    px(c, 54, 44 + bob, 8, 2, '#000');
  } else {
    px(c, 38, 40 + bob, 8, 8, '#fff');
    px(c, 54, 40 + bob, 8, 8, '#fff');
    px(c, 41, 42 + bob, 4, 5, '#0f172a');
    px(c, 57, 42 + bob, 4, 5, '#0f172a');
  }

  // Boca animada hablando
  const mouthOpen = Math.sin(time * 14) > 0;
  if (mouthOpen) {
    px(c, 42, 54 + bob, 16, 6, '#000');
    px(c, 44, 55 + bob, 12, 4, '#f87171');
  } else {
    px(c, 42, 56 + bob, 16, 3, '#000');
  }
}

function drawPixelPerson(c, x, y, shirt, hair, skin, animY = 0, facingUp = false) {
  px(c, x - 12, y - 2, 24, 5, 'rgba(0,0,0,0.5)');
  px(c, x - 9, y - 26 + animY, 18, 22, '#000');
  px(c, x - 7, y - 24 + animY, 14, 18, shirt);
  px(c, x - 8, y - 40 + animY, 16, 15, '#000');
  px(c, x - 6, y - 38 + animY, 12, 11, skin);
  px(c, x - 7, y - 41 + animY, 14, 5, hair);
  if (!facingUp) {
    px(c, x - 3, y - 33 + animY, 2, 2, '#000');
    px(c, x + 2, y - 33 + animY, 2, 2, '#000');
  }
}

function drawAuctionCharacters(c, W, H, auc) {
  setPixelMode(c);
  const time = auc.time;
  const baseY = H - 8;

  const podX = Math.round(W * 0.11);
  const bob = Math.round(Math.sin(time * 4) * 1.5);
  drawPixelPerson(c, podX, baseY - 12, '#1e293b', '#0f172a', '#fed7aa', bob, false);
  px(c, podX - 2, baseY - 34 + bob, 4, 10, '#facc15');
  px(c, podX - 20, baseY - 22, 40, 22, '#000');
  px(c, podX - 18, baseY - 20, 36, 18, '#78350f');
  px(c, podX - 20, baseY - 22, 40, 4, '#d97706');

  let gAng = -0.3;
  if (auc.phase === 'bid' && auc.leader !== null) {
    const ratio = Math.min(1, auc.gavelTimer / auc.gavelMax);
    gAng = -0.8 + Math.abs(Math.sin(time * (6 + ratio * 10))) * 0.9;
  } else if (auc.phase === 'result') {
    gAng = 0.4;
  }
  c.save();
  c.translate(podX + 10, baseY - 30 + bob);
  c.rotate(gAng);
  px(c, 0, -2, 14, 3, '#92400e');
  px(c, 11, -6, 8, 10, '#facc15');
  c.restore();

  if (auc.lastImpactTime && time - auc.lastImpactTime < 0.7) {
    const age = (time - auc.lastImpactTime) / 0.7;
    c.strokeStyle = `rgba(250, 204, 21, ${1 - age})`;
    c.lineWidth = 2;
    c.strokeRect(podX - 10 - age * 18, baseY - 26 - age * 6, 40 + age * 36, 10 + age * 12);
  }

  const slotsX = [W * 0.34, W * 0.51, W * 0.68, W * 0.85];
  const shirts = ['#0284c7', '#db2777', '#7e22ce', '#ea580c'];
  const hairs = ['#451a03', '#0f172a', '#b45309', '#94a3b8'];

  auc.rivals.forEach((r, idx) => {
    const rx = Math.round(slotsX[idx] + (r.out ? 16 : 0));
    const ry = baseY;
    const isLeading = auc.leader === r.idx;
    const frozen = auc.sabotageTimer > 0 && !r.out;

    c.save();
    if (r.out) c.globalAlpha = 0.38;
    const idleBob = r.out ? 0 : Math.round(Math.sin(time * 3 + idx) * 1.5);
    const shakeX = r.out ? Math.round(Math.sin(time * 9 + idx) * 2) : 0;

    drawPixelPerson(c, rx + shakeX, ry, frozen ? '#38bdf8' : shirts[idx % 4], hairs[idx % 4], frozen ? '#bae6fd' : '#fde68a', idleBob, auc.phase === 'inspect');
    if (auc.phase === 'inspect' && !r.out) px(c, rx + 8, ry - 22 + idleBob, 7, 9, '#f8fafc');

    if ((isLeading || (r.bidAnim && time - r.bidAnim < 1.1)) && !r.out) {
      px(c, rx - 14, ry - 44, 4, 20, shirts[idx % 4]);
      px(c, rx - 22, ry - 60, 18, 18, '#000');
      px(c, rx - 20, ry - 58, 14, 14, '#facc15');
      c.fillStyle = '#000'; c.font = 'bold 13px Courier New, monospace'; c.textAlign = 'center';
      c.fillText(`${idx + 1}`, rx - 13, ry - 47);

      if (isLeading) {
        px(c, rx - 24, ry - 80, 48, 18, '#ef4444');
        c.strokeStyle = '#000'; c.lineWidth = 2; c.strokeRect(rx - 24, ry - 80, 48, 18);
        c.fillStyle = '#fff'; c.fillText('¡MÍO!', rx, ry - 67);
      }
    }
    c.restore();
  });
}

/* ============================================================================
   4. ESCENAS PIXEL ART INTERACTIVAS DE LA TIENDA
   ============================================================================ */
function drawShopCounterScene(cv, item, client, time) {
  if (!cv) return;
  const c = cv.getContext('2d');
  setPixelMode(c);
  const W = cv.width, H = cv.height;
  c.clearRect(0, 0, W, H);
  px(c, 0, 0, W, H, '#171c2e');
  px(c, 0, H - 56, W, 56, '#261910');
  px(c, 0, H - 58, W, 4, '#000');
  px(c, 16, H - 44, W - 32, 36, '#000');
  px(c, 20, H - 40, W - 40, 28, '#78350f');
  px(c, 16, H - 44, W - 32, 8, '#b45309');

  if (client) {
    const bob = Math.round(Math.sin(time * 3) * 2);
    const moodCol = client.patience > 60 ? '#10b981' : (client.patience > 30 ? '#facc15' : '#ef4444');
    const shirtMap = { stingy: '#64748b', collector: '#7e22ce', impatient: '#ef4444', millionaire: '#eab308', suspicious: '#0284c7' };
    drawPixelPerson(c, W * 0.72, H - 44, shirtMap[client.archetypeId] || '#db2777', '#1e293b', '#fed7aa', bob, false);
    px(c, W * 0.72 - 16, H - 98 + bob, 32, 18, moodCol);
    c.fillStyle = '#000'; c.font = 'bold 14px sans-serif'; c.textAlign = 'center';
    c.fillText(client.patience > 60 ? '😄' : (client.patience > 30 ? '😐' : '😤'), W * 0.72, H - 84 + bob);
  }
  if (item) drawItemIllustration(c, item.key, W * 0.34, H - 54, 34, time, '#facc15', false);
}

function drawShopRepairScene(cv, item, task, ptr, time) {
  if (!cv) return;
  const c = cv.getContext('2d');
  setPixelMode(c);
  const W = cv.width, H = cv.height;
  c.clearRect(0, 0, W, H);
  px(c, 0, 0, W, H, '#121622');
  px(c, 14, 14, W - 28, H - 28, '#1e2436');
  c.strokeStyle = '#000'; c.lineWidth = 3; c.strokeRect(14, 14, W - 28, H - 28);

  if (!item) {
    c.fillStyle = '#cbd5e1'; c.font = 'bold 15px Courier New, monospace'; c.textAlign = 'center';
    c.fillText('SELECCIONA UNA PIEZA DAÑADA', W / 2, H / 2);
    return;
  }

  drawItemIllustration(c, item.key, W / 2, H / 2, 54, time, null, true);

  if (task && task.spots) {
    task.spots.forEach(sp => {
      if (sp.cleaned) return;
      px(c, sp.x - 12, sp.y - 10, 24, 20, '#5c4033');
      px(c, sp.x - 8, sp.y - 12, 16, 24, '#3e2723');
      px(c, sp.x - 5, sp.y - 5, 6, 6, '#8d6e63');
    });
  }
  if (task && task.parts) {
    task.parts.forEach(pt => {
      if (pt.fixed) return;
      const blink = Math.sin(time * 10) > 0;
      px(c, pt.x - 13, pt.y - 13, 26, 26, '#000');
      px(c, pt.x - 11, pt.y - 11, 22, 22, blink ? '#ef4444' : '#f97316');
      px(c, pt.x - 5, pt.y - 5, 10, 10, '#facc15');
    });
  }
  if (ptr && ptr.active) {
    px(c, ptr.x - 14, ptr.y - 10, 28, 20, '#000');
    px(c, ptr.x - 12, ptr.y - 8, 24, 16, '#fde047');
    px(c, ptr.x - 12, ptr.y + 3, 24, 5, '#10b981');
  }
}

function drawShopAppraiseScene(cv, item, task, ptr, time) {
  if (!cv) return;
  const c = cv.getContext('2d');
  setPixelMode(c);
  const W = cv.width, H = cv.height;
  c.clearRect(0, 0, W, H);
  px(c, 0, 0, W, H, '#110f1d');
  px(c, 16, 16, W - 32, H - 32, '#1f1638');
  c.strokeStyle = '#facc15'; c.lineWidth = 2; c.strokeRect(16, 16, W - 32, H - 32);

  if (!item) {
    c.fillStyle = '#cbd5e1'; c.font = 'bold 15px Courier New, monospace'; c.textAlign = 'center';
    c.fillText('SELECCIONA UNA PIEZA SIN TASAR', W / 2, H / 2);
    return;
  }

  drawItemIllustration(c, item.key, W / 2, H / 2, 54, time, null, true);

  if (task && task.seals) {
    task.seals.forEach(sl => {
      const underLens = ptr && ptr.active && Math.hypot(sl.x - ptr.x, sl.y - ptr.y) < 38;
      if (sl.found || underLens) {
        px(c, sl.x - 12, sl.y - 12, 24, 24, '#000');
        px(c, sl.x - 10, sl.y - 10, 20, 20, sl.found ? '#10b981' : '#facc15');
        c.fillStyle = '#000'; c.font = 'bold 14px sans-serif'; c.textAlign = 'center';
        c.fillText('★', sl.x, sl.y + 5);
      }
    });
  }

  if (ptr && ptr.active) {
    c.strokeStyle = '#38bdf8'; c.lineWidth = 4;
    c.beginPath(); c.arc(ptr.x, ptr.y, 32, 0, Math.PI * 2); c.stroke();
    c.fillStyle = 'rgba(56, 189, 248, 0.14)'; c.fill();
    px(c, ptr.x + 20, ptr.y + 20, 16, 7, '#b45309');
  }
}

function drawShopRentalScene(cv, rentedItems, hired, time) {
  if (!cv) return;
  const c = cv.getContext('2d');
  setPixelMode(c);
  const W = cv.width, H = cv.height;
  c.clearRect(0, 0, W, H);
  px(c, 0, 0, W, H, '#0f1320');

  if (!hired) {
    px(c, 20, 28, W - 40, H - 56, '#1e1b2e');
    c.strokeStyle = '#a855f7'; c.lineWidth = 3; c.strokeRect(20, 28, W - 40, H - 56);
    c.fillStyle = '#facc15'; c.font = 'bold 14px Courier New, monospace'; c.textAlign = 'center';
    c.fillText('🔒 SOLO CON GESTOR DE CARTERA', W / 2, H / 2 - 8);
    c.fillStyle = '#cbd5e1'; c.font = '13px Courier New, monospace';
    c.fillText('Contrata al empleado para activar vitrinas', W / 2, H / 2 + 18);
    return;
  }

  const slots = Math.max(3, Math.min(5, rentedItems.length || 3));
  for (let i = 0; i < slots; i++) {
    const sx = (W / (slots + 1)) * (i + 1);
    px(c, sx - 24, H - 38, 48, 26, '#000');
    px(c, sx - 22, H - 36, 44, 22, '#334155');
    if (rentedItems[i]) {
      const fy = Math.round(Math.sin(time * 3 + i) * 4);
      drawItemIllustration(c, rentedItems[i].key, sx, H - 56 + fy, 28, time, '#facc15', false);
    }
  }
}