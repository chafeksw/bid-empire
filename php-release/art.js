/* ============================================================================
   ART.JS - MOTOR PIXEL ART 16-BIT XL (ESCENA VIVA, SKINS REALES, UV Y MARCOS)
   ============================================================================ */

function setPixelMode(c) {
  c.imageSmoothingEnabled = false;
}

function px(c, x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/* ============================================================================
   0. PALETAS DE SKINS VISUALES (LINTERNA, TIENDA Y AVATAR MARCOS)
   ============================================================================ */
function getFlashlightStyle(skinId) {
  const map = {
    oxidada:   { id: 'oxidada',   ring: '#facc15', tint: 'rgba(250, 204, 21, 0.08)', radiusMult: 1.00, uvReveal: false },
    led:       { id: 'led',       ring: '#38bdf8', tint: 'rgba(56, 189, 248, 0.14)', radiusMult: 1.12, uvReveal: false },
    uv:        { id: 'uv',        ring: '#c084fc', tint: 'rgba(168, 85, 247, 0.22)', radiusMult: 1.08, uvReveal: true },
    gold:      { id: 'gold',      ring: '#fde047', tint: 'rgba(251, 191, 36, 0.20)', radiusMult: 1.25, uvReveal: true }
  };
  return map[skinId] || map.oxidada;
}

function getShopSkinPalette(skinId) {
  const map = {
    garage:    { bg: '#171c2e', floor: '#261910', panel: '#1e2436', counterTop: '#b45309', counterBody: '#78350f', accent: '#facc15', appBg: '#110f1d', appInner: '#1f1638', vipBg: '#0f1320' },
    cyberpunk: { bg: '#0b1024', floor: '#13162d', panel: '#121b38', counterTop: '#22d3ee', counterBody: '#1e1b4b', accent: '#f472b6', appBg: '#090d1f', appInner: '#17163b', vipBg: '#080e24' },
    gallery:   { bg: '#201916', floor: '#3b2416', panel: '#2b211c', counterTop: '#e2e8f0', counterBody: '#475569', accent: '#fbbf24', appBg: '#1c1512', appInner: '#2e221b', vipBg: '#18110e' },
    vault:     { bg: '#0c1618', floor: '#132226', panel: '#16292e', counterTop: '#10b981', counterBody: '#1e293b', accent: '#34d399', appBg: '#091416', appInner: '#0f2529', vipBg: '#071214' }
  };
  return map[skinId] || map.garage;
}

/* ============================================================================
   1. ESCENA VIVA DE LOBBY / INICIO HQ (DESDE EL SEGUNDO 1)
   ============================================================================ */
function drawLobbyScene(cv, time, eraId = 0) {
  if (!cv) return;
  const c = cv.getContext('2d');
  setPixelMode(c);
  const W = cv.width, H = cv.height;
  c.clearRect(0, 0, W, H);

  // Cielo y fondo urbano según Era
  const skies = [
    { top: '#0f172a', bot: '#1e293b', hill: '#141a29', road: '#191d2b' },
    { top: '#090d22', bot: '#1e1b4b', hill: '#121232', road: '#15192e' },
    { top: '#1c140d', bot: '#362312', hill: '#24180d', road: '#1e1610' },
    { top: '#09071a', bot: '#1f1035', hill: '#120a24', road: '#141128' }
  ];
  const sk = skies[eraId % skies.length];
  px(c, 0, 0, W, H * 0.52, sk.top);
  px(c, 0, H * 0.32, W, H * 0.25, sk.bot);

  // Edificios al fondo
  for (let i = 0; i < 14; i++) {
    const bw = 28 + (i % 3) * 14;
    const bh = 32 + ((i * 19) % 44);
    const bx = i * 44 - 10;
    const by = H * 0.55 - bh;
    px(c, bx, by, bw, bh, sk.hill);
    if (i % 2 === 0) {
      px(c, bx + 6, by + 8, 5, 5, eraId === 1 ? '#22d3ee' : '#facc15');
      px(c, bx + 16, by + 16, 5, 5, eraId === 1 ? '#f472b6' : '#fde68a');
    }
  }

  // Carretera y furgonetas pasando en vivo
  px(c, 0, H * 0.54, W, H * 0.22, sk.road);
  px(c, 0, H * 0.64, W, 2, '#475569');
  for (let d = 0; d < W; d += 36) px(c, d, H * 0.64, 16, 2, '#facc15');

  const drawVan = (vx, vy, bodyCol, dir = 1) => {
    px(c, vx - 24, vy - 18, 48, 18, '#000');
    px(c, vx - 22, vy - 16, 44, 14, bodyCol);
    const cabX = dir > 0 ? vx + 6 : vx - 20;
    px(c, cabX, vy - 13, 14, 7, '#38bdf8');
    // Ruedas
    px(c, vx - 16, vy - 3, 8, 6, '#000');
    px(c, vx + 8, vy - 3, 8, 6, '#000');
    px(c, vx - 14, vy - 2, 4, 4, '#94a3b8');
    px(c, vx + 10, vy - 2, 4, 4, '#94a3b8');
    // Faros
    const lightX = dir > 0 ? vx + 22 : vx - 26;
    px(c, lightX, vy - 8, 4, 4, '#fef08a');
  };

  const van1X = ((time * 58) % (W + 120)) - 60;
  const van2X = W + 60 - ((time * 40 + 180) % (W + 120));
  drawVan(van1X, H * 0.62, '#dc2626', 1);
  drawVan(van2X, H * 0.68, '#2563eb', -1);

  // Acera y fachada del almacén principal
  px(c, 0, H * 0.72, W, H * 0.28, '#1e2436');
  px(c, 0, H * 0.72, W, 3, '#000');

  // Nave abierta con persiana entreabierta al centro-izquierda
  const bayX = Math.round(W * 0.08);
  const bayW = Math.round(W * 0.40);
  const bayY = Math.round(H * 0.16);
  const bayH = Math.round(H * 0.64);

  // Marco de hormigón
  px(c, bayX - 10, bayY - 10, bayW + 20, bayH + 10, '#000');
  px(c, bayX - 6, bayY - 6, bayW + 12, bayH + 6, '#334155');
  // Interior oscuro del trastero
  px(c, bayX, bayY, bayW, bayH, '#090c16');
  // Cajas / reliquias asomando dentro
  drawPalletPx(c, bayX + bayW * 0.34, bayY + bayH * 0.80, 74, 24);
  drawMysteryBoxPx(c, bayX + bayW * 0.65, bayY + bayH * 0.74, 34, time, '#facc15');
  drawItemIllustration(c, 'trophy', bayX + bayW * 0.33, bayY + bayH * 0.68, 28, time, '#38bdf8', false);

  // Persiana metalizada entreabierta (sube y baja suavemente)
  const shutterDrop = Math.round(bayH * (0.44 + Math.sin(time * 0.7) * 0.04));
  px(c, bayX, bayY, bayW, shutterDrop, '#475569');
  for (let sy = bayY + 6; sy < bayY + shutterDrop - 6; sy += 9) {
    px(c, bayX, sy, bayW, 2, '#1e293b');
  }
  px(c, bayX, bayY + shutterDrop - 6, bayW, 6, '#facc15');
  px(c, bayX, bayY + shutterDrop - 2, bayW, 2, '#000');

  // Haces de luz pixelados saliendo bajo la persiana + motas de polvo flotando
  c.save();
  c.fillStyle = 'rgba(250, 204, 21, 0.13)';
  c.beginPath();
  c.moveTo(bayX + 6, bayY + shutterDrop);
  c.lineTo(bayX + bayW - 6, bayY + shutterDrop);
  c.lineTo(bayX + bayW + 42, H * 0.96);
  c.lineTo(bayX - 24, H * 0.96);
  c.closePath();
  c.fill();
  c.restore();

  for (let m = 0; m < 18; m++) {
    const mx = bayX + ((m * 37 + time * 14 * (m % 2 ? 1 : -0.6)) % (bayW + 20));
    const my = bayY + shutterDrop + ((m * 23 + Math.sin(time * 1.4 + m) * 14 + time * 8) % (bayH - shutterDrop));
    const alpha = 0.25 + 0.45 * Math.abs(Math.sin(time * 2 + m));
    px(c, mx, my, m % 3 === 0 ? 3 : 2, m % 3 === 0 ? 3 : 2, `rgba(254, 240, 138, ${alpha.toFixed(2)})`);
  }

  // Cartel luminoso del almacén
  px(c, bayX + 12, bayY - 22, bayW - 24, 18, '#000');
  px(c, bayX + 14, bayY - 20, bayW - 28, 14, '#713f12');
  c.fillStyle = '#facc15';
  c.font = 'bold 11px Silkscreen, Courier New, monospace';
  c.textAlign = 'center';
  c.fillText('LOTE FRESCO #104', bayX + bayW / 2, bayY - 9);

  // Subastador calentando voz junto al almacén
  const aucX = Math.round(W * 0.56);
  const aucY = Math.round(H * 0.87);
  const aucBob = Math.round(Math.sin(time * 4.5) * 1.5);
  drawPixelPerson(c, aucX, aucY, '#1e293b', '#0f172a', '#fed7aa', aucBob, false);
  px(c, aucX - 16, aucY - 20, 32, 20, '#000');
  px(c, aucX - 14, aucY - 18, 28, 16, '#78350f');
  px(c, aucX + 8, aucY - 30 + aucBob, 8, 8, '#facc15'); // martillo en mano

  // Bocadillo dinámico del subastador
  const aucLines = ['"¡Pasen y vean!"', '"¡Lotes recién llegados!"', '"¡Ojo a las Cajas ?!"'];
  const aucLine = aucLines[Math.floor(time / 2.6) % aucLines.length];
  c.font = '700 12px "Space Grotesk", sans-serif';
  const bw = Math.max(132, Math.ceil(c.measureText(aucLine).width + 22));
  const bx = Math.max(8, Math.min(W - bw - 8, Math.round(aucX - bw / 2)));
  const by = aucY - 70 + aucBob;
  px(c, bx, by, bw, 22, '#000');
  px(c, bx + 2, by + 2, bw - 4, 18, '#f8fafc');
  c.fillStyle = '#090b12';
  c.textAlign = 'center';
  c.fillText(aucLine, bx + bw / 2, by + 15);

  // 3 Rivales murmurando en grupo a la derecha
  const rivals = [
    { x: W * 0.74, shirt: '#0284c7', hair: '#451a03', msg: '"¿Trae oro?"' },
    { x: W * 0.83, shirt: '#db2777', hair: '#0f172a', msg: '"Pujo fuerte..."' },
    { x: W * 0.91, shirt: '#7e22ce', hair: '#94a3b8', msg: '"Mmm..."' }
  ];
  rivals.forEach((rv, i) => {
    const rx = Math.round(rv.x);
    const ry = Math.round(H * 0.89);
    const rb = Math.round(Math.sin(time * 3.2 + i * 1.4) * 1.5);
    drawPixelPerson(c, rx, ry, rv.shirt, rv.hair, '#fde68a', rb, false);
    if (Math.floor(time / 1.8 + i) % 3 === 0) {
      c.font = 'bold 10px Space Grotesk, sans-serif';
      const mw = c.measureText(rv.msg).width + 10;
      px(c, rx - mw / 2, ry - 58 + rb, mw, 16, '#000');
      px(c, rx - mw / 2 + 2, ry - 56 + rb, mw - 4, 12, '#fef3c7');
      c.fillStyle = '#090b12';
      c.textAlign = 'center';
      c.fillText(rv.msg, rx, ry - 46 + rb);
    }
  });
}

/* ============================================================================
   2. FONDOS INTERIORES 2.5D EN PIXEL ART (10 UBICACIONES)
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
    drawPalletPx(c, W * 0.34, H * 0.65, 96, 34);
    drawPalletPx(c, W * 0.68, H * 0.62, 90, 30);
    const sw = Math.round(Math.sin(time * 1.8) * 14);
    px(c, W / 2 - 1, 0, 2, box.by1 * 0.85, '#64748b');
    px(c, W / 2 + sw - 5, box.by1 * 0.85 - 4, 10, 8, '#facc15');
    c.fillStyle = 'rgba(250, 204, 21, 0.14)';
    c.beginPath(); c.moveTo(W / 2 + sw, box.by1 * 0.85); c.lineTo(W * 0.18 + sw, H * 0.8); c.lineTo(W * 0.82 + sw, H * 0.8); c.closePath(); c.fill();
  } else if (locId === 1) {
    drawPalletPx(c, W * 0.5, H * 0.66, 126, 38);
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
    drawPalletPx(c, W * 0.35, H * 0.65, 96, 34);
    drawPalletPx(c, W * 0.66, H * 0.65, 96, 34);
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
   3. DESTELLOS GUÍA, AVISO UV DE FALSIFICACIÓN, CAJAS ?, JACKPOTS Y 48 PRODUCTOS
   ============================================================================ */
function drawHiddenGlintPx(c, x, y, time, id) {
  const cycle = ((time * 0.5) + id * 0.37) % 1;
  if (cycle > 0.28) return;
  const alpha = Math.sin((cycle / 0.28) * Math.PI);
  c.save();
  c.globalAlpha = Math.max(0, Math.min(1, alpha * 0.95));
  const gx = Math.round(x);
  const gy = Math.round(y - 6);
  px(c, gx - 2, gy - 10, 4, 20, '#fef08a');
  px(c, gx - 10, gy - 2, 20, 4, '#fef08a');
  px(c, gx - 3, gy - 3, 6, 6, '#ffffff');
  c.restore();
}

function drawFakeCluePx(c, x, y, time) {
  if (Math.sin(time * 11) < -0.3) return;
  c.save();
  const rx = Math.round(x + Math.sin(time * 16) * 4);
  px(c, rx - 14, y - 18, 28, 3, '#e879f9');
  px(c, rx - 10, y + 6, 20, 3, '#ef4444');
  c.restore();
}

function drawMysteryBoxPx(c, x, y, s = 51, time = 0, glowColor = null) {
  setPixelMode(c);
  c.save();
  c.translate(Math.round(x), Math.round(y));
  const u = Math.max(1.7, s / 14);

  px(c, -11 * u, 6.5 * u, 22 * u, 3.5 * u, 'rgba(0,0,0,0.58)');
  px(c, -8 * u, 5.5 * u, 16 * u, 5 * u, 'rgba(0,0,0,0.42)');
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
  const u = Math.max(1.7, s / 14);
  for (let i = 0; i < 4; i++) {
    const ang = time * 2.8 + i * 1.57;
    const gx = Math.round(x + Math.cos(ang) * 14 * u);
    const gy = Math.round(y + Math.sin(ang) * 10 * u - 4 * u);
    const sz = Math.sin(time * 8 + i) > 0 ? 6 : 4;
    px(c, gx - sz / 2, gy - sz / 2, sz, sz, i % 2 === 0 ? '#facc15' : '#fff');
  }
  c.restore();
}

function drawItemIllustration(c, key, x, y, s = 51, time = 0, glowColor = null, withFloorShadow = false) {
  setPixelMode(c);
  c.save();
  c.translate(Math.round(x), Math.round(y));
  const u = Math.max(1.3, s / 14);

  if (withFloorShadow) {
    px(c, -11 * u, 6.5 * u, 22 * u, 3 * u, 'rgba(0,0,0,0.55)');
    px(c, -8 * u, 5.5 * u, 16 * u, 4.8 * u, 'rgba(0,0,0,0.4)');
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
  const u = sc * 1.85;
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
  c.font = 'bold 13px Silkscreen, Courier New, monospace';
  c.textAlign = 'center';
  c.fillText('CAJA FUERTE', 0, -18 * u);
  c.restore();
}

/* ============================================================================
   4. RETRATO ANIMADO MULTI-PERSONAJE (96x96) + JEFES ÚNICOS 1v1 EN SALA
   ============================================================================ */
function drawPortrait(cv, time, characterId = 'marcos', avatarSkin = 'classic') {
  if (!cv) return;
  const c = cv.getContext('2d');
  setPixelMode(c);
  const W = cv.width || 96;
  const H = cv.height || 96;
  const s = W / 96;
  c.clearRect(0, 0, W, H);

  if (characterId && characterId !== 'marcos') {
    const bossThemes = {
      vito:    { bg: '#261313', inner: '#3f1d1d', suit: '#1e1b18', tie: '#dc2626', skin: '#e7c6a5', hat: '#111827', hatBand: '#facc15' },
      buitre:  { bg: '#161b22', inner: '#21262d', suit: '#111827', tie: '#f97316', skin: '#f3d2b3', hat: '#374151', hatBand: '#fb923c' },
      sonia:   { bg: '#2b0f26', inner: '#4a154b', suit: '#991b1b', tie: '#fde047', skin: '#fed7aa', hat: '#451a03', hatBand: '#38bdf8' },
      roldan:  { bg: '#0c1e33', inner: '#123154', suit: '#1e3a8a', tie: '#facc15', skin: '#eab892', hat: '#f8fafc', hatBand: '#facc15' },
      condesa: { bg: '#25103a', inner: '#3b0764', suit: '#6d28d9', tie: '#facc15', skin: '#ffedd5', hat: '#581c87', hatBand: '#facc15' }
    };
    const bt = bossThemes[characterId] || bossThemes.vito;
    px(c, 0, 0, W, H, bt.bg);
    px(c, 6 * s, 6 * s, 84 * s, 84 * s, bt.inner);
    const bob = Math.round(Math.sin(time * 3.6) * 2 * s);

    // Traje / torso
    px(c, 15 * s, 66 * s + bob, 66 * s, 30 * s, '#000');
    px(c, 19 * s, 70 * s + bob, 58 * s, 26 * s, bt.suit);
    px(c, 42 * s, 70 * s + bob, 12 * s, 26 * s, bt.tie);
    if (characterId === 'roldan') {
      px(c, 20 * s, 70 * s + bob, 12 * s, 5 * s, '#facc15');
      px(c, 64 * s, 70 * s + bob, 12 * s, 5 * s, '#facc15');
    } else if (characterId === 'condesa') {
      px(c, 36 * s, 74 * s + bob, 24 * s, 5 * s, '#38bdf8');
    }

    // Cabeza
    px(c, 26 * s, 26 * s + bob, 44 * s, 42 * s, '#000');
    px(c, 30 * s, 30 * s + bob, 36 * s, 34 * s, bt.skin);

    if (characterId === 'vito') {
      // Fedora + bigote + puro
      px(c, 22 * s, 14 * s + bob, 52 * s, 14 * s, '#000');
      px(c, 26 * s, 17 * s + bob, 44 * s, 10 * s, bt.hat);
      px(c, 16 * s, 25 * s + bob, 64 * s, 5 * s, '#000');
      px(c, 28 * s, 22 * s + bob, 40 * s, 3 * s, bt.hatBand);
      px(c, 36 * s, 49 * s + bob, 24 * s, 4 * s, '#334155');
      px(c, 58 * s, 53 * s + bob, 14 * s, 4 * s, '#78350f');
      px(c, 70 * s, 53 * s + bob, 3 * s, 4 * s, '#ef4444');
    } else if (characterId === 'buitre') {
      // Pelo picudo y gafas ámbar
      px(c, 26 * s, 18 * s + bob, 44 * s, 12 * s, '#1f2937');
      px(c, 32 * s, 38 * s + bob, 13 * s, 7 * s, '#000');
      px(c, 51 * s, 38 * s + bob, 13 * s, 7 * s, '#000');
      px(c, 34 * s, 39 * s + bob, 9 * s, 5 * s, '#f97316');
      px(c, 53 * s, 39 * s + bob, 9 * s, 5 * s, '#f97316');
    } else if (characterId === 'sonia') {
      // Melena oscura y monóculo-lupa dorado
      px(c, 24 * s, 20 * s + bob, 48 * s, 14 * s, '#451a03');
      px(c, 24 * s, 32 * s + bob, 8 * s, 26 * s, '#451a03');
      px(c, 64 * s, 32 * s + bob, 8 * s, 26 * s, '#451a03');
      px(c, 50 * s, 36 * s + bob, 14 * s, 12 * s, '#facc15');
      px(c, 52 * s, 38 * s + bob, 10 * s, 8 * s, '#38bdf8');
    } else if (characterId === 'roldan') {
      // Gorra de capitán y barba
      px(c, 22 * s, 12 * s + bob, 52 * s, 16 * s, '#000');
      px(c, 25 * s, 15 * s + bob, 46 * s, 11 * s, '#f8fafc');
      px(c, 20 * s, 25 * s + bob, 56 * s, 5 * s, '#0f172a');
      px(c, 44 * s, 17 * s + bob, 8 * s, 6 * s, '#facc15');
      px(c, 30 * s, 50 * s + bob, 36 * s, 14 * s, '#334155');
    } else if (characterId === 'condesa') {
      // Tiara imperial y cabello recogido
      px(c, 26 * s, 18 * s + bob, 44 * s, 14 * s, '#1e1b4b');
      px(c, 34 * s, 9 * s + bob, 28 * s, 10 * s, '#facc15');
      px(c, 45 * s, 6 * s + bob, 6 * s, 6 * s, '#38bdf8');
      px(c, 36 * s, 53 * s + bob, 24 * s, 4 * s, '#be123c');
    }

    // Ojos si no lleva gafas cerradas
    if (characterId !== 'buitre') {
      px(c, 36 * s, 39 * s + bob, 8 * s, 7 * s, '#fff');
      px(c, 39 * s, 41 * s + bob, 4 * s, 4 * s, '#000');
      if (characterId !== 'sonia') {
        px(c, 52 * s, 39 * s + bob, 8 * s, 7 * s, '#fff');
        px(c, 55 * s, 41 * s + bob, 4 * s, 4 * s, '#000');
      }
    }
    // Boca animada
    const mouthOpen = Math.sin(time * 12) > 0.1;
    px(c, 41 * s, 54 * s + bob, 14 * s, mouthOpen ? 5 * s : 3 * s, '#000');
    if (mouthOpen) px(c, 43 * s, 55 * s + bob, 10 * s, 3 * s, '#f87171');
    return;
  }

  const skins = {
    classic:     { bg: '#1e293b', inner: '#283548', jacket: '#2563eb', shirt: '#facc15', cap: '#dc2626', brim: '#facc15', badge: '#f8fafc', shades: false },
    tactical:    { bg: '#090f1d', inner: '#0f1e36', jacket: '#0f172a', shirt: '#22d3ee', cap: '#1e293b', brim: '#38bdf8', badge: '#10b981', shades: true },
    tycoon:      { bg: '#211809', inner: '#33240d', jacket: '#18181b', shirt: '#facc15', cap: '#78350f', brim: '#fde047', badge: '#facc15', shades: true },
    founder_pvp: { bg: '#260b3d', inner: '#3b0764', jacket: '#6d28d9', shirt: '#facc15', cap: '#a855f7', brim: '#fde047', badge: '#22d3ee', shades: true }
  };
  const sk = skins[avatarSkin] || skins.classic;

  px(c, 0, 0, W, H, sk.bg);
  px(c, 6 * s, 6 * s, 84 * s, 84 * s, sk.inner);

  const bob = Math.round(Math.sin(time * 4) * 2 * s);

  px(c, 15 * s, 66 * s + bob, 66 * s, 30 * s, '#000');
  px(c, 19 * s, 70 * s + bob, 58 * s, 26 * s, sk.jacket);
  px(c, 40 * s, 70 * s + bob, 16 * s, 26 * s, sk.shirt);

  px(c, 26 * s, 24 * s + bob, 44 * s, 44 * s, '#000');
  px(c, 22 * s, 40 * s + bob, 6 * s, 12 * s, '#eab308');
  px(c, 68 * s, 40 * s + bob, 6 * s, 12 * s, '#eab308');
  px(c, 30 * s, 28 * s + bob, 36 * s, 36 * s, '#fed7aa');

  // Gorra / Sombrero según skin
  px(c, 22 * s, 12 * s + bob, 52 * s, 18 * s, '#000');
  px(c, 26 * s, 16 * s + bob, 44 * s, 12 * s, sk.cap);
  px(c, 22 * s, 24 * s + bob, 56 * s, 6 * s, sk.brim);
  px(c, 42 * s, 18 * s + bob, 12 * s, 6 * s, sk.badge);

  if (avatarSkin === 'founder_pvp') {
    px(c, 32 * s, 7 * s + bob, 6 * s, 7 * s, '#facc15');
    px(c, 45 * s, 5 * s + bob, 6 * s, 9 * s, '#facc15');
    px(c, 58 * s, 7 * s + bob, 6 * s, 7 * s, '#facc15');
  }

  const blink = (time % 3.2) > 3.05;
  if (sk.shades) {
    px(c, 34 * s, 38 * s + bob, 12 * s, 7 * s, '#000');
    px(c, 50 * s, 38 * s + bob, 12 * s, 7 * s, '#000');
    px(c, 46 * s, 40 * s + bob, 4 * s, 2 * s, '#facc15');
    px(c, 36 * s, 39 * s + bob, 4 * s, 2 * s, avatarSkin === 'founder_pvp' ? '#22d3ee' : '#fde047');
    px(c, 52 * s, 39 * s + bob, 4 * s, 2 * s, avatarSkin === 'founder_pvp' ? '#22d3ee' : '#fde047');
  } else if (blink) {
    px(c, 36 * s, 42 * s + bob, 8 * s, 2 * s, '#000');
    px(c, 52 * s, 42 * s + bob, 8 * s, 2 * s, '#000');
  } else {
    px(c, 36 * s, 38 * s + bob, 8 * s, 8 * s, '#fff');
    px(c, 52 * s, 38 * s + bob, 8 * s, 8 * s, '#fff');
    px(c, 39 * s, 40 * s + bob, 4 * s, 5 * s, '#0f172a');
    px(c, 55 * s, 40 * s + bob, 4 * s, 5 * s, '#0f172a');
  }

  const mouthOpen = Math.sin(time * 14) > 0;
  if (mouthOpen) {
    px(c, 40 * s, 52 * s + bob, 16 * s, 6 * s, '#000');
    px(c, 42 * s, 53 * s + bob, 12 * s, 4 * s, '#f87171');
  } else {
    px(c, 40 * s, 54 * s + bob, 16 * s, 3 * s, '#000');
  }
}

function drawMarcosPortrait(cv, time, avatarSkin = 'classic') {
  drawPortrait(cv, time, 'marcos', avatarSkin);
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

function drawBossSpritePx(c, x, y, bossId, time, isLeading, animY = 0, frozen = false) {
  const pulse = 0.55 + Math.sin(time * 6) * 0.35;
  c.save();
  // Aura dorada de jefe 1v1
  c.strokeStyle = frozen ? '#38bdf8' : `rgba(250, 204, 21, ${pulse})`;
  c.lineWidth = 3;
  c.strokeRect(x - 22, y - 58 + animY, 44, 58);
  px(c, x - 18, y - 2, 36, 6, 'rgba(0,0,0,0.65)');

  const styles = {
    vito:    { coat: '#1e1b18', tie: '#dc2626', skin: '#e7c6a5', hair: '#111827', hat: 'fedora' },
    buitre:  { coat: '#111827', tie: '#f97316', skin: '#f3d2b3', hair: '#374151', hat: 'shades' },
    sonia:   { coat: '#991b1b', tie: '#fde047', skin: '#fed7aa', hair: '#451a03', hat: 'loupe' },
    roldan:  { coat: '#1e3a8a', tie: '#facc15', skin: '#eab892', hair: '#334155', hat: 'captain' },
    condesa: { coat: '#6d28d9', tie: '#38bdf8', skin: '#ffedd5', hair: '#1e1b4b', hat: 'tiara' }
  };
  const st = styles[bossId] || styles.vito;
  const coat = frozen ? '#0284c7' : st.coat;

  // Cuerpo más imponente (escala Jefe)
  px(c, x - 14, y - 34 + animY, 28, 30, '#000');
  px(c, x - 12, y - 32 + animY, 24, 26, coat);
  px(c, x - 3, y - 32 + animY, 6, 20, st.tie);

  // Cabeza
  px(c, x - 10, y - 52 + animY, 20, 19, '#000');
  px(c, x - 8, y - 50 + animY, 16, 15, frozen ? '#bae6fd' : st.skin);
  px(c, x - 9, y - 53 + animY, 18, 6, st.hair);

  // Rasgos únicos del Jefe
  if (st.hat === 'fedora') {
    px(c, x - 14, y - 53 + animY, 28, 4, '#000');
    px(c, x - 10, y - 59 + animY, 20, 6, '#111827');
    px(c, x - 9, y - 55 + animY, 18, 2, '#facc15');
    px(c, x + 6, y - 40 + animY, 7, 2, '#78350f');
    px(c, x + 12, y - 40 + animY, 2, 2, '#ef4444');
  } else if (st.hat === 'shades') {
    px(c, x - 7, y - 45 + animY, 6, 4, '#f97316');
    px(c, x + 1, y - 45 + animY, 6, 4, '#f97316');
  } else if (st.hat === 'loupe') {
    px(c, x + 1, y - 46 + animY, 7, 6, '#facc15');
    px(c, x + 2, y - 45 + animY, 5, 4, '#38bdf8');
  } else if (st.hat === 'captain') {
    px(c, x - 11, y - 59 + animY, 22, 6, '#f8fafc');
    px(c, x - 12, y - 54 + animY, 24, 3, '#0f172a');
    px(c, x - 2, y - 58 + animY, 4, 3, '#facc15');
    px(c, x - 12, y - 32 + animY, 5, 3, '#facc15');
    px(c, x + 7, y - 32 + animY, 5, 3, '#facc15');
  } else if (st.hat === 'tiara') {
    px(c, x - 8, y - 58 + animY, 16, 5, '#facc15');
    px(c, x - 2, y - 61 + animY, 4, 4, '#38bdf8');
  }
  if (st.hat !== 'shades') {
    px(c, x - 4, y - 44 + animY, 2, 2, '#000');
    px(c, x + 3, y - 44 + animY, 2, 2, '#000');
  }

  // Etiqueta Jefe
  px(c, x - 34, y - 78 + animY, 68, 15, '#111827');
  c.strokeStyle = '#facc15'; c.lineWidth = 2; c.strokeRect(x - 34, y - 78 + animY, 68, 15);
  c.fillStyle = '#facc15'; c.font = 'bold 11px Silkscreen, Courier New, monospace'; c.textAlign = 'center';
  c.fillText('👑 JEFE', x, y - 67 + animY);

  if (isLeading) {
    px(c, x - 28, y - 97 + animY, 56, 17, '#ef4444');
    c.strokeStyle = '#000'; c.lineWidth = 2; c.strokeRect(x - 28, y - 97 + animY, 56, 17);
    c.fillStyle = '#fff'; c.fillText('¡MÍO!', x, y - 85 + animY);
  }
  c.restore();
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

  if (auc.isBossDuel && auc.rivals.length > 0) {
    const boss = auc.rivals[0];
    const bx = Math.round(W * 0.62);
    const isLeading = auc.leader === boss.idx;
    const frozen = auc.sabotageTimer > 0 && !boss.out;
    const idleBob = boss.out ? 0 : Math.round(Math.sin(time * 3.5) * 2);
    drawBossSpritePx(c, bx, baseY, auc.bossId || boss.bossId || 'vito', time, isLeading, idleBob, frozen);
    return;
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

    const rShirt = r.isBoss ? '#991b1b' : (frozen ? '#38bdf8' : shirts[idx % 4]);
    drawPixelPerson(c, rx + shakeX, ry, rShirt, hairs[idx % 4], frozen ? '#bae6fd' : '#fde68a', idleBob, auc.phase === 'inspect');
    if (r.isBoss && !r.out) px(c, rx + shakeX - 6, ry - 45 + idleBob, 12, 4, '#facc15');
    if (auc.phase === 'inspect' && !r.out) px(c, rx + 8, ry - 22 + idleBob, 7, 9, '#f8fafc');

    if ((isLeading || (r.bidAnim && time - r.bidAnim < 1.1)) && !r.out) {
      px(c, rx - 14, ry - 44, 4, 20, rShirt);
      px(c, rx - 22, ry - 60, 18, 18, '#000');
      px(c, rx - 20, ry - 58, 14, 14, '#facc15');
      c.fillStyle = '#000'; c.font = 'bold 13px Silkscreen, Courier New, monospace'; c.textAlign = 'center';
      c.fillText(`${idx + 1}`, rx - 13, ry - 47);

      if (isLeading) {
        px(c, rx - 26, ry - 82, 52, 18, '#ef4444');
        c.strokeStyle = '#000'; c.lineWidth = 2; c.strokeRect(rx - 26, ry - 82, 52, 18);
        c.fillStyle = '#fff'; c.fillText('¡MÍO!', rx, ry - 69);
      }
    }
    c.restore();
  });
}

/* ============================================================================
   5. ESCENAS PIXEL ART INTERACTIVAS DE LA TIENDA (CON SKINS DE TIENDA)
   ============================================================================ */
function drawShopCounterScene(cv, item, client, time, hired = false, shopSkin = 'garage') {
  if (!cv) return;
  const c = cv.getContext('2d');
  setPixelMode(c);
  const W = cv.width, H = cv.height;
  const pal = getShopSkinPalette(shopSkin);
  c.clearRect(0, 0, W, H);
  px(c, 0, 0, W, H, pal.bg);
  px(c, 0, H - 56, W, 56, pal.floor);
  px(c, 0, H - 58, W, 4, '#000');

  if (shopSkin === 'cyberpunk') {
    px(c, 16, 12, W - 32, 3, '#22d3ee');
    px(c, 30, 22, 80, 18, '#312e81');
  } else if (shopSkin === 'gallery') {
    px(c, 42, 14, 48, 36, '#78350f'); px(c, 46, 18, 40, 28, '#38bdf8');
    px(c, W - 92, 14, 48, 36, '#78350f'); px(c, W - 88, 18, 40, 28, '#facc15');
  } else if (shopSkin === 'vault') {
    c.strokeStyle = '#10b981'; c.lineWidth = 2; c.strokeRect(18, 12, W - 36, H - 76);
  }

  if (hired) {
    const eb = Math.round(Math.sin(time * 4) * 1.5);
    drawPixelPerson(c, W * 0.16, H - 44, '#047857', '#1e293b', '#fed7aa', eb, false);
  }
  px(c, 16, H - 44, W - 32, 36, '#000');
  px(c, 20, H - 40, W - 40, 28, pal.counterBody);
  px(c, 16, H - 44, W - 32, 8, pal.counterTop);

  if (client) {
    const bob = Math.round(Math.sin(time * 3) * 2);
    const moodCol = client.patience > 60 ? '#10b981' : (client.patience > 30 ? '#facc15' : '#ef4444');
    const shirtMap = { anxious: '#a855f7', reseller: '#64748b', tourist: '#38bdf8', inspector: '#dc2626', millionaire: '#eab308' };
    drawPixelPerson(c, W * 0.74, H - 44, shirtMap[client.archetypeId] || '#db2777', '#1e293b', '#fed7aa', bob, false);
    px(c, W * 0.74 - 16, H - 98 + bob, 32, 18, moodCol);
    c.fillStyle = '#000'; c.font = 'bold 14px sans-serif'; c.textAlign = 'center';
    c.fillText(client.patience > 60 ? '😄' : (client.patience > 30 ? '😐' : '😤'), W * 0.74, H - 84 + bob);
  }
  if (item) drawItemIllustration(c, item.key, W * 0.42, H - 54, 42, time, pal.accent, false);
}

function drawShopRepairScene(cv, item, task, ptr, time, hired = false, shopSkin = 'garage') {
  if (!cv) return;
  const c = cv.getContext('2d');
  setPixelMode(c);
  const W = cv.width, H = cv.height;
  const pal = getShopSkinPalette(shopSkin);
  c.clearRect(0, 0, W, H);
  px(c, 0, 0, W, H, pal.bg);
  px(c, 14, 14, W - 28, H - 28, pal.panel);
  c.strokeStyle = '#000'; c.lineWidth = 3; c.strokeRect(14, 14, W - 28, H - 28);
  if (hired) {
    const eb = Math.round(Math.sin(time * 5) * 2);
    drawPixelPerson(c, 48, H - 20, '#0284c7', '#451a03', '#fed7aa', eb, false);
  }

  if (!item) {
    c.fillStyle = '#cbd5e1'; c.font = 'bold 14px Silkscreen, Courier New, monospace'; c.textAlign = 'center';
    c.fillText('SELECCIONA UNA PIEZA DAÑADA', W / 2, H / 2);
    return;
  }

  drawItemIllustration(c, item.key, W / 2, H / 2, 64, time, null, true);

  if (task && task.spots) {
    task.spots.forEach(sp => {
      if (sp.cleaned) return;
      px(c, sp.x - 13, sp.y - 11, 26, 22, '#5c4033');
      px(c, sp.x - 9, sp.y - 13, 18, 26, '#3e2723');
      px(c, sp.x - 5, sp.y - 5, 7, 7, '#8d6e63');
    });
  }
  if (task && task.parts) {
    task.parts.forEach(pt => {
      if (pt.fixed) return;
      const blink = Math.sin(time * 10) > 0;
      px(c, pt.x - 14, pt.y - 14, 28, 28, '#000');
      px(c, pt.x - 12, pt.y - 12, 24, 24, blink ? '#ef4444' : '#f97316');
      px(c, pt.x - 5, pt.y - 5, 10, 10, '#facc15');
    });
  }
  if (ptr && ptr.active) {
    px(c, ptr.x - 14, ptr.y - 10, 28, 20, '#000');
    px(c, ptr.x - 12, ptr.y - 8, 24, 16, '#fde047');
    px(c, ptr.x - 12, ptr.y + 3, 24, 5, '#10b981');
  }
}

function drawShopAppraiseScene(cv, item, task, ptr, time, hired = false, shopSkin = 'garage') {
  if (!cv) return;
  const c = cv.getContext('2d');
  setPixelMode(c);
  const W = cv.width, H = cv.height;
  const pal = getShopSkinPalette(shopSkin);
  c.clearRect(0, 0, W, H);
  px(c, 0, 0, W, H, pal.appBg);
  px(c, 16, 16, W - 32, H - 32, pal.appInner);
  c.strokeStyle = pal.accent; c.lineWidth = 2; c.strokeRect(16, 16, W - 32, H - 32);
  if (hired) {
    const eb = Math.round(Math.sin(time * 3.5) * 1.5);
    drawPixelPerson(c, 48, H - 22, '#7e22ce', '#0f172a', '#fed7aa', eb, false);
  }

  if (!item) {
    c.fillStyle = '#cbd5e1'; c.font = 'bold 14px Silkscreen, Courier New, monospace'; c.textAlign = 'center';
    c.fillText('SELECCIONA PIEZA SIN TASAR', W / 2, H / 2);
    return;
  }

  drawItemIllustration(c, item.key, W / 2, H / 2, 64, time, null, true);

  if (task && task.seals) {
    task.seals.forEach(sl => {
      const underLens = ptr && ptr.active && Math.hypot(sl.x - ptr.x, sl.y - ptr.y) < 42;
      if (sl.found || underLens) {
        const isFakeClue = item.isFake && sl.isBad;
        px(c, sl.x - 12, sl.y - 12, 24, 24, '#000');
        px(c, sl.x - 10, sl.y - 10, 20, 20, sl.found ? (isFakeClue ? '#ef4444' : '#10b981') : '#facc15');
        c.fillStyle = '#000'; c.font = 'bold 14px sans-serif'; c.textAlign = 'center';
        c.fillText(sl.found && isFakeClue ? '✕' : '★', sl.x, sl.y + 5);
      }
    });
  }

  if (ptr && ptr.active) {
    c.strokeStyle = '#38bdf8'; c.lineWidth = 4;
    c.beginPath(); c.arc(ptr.x, ptr.y, 34, 0, Math.PI * 2); c.stroke();
    c.fillStyle = 'rgba(56, 189, 248, 0.14)'; c.fill();
    px(c, ptr.x + 22, ptr.y + 22, 16, 7, '#b45309');
  }
}

function drawShopRentalScene(cv, rentedItems, hired, time, shopSkin = 'garage') {
  if (!cv) return;
  const c = cv.getContext('2d');
  setPixelMode(c);
  const W = cv.width, H = cv.height;
  const pal = getShopSkinPalette(shopSkin);
  c.clearRect(0, 0, W, H);
  px(c, 0, 0, W, H, pal.vipBg);

  if (!hired) {
    px(c, 20, 28, W - 40, H - 56, pal.panel);
    c.strokeStyle = pal.accent; c.lineWidth = 3; c.strokeRect(20, 28, W - 40, H - 56);
    c.fillStyle = '#facc15'; c.font = 'bold 14px Silkscreen, Courier New, monospace'; c.textAlign = 'center';
    c.fillText('🔒 GESTOR REQUERIDO', W / 2, H / 2 - 8);
    c.fillStyle = '#cbd5e1'; c.font = '14px Space Grotesk, sans-serif';
    c.fillText('Contrata al Gestor de Cartera para activar vitrinas', W / 2, H / 2 + 18);
    return;
  }

  const eb = Math.round(Math.sin(time * 3) * 1.5);
  drawPixelPerson(c, 36, H - 16, '#a855f7', '#0f172a', '#fed7aa', eb, false);

  const slots = Math.max(3, Math.min(5, rentedItems.length || 3));
  for (let i = 0; i < slots; i++) {
    const sx = 64 + ((W - 84) / (slots + 1)) * (i + 1);
    px(c, sx - 24, H - 38, 48, 26, '#000');
    px(c, sx - 22, H - 36, 44, 22, '#334155');
    if (rentedItems[i]) {
      const fy = Math.round(Math.sin(time * 3 + i) * 4);
      drawItemIllustration(c, rentedItems[i].key, sx, H - 56 + fy, 34, time, pal.accent, false);
    }
  }
}
