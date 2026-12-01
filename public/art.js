// ============================================================================
// ART.JS — MOTOR VECTORIAL HD ESTILO HOLLOW KNIGHT (TINTA ABISAL Y LUZ PÁLIDA)
// Cero pixel art; 112 objetos vectoriales nítidos, 10 cámaras, mapas y retratos.
// ============================================================================

function getActiveVisualTheme() {
  return 'hollow';
}

function setVectorMode(c) {
  if (!c) return;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
}

function prepareHiDpiCanvas(cv, fallbackW, fallbackH, matchClientSize = false) {
  if (!cv) return null;
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  let w = Number(cv.dataset.lw || fallbackW || cv.width || 300);
  let h = Number(cv.dataset.lh || fallbackH || cv.height || 150);
  if (matchClientSize && cv.clientWidth > 40 && cv.clientHeight > 40) {
    w = Math.round(cv.clientWidth);
    h = Math.round(cv.clientHeight);
  }
  cv.dataset.lw = String(w);
  cv.dataset.lh = String(h);
  const tw = Math.round(w * dpr);
  const th = Math.round(h * dpr);
  if (cv.width !== tw || cv.height !== th) {
    cv.width = tw;
    cv.height = th;
  }
  const c = cv.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  setVectorMode(c);
  return { c, W: w, H: h };
}

// Primitivas vectoriales limpias con trazo de tinta (#05070B)
const INK = '#05070b';

function vRoundRect(c, x, y, w, h, r, fill, stroke = INK, lw = 2) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.arcTo(x + w, y, x + w, y + h, rad);
  c.arcTo(x + w, y + h, x, y + h, rad);
  c.arcTo(x, y + h, x, y, rad);
  c.arcTo(x, y, x + w, y, rad);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke && lw > 0) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}

function vCircle(c, x, y, r, fill, stroke = INK, lw = 2) {
  c.beginPath();
  c.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke && lw > 0) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}

function vEllipse(c, x, y, rx, ry, fill, stroke = INK, lw = 2, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke && lw > 0) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}

function vPoly(c, pts, fill, stroke = INK, lw = 2) {
  if (!pts || pts.length < 2) return;
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke && lw > 0) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}

function vLine(c, x1, y1, x2, y2, stroke = INK, lw = 2) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = stroke;
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.stroke();
}

function vMetalGrad(c, x1, y1, x2, y2, c1 = '#e2e8f0', c2 = '#64748b') {
  const g = c.createLinearGradient(x1, y1, x2, y2);
  g.addColorStop(0, c1);
  g.addColorStop(0.5, '#cbd5e1');
  g.addColorStop(1, c2);
  return g;
}

function vGoldGrad(c, x1, y1, x2, y2) {
  const g = c.createLinearGradient(x1, y1, x2, y2);
  g.addColorStop(0, '#fef08a');
  g.addColorStop(0.45, '#eab308');
  g.addColorStop(1, '#854d0e');
  return g;
}

function drawGothicArchSilhouette(c, x, y, w, h, fill, stroke) {
  c.beginPath();
  c.moveTo(x, y + h);
  c.lineTo(x, y + h * 0.42);
  c.quadraticCurveTo(x + w * 0.14, y + h * 0.04, x + w * 0.5, y);
  c.quadraticCurveTo(x + w * 0.86, y + h * 0.04, x + w, y + h * 0.42);
  c.lineTo(x + w, y + h);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.stroke(); }
}

function drawPaleSpores(c, W, H, time, count = 18, tint = 'rgba(186, 230, 253, 0.72)') {
  c.save();
  for (let i = 0; i < count; i++) {
    const sx = ((i * 137.5 + time * (8 + (i % 4) * 3)) % (W + 20)) - 10;
    const sy = ((i * 73.1 - time * (6 + (i % 3) * 4)) % H + H) % H;
    const r = 1.2 + (i % 3) * 0.9;
    const a = 0.25 + 0.45 * Math.sin(time * 2.2 + i);
    c.globalAlpha = Math.max(0.08, a);
    vCircle(c, sx, sy, r, tint, null, 0);
  }
  c.restore();
}

// ============================================================================
// 1. PRÓLOGO, ESCENARIO HQ Y MINIATURAS DE UBICACIÓN (FLAT-VECTOR ESTILO ARCADE)
// ============================================================================
const HQ_RELIC_ICON_KEY = {
  rel_gpu: 'gpu',
  rel_crown: 'crown',
  rel_watch: 'chronograph',
  rel_cart: 'cartridge',
  rel_brush: 'painting',
  rel_wrench: 'wrenches',
  rel_master_watch: 'pocketwatch'
};

function drawPrologueScene(cv, time = 0) {
  const prep = prepareHiDpiCanvas(cv, 760, 220);
  if (!prep) return;
  const { c, W, H } = prep;

  c.fillStyle = '#4f566b';
  c.fillRect(0, 0, W, H);
  for (let x = 80; x < W; x += 120) vLine(c, x, 0, x, H - 56, 'rgba(20, 22, 36, 0.25)', 2);
  vRoundRect(c, 0, H - 56, W, 56, 0, '#2c3042', '#141624', 2);

  // Lámpara colgante central
  vLine(c, W * 0.5, 0, W * 0.5, 42, '#141624', 3);
  const glow = c.createRadialGradient(W * 0.5, 52, 4, W * 0.5, 58, 120);
  glow.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
  glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
  c.fillStyle = glow;
  c.beginPath(); c.arc(W * 0.5, 58, 120, 0, Math.PI * 2); c.fill();
  vCircle(c, W * 0.5, 50, 9, '#fef08a', '#141624', 2);

  // Persiana lateral
  vRoundRect(c, W - 210, 26, 175, H - 82, 3, '#949cb0', '#141624', 2.2);
  for (let ry = 40; ry < H - 64; ry += 14) vLine(c, W - 208, ry, W - 37, ry, 'rgba(30,34,54,0.32)', 1.5);

  // Escritorio y billete de $500 + linterna
  vLine(c, W * 0.5 - 75, H - 62, W * 0.5 - 92, H - 16, '#141624', 3);
  vLine(c, W * 0.5 + 75, H - 62, W * 0.5 + 92, H - 16, '#141624', 3);
  vRoundRect(c, W * 0.5 - 105, H - 70, 210, 10, 4, '#e2e8f0', '#141624', 2);

  const pulse = Math.sin(time * 3) * 1.5;
  vRoundRect(c, W * 0.5 - 64, H - 94 + pulse * 0.25, 58, 24, 4, '#10d88b', '#141624', 2);
  c.fillStyle = '#064e3b';
  c.font = 'bold 12px JetBrains Mono, monospace';
  c.textAlign = 'center';
  c.fillText('$500', W * 0.5 - 35, H - 78 + pulse * 0.25);

  // Linterna y cajas
  vRoundRect(c, W * 0.5 + 14, H - 84, 34, 13, 3, '#475569', '#141624', 2);
  vRoundRect(c, W * 0.5 + 44, H - 87, 10, 19, 2, '#f5b932', '#141624', 2);
  drawMysteryBoxPx(c, 135, H - 68, 46, time);

  // Marcos y Jugador
  drawPortraitOnCtx(c, W * 0.28, H - 104, 24, 'marcos', false);
  vRoundRect(c, W * 0.28 - 22, H - 80, 44, 26, 8, '#6366f1', '#141624', 2);
  drawPortraitOnCtx(c, W * 0.72, H - 104, 22, 'player', false);
  vRoundRect(c, W * 0.72 - 20, H - 82, 40, 26, 8, '#ea580c', '#141624', 2);
}

function drawHqRoomScene(cv, state = {}) {
  const prep = prepareHiDpiCanvas(cv, 840, 440, true);
  if (!prep) return;
  const { c, W, H } = prep;
  const floorY = Math.round(H * 0.69);

  // Pared texturizada con paneles metálicos, degradado superior y moldura zócalo
  const wallGrad = c.createLinearGradient(0, 0, 0, floorY);
  wallGrad.addColorStop(0, '#50566b');
  wallGrad.addColorStop(0.55, '#62687e');
  wallGrad.addColorStop(1, '#555b70');
  c.fillStyle = wallGrad;
  c.fillRect(0, 0, W, floorY);

  // Soffit / viga superior y junta horizontal
  c.fillStyle = '#43485c';
  c.fillRect(0, 0, W, 24);
  vLine(c, 0, 24, W, 24, '#1b1e2e', 2);
  vLine(c, 0, 26, W, 26, 'rgba(255,255,255,0.08)', 1.2);

  // Paneles verticales con ligero bisel luminoso
  const panelStep = Math.max(96, Math.round(W / 8));
  for (let x = panelStep; x < W; x += panelStep) {
    vLine(c, x, 24, x, floorY, 'rgba(18, 20, 34, 0.34)', 1.6);
    vLine(c, x + 2, 24, x + 2, floorY, 'rgba(255, 255, 255, 0.06)', 1);
  }

  // Zócalo inferior de pared
  c.fillStyle = '#383d50';
  c.fillRect(0, floorY - 12, W, 12);
  vLine(c, 0, floorY - 12, W, floorY - 12, 'rgba(255,255,255,0.08)', 1.2);

  // Suelo de hormigón pulido con juntas de losa y sombra de pared
  const floorGrad = c.createLinearGradient(0, floorY, 0, H);
  floorGrad.addColorStop(0, '#44495b');
  floorGrad.addColorStop(1, '#343848');
  c.fillStyle = floorGrad;
  c.fillRect(0, floorY, W, H - floorY);
  c.fillStyle = 'rgba(10, 12, 22, 0.22)';
  c.fillRect(0, floorY, W, 10);
  for (let i = 1; i <= 4; i++) {
    const lx = W * (i / 5);
    vLine(c, lx, floorY, lx + (lx - W * 0.5) * 0.28, H, 'rgba(17, 19, 32, 0.28)', 1.4);
  }
  vLine(c, 0, floorY, W, floorY, '#1a1d2d', 2.4);

  // Lámpara colgante industrial con tulipa y cono cálido
  const lampX = W * 0.36;
  const lampY = Math.max(66, Math.round(H * 0.17));
  vLine(c, lampX, 0, lampX, lampY - 10, '#171928', 2.6);
  const coneGrad = c.createRadialGradient(lampX, lampY + 20, 10, lampX, floorY * 0.85, Math.max(W * 0.32, 240));
  coneGrad.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
  coneGrad.addColorStop(0.45, 'rgba(253, 224, 71, 0.10)');
  coneGrad.addColorStop(1, 'rgba(226, 232, 240, 0)');
  c.fillStyle = coneGrad;
  c.beginPath(); c.arc(lampX, lampY + 26, Math.max(W * 0.32, 240), 0, Math.PI * 2); c.fill();
  vCircle(c, lampX, lampY, 10, '#fef08a', '#171928', 2);
  vPoly(c, [[lampX - 18, lampY - 2], [lampX - 8, lampY - 15], [lampX + 8, lampY - 15], [lampX + 18, lampY - 2]], '#2c3147', '#171928', 2);

  // Charco de luz en el suelo bajo el escritorio
  const floorPool = c.createRadialGradient(lampX, floorY + 22, 10, lampX, floorY + 22, 160);
  floorPool.addColorStop(0, 'rgba(254, 240, 138, 0.10)');
  floorPool.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = floorPool;
  c.beginPath(); c.ellipse(lampX, floorY + 22, 160, 32, 0, 0, Math.PI * 2); c.fill();

  // Persiana metálica derecha con guías laterales, remaches y láminas biseladas
  const shX = Math.round(W * 0.60);
  const shW = Math.round(W * 0.32);
  const shY = Math.round(H * 0.16);
  const shH = floorY - shY;
  vRoundRect(c, shX - 6, shY - 8, shW + 12, shH + 10, 4, '#2b3044', '#161826', 2);
  const shutterGrad = c.createLinearGradient(shX, shY, shX + shW, shY);
  shutterGrad.addColorStop(0, '#7f869c');
  shutterGrad.addColorStop(0.48, '#a3aac0');
  shutterGrad.addColorStop(1, '#7a8197');
  vRoundRect(c, shX, shY, shW, shH, 3, shutterGrad, '#1a1c2e', 2.2);
  // Tambor superior de persiana
  vRoundRect(c, shX - 4, shY - 10, shW + 8, 18, 4, '#434963', '#171928', 2);
  for (let y = shY + 18; y < floorY - 8; y += 16) {
    vLine(c, shX + 3, y, shX + shW - 3, y, 'rgba(22, 24, 38, 0.42)', 1.7);
    vLine(c, shX + 3, y + 2, shX + shW - 3, y + 2, 'rgba(255, 255, 255, 0.16)', 1);
  }
  // Junta de goma inferior y remaches laterales
  vRoundRect(c, shX, floorY - 6, shW, 6, 1, '#1e2233', null, 0);
  for (let ry = shY + 20; ry < floorY - 12; ry += 36) {
    vCircle(c, shX - 3, ry, 1.8, '#cbd5e1', null, 0);
    vCircle(c, shX + shW + 3, ry, 1.8, '#cbd5e1', null, 0);
  }

  // Estantería de madera izquierda con escuadras metálicas y placa nítida
  const shelfX = Math.max(26, Math.round(W * 0.045));
  const shelfY = Math.round(H * 0.44);
  const shelfW = Math.min(256, Math.round(W * 0.29));
  // Sombra bajo balda
  c.fillStyle = 'rgba(12, 14, 24, 0.28)';
  c.fillRect(shelfX + 4, shelfY + 10, shelfW - 8, 6);
  // Soportes en L
  vPoly(c, [[shelfX + 18, shelfY + 10], [shelfX + 28, shelfY + 10], [shelfX + 18, shelfY + 24]], '#2b3044', '#161826', 1.6);
  vPoly(c, [[shelfX + shelfW - 18, shelfY + 10], [shelfX + shelfW - 28, shelfY + 10], [shelfX + shelfW - 18, shelfY + 24]], '#2b3044', '#161826', 1.6);
  const woodGrad = c.createLinearGradient(shelfX, shelfY, shelfX, shelfY + 11);
  woodGrad.addColorStop(0, '#a67c52');
  woodGrad.addColorStop(1, '#785535');
  vRoundRect(c, shelfX, shelfY, shelfW, 11, 3, woodGrad, '#171928', 2);
  vLine(c, shelfX + 6, shelfY + 4, shelfX + shelfW - 8, shelfY + 4, 'rgba(255,235,205,0.22)', 1.2);

  // Etiqueta sobre placa sutil para legibilidad perfecta
  const shelfLbl = state.shelfLabel || 'Tus mejores hallazgos';
  c.font = '700 11.5px "Plus Jakarta Sans", sans-serif';
  const lblW = Math.min(shelfW + 18, c.measureText(shelfLbl).width + 20);
  const relics = Array.isArray(state.relics) ? state.relics.filter(Boolean) : [];
  if (relics.length === 0) {
    vRoundRect(c, shelfX + shelfW * 0.5 - lblW * 0.5, shelfY - 30, lblW, 20, 7, 'rgba(20, 22, 36, 0.65)', 'rgba(255,255,255,0.1)', 1);
    c.fillStyle = '#e2e8f0';
    c.textAlign = 'center';
    c.fillText(shelfLbl, shelfX + shelfW * 0.5, shelfY - 16);
  } else {
    relics.slice(0, 4).forEach((rel, idx) => {
      const rx = shelfX + 34 + idx * ((shelfW - 68) / Math.max(1, Math.min(4, relics.length) - 1 || 1));
      const key = HQ_RELIC_ICON_KEY[rel.id] || 'crown';
      drawItemIllustration(c, key, relics.length === 1 ? shelfX + shelfW * 0.5 : rx, shelfY - 15, 36, state.time || 0, '#f5b932', true);
    });
  }

  // Escritorio con tablero grueso, patas de caballete y sombra
  const deskW = Math.min(266, Math.round(W * 0.31));
  const deskX = lampX - deskW * 0.5;
  const deskY = floorY - 52;
  vEllipse(c, lampX, floorY + 26, deskW * 0.54, 12, 'rgba(10,12,22,0.34)', null, 0);
  vLine(c, deskX + 22, deskY + 8, deskX + 4, floorY + 28, '#171928', 3.2);
  vLine(c, deskX + 22, deskY + 8, deskX + 42, floorY + 28, '#23283d', 2.4);
  vLine(c, deskX + deskW - 22, deskY + 8, deskX + deskW - 4, floorY + 28, '#171928', 3.2);
  vLine(c, deskX + deskW - 22, deskY + 8, deskX + deskW - 42, floorY + 28, '#23283d', 2.4);
  const deskGrad = c.createLinearGradient(deskX, deskY, deskX, deskY + 13);
  deskGrad.addColorStop(0, '#eef2f9');
  deskGrad.addColorStop(1, '#bcc5d6');
  vRoundRect(c, deskX, deskY, deskW, 13, 4, deskGrad, '#171928', 2.2);

  // Portátil con pantalla de cotizaciones en vivo
  const lapX = deskX + deskW * 0.44;
  vRoundRect(c, lapX - 40, deskY - 40, 80, 40, 5, '#1e293b', '#171928', 2);
  vRoundRect(c, lapX - 34, deskY - 35, 68, 30, 2, '#0284c7', null, 0);
  // Barras en pantalla
  vRoundRect(c, lapX - 26, deskY - 19, 10, 10, 1, '#bae6fd', null, 0);
  vRoundRect(c, lapX - 12, deskY - 26, 10, 17, 1, '#34d399', null, 0);
  vRoundRect(c, lapX + 2, deskY - 22, 10, 13, 1, '#fde047', null, 0);
  vRoundRect(c, lapX + 16, deskY - 30, 10, 21, 1, '#34d399', null, 0);
  vRoundRect(c, lapX - 46, deskY - 3, 92, 5, 2, '#94a3b8', '#171928', 1.5);

  // Fajo de billetes con banda blanca
  vRoundRect(c, lapX + 58, deskY - 13, 36, 13, 2, '#10d88b', '#171928', 1.8);
  vLine(c, lapX + 61, deskY - 9, lapX + 91, deskY - 9, 'rgba(255,255,255,0.45)', 1.2);
  vRoundRect(c, lapX + 71, deskY - 13, 10, 13, 1, '#f8fafc', '#171928', 1);

  // Neumático decorativo con banda de rodadura
  const tireX = W * 0.14;
  vEllipse(c, tireX, floorY + 42, 22, 6, 'rgba(10,12,22,0.35)', null, 0);
  vCircle(c, tireX, floorY + 21, 22, '#343a4d', '#171928', 2.2);
  vCircle(c, tireX, floorY + 21, 15, null, 'rgba(255,255,255,0.1)', 1.5);
  vCircle(c, tireX, floorY + 21, 9, '#646b82', '#171928', 2);
  vCircle(c, tireX, floorY + 21, 3, '#1e2233', null, 0);

  // Cajas apiladas con cinta de embalar y sombra
  const bx = shX + Math.round(shW * 0.14);
  const by = floorY + 4;
  vEllipse(c, bx + 34, by + 33, 42, 7, 'rgba(10,12,22,0.36)', null, 0);
  vRoundRect(c, bx, by, 40, 33, 3, '#c48f5a', '#171928', 2);
  vRoundRect(c, bx + 34, by + 6, 36, 27, 3, '#b07b48', '#171928', 2);
  vRoundRect(c, bx + 14, by - 23, 28, 23, 3, '#d4a373', '#171928', 2);
  vLine(c, bx + 20, by + 1, bx + 20, by + 32, '#edd5b5', 3.5);
  vLine(c, bx + 28, by - 22, bx + 28, by - 1, '#edd5b5', 3);
}

function drawCasaRoomScene(cv, state = {}) {
  const prep = prepareHiDpiCanvas(cv, 1280, 720, true);
  if (!prep) return;
  const { c, W, H } = prep;
  setVectorMode(c);

  const time = state.time || 0;
  const hover = state.hoveredSpot || null;
  const discovered = Math.max(0, Math.min(112, Number(state.discoveredCount) || 0));
  const relics = Array.isArray(state.relics) ? state.relics.filter(Boolean) : [];
  const readyMissions = Math.max(0, Number(state.readyMissions) || 0);
  const cluesCount = Math.max(0, Number(state.cluesCount) || 0);
  const chapterNum = Math.max(1, Math.min(10, Number(state.chapterNum) || 1));
  const bossReady = !!state.bossReady;
  const isEn = !!state.isEn;

  const floorY = Math.round(H * 0.68);
  const wainscotY = Math.round(H * 0.56);

  // 1. PARED ACOGEDORA CON ZÓCALO DE MADERA Y LUZ CÁLIDA
  const wallGrad = c.createLinearGradient(0, 0, 0, floorY);
  wallGrad.addColorStop(0, '#3a2d2b');
  wallGrad.addColorStop(0.58, '#4d3b36');
  wallGrad.addColorStop(1, '#3d2e2a');
  c.fillStyle = wallGrad;
  c.fillRect(0, 0, W, floorY);

  // Viga superior cálida y luz de techo
  c.fillStyle = '#29201f';
  c.fillRect(0, 0, W, 18);
  vLine(c, 0, 18, W, 18, '#171110', 2);

  // Friso de madera inferior (wainscoting)
  const wainGrad = c.createLinearGradient(0, wainscotY, 0, floorY);
  wainGrad.addColorStop(0, '#5a3d2b');
  wainGrad.addColorStop(1, '#3f291c');
  c.fillStyle = wainGrad;
  c.fillRect(0, wainscotY, W, floorY - wainscotY);
  vLine(c, 0, wainscotY, W, wainscotY, '#7d563c', 3);
  vLine(c, 0, wainscotY + 3, W, wainscotY + 3, '#1b120e', 1.6);
  const panelW = Math.max(64, Math.round(W / 14));
  for (let px = 22; px < W - 20; px += panelW) {
    vRoundRect(c, px, wainscotY + 12, panelW - 14, floorY - wainscotY - 22, 3, 'rgba(38, 24, 17, 0.32)', 'rgba(130, 92, 65, 0.25)', 1.2);
  }

  // Halo cálido central sobre el salón
  const roomGlow = c.createRadialGradient(W * 0.44, H * 0.24, 24, W * 0.44, H * 0.44, W * 0.52);
  roomGlow.addColorStop(0, 'rgba(253, 211, 128, 0.22)');
  roomGlow.addColorStop(0.5, 'rgba(245, 158, 11, 0.08)');
  roomGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = roomGlow;
  c.fillRect(0, 0, W, H);

  // Lámpara colgante cálida sobre el centro del salón
  const lampX = W * 0.41;
  const lampY = Math.round(H * 0.065);
  vLine(c, lampX, 0, lampX, lampY, '#1c1514', 2.6);
  vPoly(c, [[lampX - 24, lampY + 14], [lampX - 10, lampY], [lampX + 10, lampY], [lampX + 24, lampY + 14]], '#8c4a2f', '#1a1210', 2);
  vCircle(c, lampX, lampY + 15, 7, '#fef08a', '#1a1210', 1.5);

  // 2. SUELO DE PARQUÉ DE ROBLE + ALFOMBRA TEJIDA
  const floorGrad = c.createLinearGradient(0, floorY, 0, H);
  floorGrad.addColorStop(0, '#62422c');
  floorGrad.addColorStop(0.45, '#513522');
  floorGrad.addColorStop(1, '#392316');
  c.fillStyle = floorGrad;
  c.fillRect(0, floorY, W, H - floorY);
  vLine(c, 0, floorY, W, floorY, '#1a110d', 2.6);
  for (let i = 1; i <= 8; i++) {
    const lx = W * (i / 9);
    vLine(c, lx, floorY, lx + (lx - W * 0.5) * 0.35, H, 'rgba(24, 14, 9, 0.36)', 1.4);
  }
  for (let py = floorY + 26; py < H; py += 36) {
    vLine(c, 0, py, W, py, 'rgba(24, 14, 9, 0.24)', 1.1);
  }

  // Alfombra tejida acogedora bajo las cajas
  const rugX = Math.round(W * 0.27);
  const rugY = Math.round(H * 0.72);
  const rugW = Math.round(W * 0.50);
  const rugH = Math.round(H * 0.22);
  vRoundRect(c, rugX, rugY, rugW, rugH, 14, '#7f3a32', '#2b1412', 2.2);
  vRoundRect(c, rugX + 12, rugY + 10, rugW - 24, rugH - 20, 9, null, '#e9c496', 2);
  vRoundRect(c, rugX + 22, rugY + 18, rugW - 44, rugH - 36, 6, 'rgba(245, 185, 50, 0.08)', 'rgba(233, 196, 150, 0.35)', 1.2);

  // Maceta acogedora decorativa junto a la puerta
  const potX = Math.round(W * 0.775);
  const potY = floorY + 12;
  vEllipse(c, potX, potY + 26, 22, 6, 'rgba(15, 10, 8, 0.35)', null, 0);
  vPoly(c, [[potX - 15, potY], [potX + 15, potY], [potX + 11, potY + 25], [potX - 11, potY + 25]], '#b8623d', '#1b120e', 1.8);
  vRoundRect(c, potX - 17, potY - 5, 34, 7, 3, '#cf744c', '#1b120e', 1.8);
  [[-12, -24, -0.35], [0, -32, 0], [13, -22, 0.38]].forEach(([ox, oy, rot]) => {
    c.save();
    c.translate(potX + ox * 0.55, potY - 4);
    c.rotate(rot);
    vEllipse(c, 0, oy * 0.55, 8, 16, '#2d8a5e', '#14291e', 1.6);
    c.restore();
  });

  // Helper de resaltado al pasar el cursor / foco
  const drawSpotHalo = (spotId, x, y, w, h, rad = 12) => {
    if (hover !== spotId) return;
    c.save();
    c.strokeStyle = '#fbbf24';
    c.lineWidth = 3.5;
    c.shadowColor = 'rgba(251, 191, 36, 0.65)';
    c.shadowBlur = 18;
    vRoundRect(c, x - 4, y - 4, w + 8, h + 8, rad, 'rgba(251, 191, 36, 0.07)', '#fbbf24', 3);
    c.restore();
  };

  // =========================================================================
  // ZONA 1: NEVERA CON LISTA DE MISIONES IMANTADA (Izquierda: 4%..22%, 23%..78%)
  // =========================================================================
  const fx = Math.round(W * 0.048);
  const fy = Math.round(H * 0.245);
  const fw = Math.round(W * 0.162);
  const fh = Math.round(H * 0.52);

  vEllipse(c, fx + fw * 0.5, fy + fh + 6, fw * 0.56, 10, 'rgba(12, 8, 6, 0.4)', null, 0);
  const fridgeGrad = c.createLinearGradient(fx, fy, fx + fw, fy);
  fridgeGrad.addColorStop(0, '#ebe3d5');
  fridgeGrad.addColorStop(0.55, '#dfd4c3');
  fridgeGrad.addColorStop(1, '#c4b8a5');
  vRoundRect(c, fx, fy, fw, fh, 14, fridgeGrad, '#1b1411', 2.4);
  // Junta de puerta congelador
  const freezerH = Math.round(fh * 0.28);
  vLine(c, fx + 4, fy + freezerH, fx + fw - 4, fy + freezerH, '#6e6254', 2);
  vLine(c, fx + 4, fy + freezerH + 2, fx + fw - 4, fy + freezerH + 2, 'rgba(255,255,255,0.45)', 1.2);
  // Tiradores cromados
  vRoundRect(c, fx + fw - 20, fy + Math.round(freezerH * 0.28), 7, Math.round(freezerH * 0.45), 3, '#94a3b8', '#1b1411', 1.6);
  vRoundRect(c, fx + fw - 20, fy + freezerH + 22, 7, Math.round(fh * 0.24), 3, '#94a3b8', '#1b1411', 1.6);

  // Lista enganchada con imanes en la nevera
  const listX = fx + Math.round(fw * 0.16);
  const listY = fy + freezerH + 18;
  const listW = Math.round(fw * 0.56);
  const listH = Math.round(fh * 0.48);
  vRoundRect(c, listX + 3, listY + 3, listW, listH, 4, 'rgba(20, 16, 14, 0.18)', null, 0);
  vRoundRect(c, listX, listY, listW, listH, 4, '#fffbeb', '#3f352c', 1.7);
  // Imanes de colores arriba
  vCircle(c, listX + listW * 0.24, listY + 3, 5.5, '#ef4444', '#1b1411', 1.4);
  vCircle(c, listX + listW * 0.76, listY + 3, 5.5, '#38bdf8', '#1b1411', 1.4);
  vCircle(c, fx + Math.round(fw * 0.24), fy + 24, 5, '#f59e0b', '#1b1411', 1.3);
  vCircle(c, fx + Math.round(fw * 0.42), fy + 28, 4.5, '#10d88b', '#1b1411', 1.3);
  // Líneas de la lista de tareas
  const lineStep = Math.max(12, Math.round(listH / 7));
  for (let row = 0; row < 5; row++) {
    const ry = listY + 20 + row * lineStep;
    if (ry > listY + listH - 12) break;
    const checked = row < 2;
    vRoundRect(c, listX + 8, ry - 5, 8, 8, 2, checked ? '#10d88b' : '#ffffff', '#64748b', 1.2);
    vLine(c, listX + 20, ry - 1, listX + listW - 10, ry - 1, checked ? '#94a3b8' : '#475569', 1.6);
  }
  if (readyMissions > 0) {
    const pulse = 1 + Math.sin(time * 4) * 0.06;
    c.save();
    c.translate(listX + listW - 4, listY - 4);
    c.scale(pulse, pulse);
    vCircle(c, 0, 0, 11, '#10d88b', '#0f291e', 1.8);
    c.fillStyle = '#062016';
    c.font = '800 10px "JetBrains Mono", monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(Math.min(99, readyMissions)), 0, 1);
    c.restore();
  }
  drawSpotHalo('fridge', fx, fy, fw, fh, 14);

  // =========================================================================
  // ZONA 2: PARED CON TABLÓN DE CORCHO EN GRANDE (Centro: 25%..55%, 12%..53%)
  // =========================================================================
  const bx = Math.round(W * 0.255);
  const by = Math.round(H * 0.13);
  const bw = Math.round(W * 0.295);
  const bh = Math.round(H * 0.39);

  // Sombra y marco de roble
  vRoundRect(c, bx + 5, by + 6, bw, bh, 10, 'rgba(12, 8, 6, 0.38)', null, 0);
  vRoundRect(c, bx, by, bw, bh, 9, '#6d472b', '#1b120e', 2.6);
  const corkGrad = c.createLinearGradient(bx + 10, by + 10, bx + bw - 10, by + bh - 10);
  corkGrad.addColorStop(0, '#c6925e');
  corkGrad.addColorStop(0.55, '#b6804b');
  corkGrad.addColorStop(1, '#9f6c3c');
  vRoundRect(c, bx + 10, by + 10, bw - 20, bh - 20, 5, corkGrad, '#4a2f1c', 1.8);

  // Notas y tarjetas de pistas clavadas con hilo rojo
  const pinPts = [
    [bx + bw * 0.21, by + bh * 0.30],
    [bx + bw * 0.50, by + bh * 0.25],
    [bx + bw * 0.78, by + bh * 0.32],
    [bx + bw * 0.30, by + bh * 0.68],
    [bx + bw * 0.68, by + bh * 0.68]
  ];
  for (let i = 0; i < pinPts.length - 1; i++) {
    if (i < Math.max(1, Math.min(4, cluesCount))) {
      vLine(c, pinPts[i][0], pinPts[i][1], pinPts[i + 1][0], pinPts[i + 1][1], '#dc2626', 1.8);
    }
  }
  pinPts.forEach(([px, py], idx) => {
    const unlocked = idx < Math.max(1, cluesCount);
    const cw = Math.round(bw * 0.22);
    const ch = Math.round(bh * 0.28);
    c.save();
    c.translate(px, py);
    c.rotate((idx % 2 === 0 ? -1 : 1) * 0.05);
    vRoundRect(c, -cw * 0.5, -ch * 0.42, cw, ch, 3, unlocked ? '#fef3c7' : '#e2d3bd', '#3f2e21', 1.4);
    if (unlocked) {
      vRoundRect(c, -cw * 0.38, -ch * 0.22, cw * 0.76, ch * 0.42, 2, idx === 0 ? '#f59e0b' : '#475569', null, 0);
      vLine(c, -cw * 0.34, ch * 0.30, cw * 0.34, ch * 0.30, '#57534e', 1.6);
    } else {
      c.fillStyle = '#78716c';
      c.font = '800 11px "Plus Jakarta Sans", sans-serif';
      c.textAlign = 'center';
      c.fillText('?', 0, 5);
    }
    vCircle(c, 0, -ch * 0.35, 4, idx === 0 || bossReady ? '#ef4444' : '#38bdf8', '#1b1411', 1.2);
    c.restore();
  });

  // Etiqueta central del capítulo / Boss en el tablón
  const badgeW = Math.round(bw * 0.42);
  vRoundRect(c, bx + bw * 0.5 - badgeW * 0.5, by + bh - 38, badgeW, 24, 6, bossReady ? '#b91c1c' : '#1e2438', '#fbbf24', 1.6);
  c.fillStyle = '#fef3c7';
  c.font = '800 11px "Plus Jakarta Sans", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(bossReady ? (isEn ? '⚔️ BOSS READY' : '⚔️ BOSS LISTO') : `${isEn ? 'CH.' : 'CAP.'} ${chapterNum}/10 · ${cluesCount}/10`, bx + bw * 0.5, by + bh - 26);
  c.textBaseline = 'alphabetic';
  drawSpotHalo('board', bx, by, bw, bh, 11);

  // =========================================================================
  // ZONA 3: ESTANTE DE RELIQUIAS (Arriba derecha: 58%..79%, 14%..36%)
  // =========================================================================
  const sx = Math.round(W * 0.585);
  const sy = Math.round(H * 0.295);
  const sw = Math.round(W * 0.20);

  // Luz cálida suave sobre la repisa
  const shelfGlow = c.createRadialGradient(sx + sw * 0.5, sy - 24, 8, sx + sw * 0.5, sy - 10, sw * 0.72);
  shelfGlow.addColorStop(0, 'rgba(251, 191, 36, 0.20)');
  shelfGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  c.fillStyle = shelfGlow;
  c.fillRect(sx - 20, sy - 92, sw + 40, 110);

  // Escuadras de latón y tabla de nogal
  vPoly(c, [[sx + 18, sy + 11], [sx + 30, sy + 11], [sx + 18, sy + 28]], '#b45309', '#1b120e', 1.6);
  vPoly(c, [[sx + sw - 18, sy + 11], [sx + sw - 30, sy + 11], [sx + sw - 18, sy + 28]], '#b45309', '#1b120e', 1.6);
  c.fillStyle = 'rgba(12, 8, 6, 0.30)';
  c.fillRect(sx + 6, sy + 11, sw - 12, 6);
  const shelfWood = c.createLinearGradient(sx, sy, sx, sy + 12);
  shelfWood.addColorStop(0, '#9a6842');
  shelfWood.addColorStop(1, '#613c24');
  vRoundRect(c, sx, sy, sw, 12, 4, shelfWood, '#1b120e', 2);

  // 4 huecos / reliquias equipadas sobre el estante
  for (let i = 0; i < 4; i++) {
    const slotX = sx + Math.round(sw * (0.14 + i * 0.24));
    const rel = relics[i];
    if (rel) {
      const rKey = (typeof HQ_RELIC_ICON_KEY !== 'undefined' && HQ_RELIC_ICON_KEY[rel.id]) || 'crown';
      vRoundRect(c, slotX - 15, sy - 4, 30, 5, 2, '#f59e0b', '#1b120e', 1.2);
      drawItemIllustration(c, rKey, slotX, sy - 24, 34, time, '#fbbf24', true);
    } else {
      vRoundRect(c, slotX - 13, sy - 5, 26, 5, 2, 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0.2)', 1);
      vRoundRect(c, slotX - 10, sy - 27, 20, 20, 4, 'rgba(18, 18, 30, 0.35)', 'rgba(245, 185, 50, 0.28)', 1.2);
    }
  }
  drawSpotHalo('shelf', sx - 6, sy - 76, sw + 12, 108, 12);

  // =========================================================================
  // ZONA 4: CAJAS DE OBJETOS ACUMULADAS (Centro suelo: 29%..75%, 56%..92%)
  // Escalado dinámico según `discovered` (0..112 objetos)
  // =========================================================================
  const boxAreaX = Math.round(W * 0.295);
  const boxAreaY = Math.round(H * 0.565);
  const boxAreaW = Math.round(W * 0.45);
  const boxAreaH = Math.round(H * 0.35);

  const drawCrate = (cx, cy, cw, ch, tone = 'cardboard', taped = true, peekKey = null) => {
    const palettes = {
      cardboard: ['#d29f6c', '#b47d4a'],
      kraft: ['#c38d59', '#9d6a3b'],
      wood: ['#8c5b37', '#5e3b22'],
      chest: ['#6d3f2b', '#442418']
    };
    const [topC, botC] = palettes[tone] || palettes.cardboard;
    vEllipse(c, cx + cw * 0.5, cy + ch + 3, cw * 0.55, 6, 'rgba(10, 8, 6, 0.34)', null, 0);
    if (peekKey) {
      drawItemIllustration(c, peekKey, cx + cw * 0.5, cy - 6, Math.min(34, Math.round(cw * 0.65)), time, null, false);
    }
    const g = c.createLinearGradient(cx, cy, cx, cy + ch);
    g.addColorStop(0, topC);
    g.addColorStop(1, botC);
    vRoundRect(c, cx, cy, cw, ch, 4, g, '#1a120d', 2);
    if (tone === 'wood' || tone === 'chest') {
      vLine(c, cx + 4, cy + ch * 0.5, cx + cw - 4, cy + ch * 0.5, 'rgba(20, 12, 8, 0.4)', 1.6);
      vRoundRect(c, cx + cw * 0.42, cy + 4, cw * 0.16, 7, 2, '#f5b932', '#1a120d', 1.2);
    } else if (taped) {
      vRoundRect(c, cx + cw * 0.38, cy + 1, cw * 0.24, Math.min(14, ch * 0.42), 1, '#f3dec0', 'rgba(70, 50, 30, 0.3)', 1);
      vRoundRect(c, cx + 6, cy + ch - 13, Math.min(18, cw * 0.35), 7, 1.5, '#fef3c7', null, 0);
    }
  };

  // Base siempre visible: al menos 1 caja inicial acogedora aunque tenga 0 objetos
  const baseBoxY = Math.round(H * 0.78);
  const stackBlueprints = [
    // Nivel 0 (siempre presente: caja inicial)
    { min: 0,  x: 0.33, y: 0.78, w: 0.088, h: 0.105, tone: 'cardboard', peek: discovered > 0 ? 'gpu' : null },
    // Nivel 1 (1+ objetos)
    { min: 1,  x: 0.425, y: 0.79, w: 0.082, h: 0.095, tone: 'kraft', peek: null },
    { min: 3,  x: 0.365, y: 0.69, w: 0.072, h: 0.090, tone: 'cardboard', peek: 'camera' },
    // Nivel 2 (8+ objetos)
    { min: 8,  x: 0.515, y: 0.77, w: 0.092, h: 0.115, tone: 'wood', peek: null },
    { min: 12, x: 0.455, y: 0.70, w: 0.070, h: 0.090, tone: 'cardboard', peek: 'amphora' },
    // Nivel 3 (20+ objetos)
    { min: 20, x: 0.615, y: 0.78, w: 0.088, h: 0.105, tone: 'kraft', peek: null },
    { min: 26, x: 0.535, y: 0.675, w: 0.076, h: 0.095, tone: 'cardboard', peek: 'sword' },
    // Nivel 4 (38+ objetos)
    { min: 38, x: 0.31, y: 0.72, w: 0.068, h: 0.085, tone: 'kraft', peek: null },
    { min: 45, x: 0.63, y: 0.685, w: 0.078, h: 0.095, tone: 'wood', peek: 'chalice' },
    { min: 52, x: 0.405, y: 0.615, w: 0.064, h: 0.075, tone: 'cardboard', peek: null },
    // Nivel 5 (65+ objetos)
    { min: 65, x: 0.49, y: 0.60, w: 0.068, h: 0.078, tone: 'chest', peek: 'synth' },
    { min: 75, x: 0.58, y: 0.595, w: 0.066, h: 0.082, tone: 'cardboard', peek: 'crown' },
    { min: 88, x: 0.685, y: 0.73, w: 0.064, h: 0.088, tone: 'kraft', peek: 'katana' },
    // Nivel 6 (100+ objetos: colección casi completa)
    { min: 100, x: 0.45, y: 0.555, w: 0.058, h: 0.068, tone: 'chest', peek: null },
    { min: 108, x: 0.55, y: 0.55, w: 0.060, h: 0.068, tone: 'wood', peek: 'pocketwatch' }
  ];

  // Ordenar de atrás/arriba hacia adelante/abajo por profundidad visual
  const activeBoxes = stackBlueprints
    .filter(b => discovered >= b.min)
    .sort((a, b) => (a.y + a.h) - (b.y + b.h));

  activeBoxes.forEach(b => {
    drawCrate(
      Math.round(W * b.x),
      Math.round(H * b.y),
      Math.round(W * b.w),
      Math.round(H * b.h),
      b.tone,
      true,
      b.peek
    );
  });

  if (discovered === 0) {
    // Cartelito simpático en la única caja inicial cuando todavía no hay hallazgos
    const cx0 = Math.round(W * 0.33);
    c.fillStyle = '#4a321e';
    c.font = '800 10px "JetBrains Mono", monospace';
    c.textAlign = 'center';
    c.fillText('0 / 112', cx0 + Math.round(W * 0.044), baseBoxY + Math.round(H * 0.062));
  }
  drawSpotHalo('boxes', boxAreaX, boxAreaY, boxAreaW, boxAreaH, 14);

  // =========================================================================
  // ZONA 5: PUERTA DE MADERA "MARCOS" (Derecha: 81%..97%, 18%..85%)
  // =========================================================================
  const dx = Math.round(W * 0.818);
  const dy = Math.round(H * 0.195);
  const dw = Math.round(W * 0.145);
  const dh = Math.round(H * 0.61);

  // Luz dorada saliendo bajo la puerta y felpudo acogedor
  const crackGlow = c.createRadialGradient(dx + dw * 0.5, dy + dh + 10, 6, dx + dw * 0.5, dy + dh + 14, dw * 0.9);
  crackGlow.addColorStop(0, 'rgba(253, 224, 71, 0.25)');
  crackGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  c.fillStyle = crackGlow;
  c.fillRect(dx - 24, dy + dh - 8, dw + 48, 56);

  // Felpudo cálido
  vPoly(c, [[dx - 4, dy + dh + 6], [dx + dw + 4, dy + dh + 6], [dx + dw + 14, dy + dh + 28], [dx - 14, dy + dh + 28]], '#9a5b32', '#1b120e', 1.8);
  vLine(c, dx + 6, dy + dh + 16, dx + dw - 6, dy + dh + 16, 'rgba(254, 243, 199, 0.35)', 2);

  // Marco y hoja de puerta de madera
  vRoundRect(c, dx - 8, dy - 8, dw + 16, dh + 10, 6, '#4b2f1e', '#1a110d', 2.4);
  const doorGrad = c.createLinearGradient(dx, dy, dx + dw, dy);
  doorGrad.addColorStop(0, '#845739');
  doorGrad.addColorStop(0.5, '#72492f');
  doorGrad.addColorStop(1, '#5a3823');
  vRoundRect(c, dx, dy, dw, dh, 4, doorGrad, '#1a110d', 2.2);
  // Cuarterones tallados
  vRoundRect(c, dx + 14, dy + 62, dw - 28, Math.round(dh * 0.28), 4, 'rgba(42, 24, 15, 0.25)', '#3d2416', 1.6);
  vRoundRect(c, dx + 14, dy + 62 + Math.round(dh * 0.34), dw - 28, Math.round(dh * 0.34), 4, 'rgba(42, 24, 15, 0.25)', '#3d2416', 1.6);
  // Pomo de latón
  vCircle(c, dx + 18, dy + Math.round(dh * 0.52), 6.5, '#f5b932', '#1a110d', 1.6);
  vCircle(c, dx + 16, dy + Math.round(dh * 0.52) - 2, 2, '#fef08a', null, 0);

  // Placa grabada "MARCOS" en la parte superior de la puerta
  const plaqueW = Math.round(dw * 0.78);
  const plaqueX = dx + Math.round((dw - plaqueW) * 0.5);
  const plaqueY = dy + 18;
  vRoundRect(c, plaqueX, plaqueY, plaqueW, 30, 5, '#fef3c7', '#1a110d', 2);
  vCircle(c, plaqueX + 7, plaqueY + 15, 2, '#b45309', null, 0);
  vCircle(c, plaqueX + plaqueW - 7, plaqueY + 15, 2, '#b45309', null, 0);
  c.fillStyle = '#2c1810';
  c.font = '800 13px "Plus Jakarta Sans", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('MARCOS', plaqueX + plaqueW * 0.5, plaqueY + 15);
  c.textBaseline = 'alphabetic';
  drawSpotHalo('marcos', dx - 8, dy - 8, dw + 16, dh + 36, 10);

  // Motas cálidas flotantes en la habitación
  drawPaleSpores(c, W, H, time * 0.65, 14, 'rgba(254, 240, 138, 0.35)');
}

function drawLobbyScene(cv, time = 0, eraId = 'era1') {
  if (!cv) return;
  drawHqRoomScene(cv, { time, eraId });
}

// ============================================================================
// 2. MINIATURAS DE LAS 10 UBICACIONES PARA EL CARRUSEL (FLAT VECTOR)
// ============================================================================
function drawLocationThumbnail(cv, locId = 0, eraId = 'era1') {
  const prep = prepareHiDpiCanvas(cv, 226, 148);
  if (!prep) return;
  const { c, W, H } = prep;

  switch (locId % 10) {
    case 0: { // Garajes
      c.fillStyle = '#7ec4ef';
      c.fillRect(0, 0, W, H);
      vRoundRect(c, 0, H * 0.24, W, H * 0.14, 0, '#6e7488', '#171928', 2);
      c.fillStyle = '#9ca3b8';
      c.fillRect(0, H * 0.36, W, H * 0.64);
      for (let i = 0; i < 4; i++) {
        const dx = 6 + i * 55;
        vRoundRect(c, dx, H * 0.42, 47, H * 0.56, 2, '#b92b2b', '#171928', 2);
        for (let ry = H * 0.50; ry < H * 0.94; ry += 11) vLine(c, dx + 2, ry, dx + 45, ry, '#7f1d1d', 1.4);
      }
      break;
    }
    case 1: { // Periferia
      c.fillStyle = '#93d5f5';
      c.fillRect(0, 0, W, H);
      vCircle(c, W - 26, 26, 15, '#fcd34d', null, 0);
      c.fillStyle = '#7b8298';
      c.fillRect(0, H * 0.82, W, H * 0.18);
      for (const hx of [8, 126]) {
        vRoundRect(c, hx, H * 0.46, 92, H * 0.42, 2, '#f3ebd8', '#171928', 2);
        vPoly(c, [[hx - 8, H * 0.48], [hx + 46, H * 0.18], [hx + 100, H * 0.48]], '#dc2626', '#171928', 2);
        vRoundRect(c, hx + 14, H * 0.56, 22, 20, 2, '#bae6fd', '#171928', 1.8);
        vRoundRect(c, hx + 46, H * 0.62, 34, H * 0.26, 2, '#3b82f6', '#171928', 1.8);
      }
      vCircle(c, W * 0.5, H * 0.66, 20, '#16a34a', '#171928', 2);
      break;
    }
    case 2: { // Polígono Industrial
      c.fillStyle = '#9db4cc';
      c.fillRect(0, 0, W, H);
      vRoundRect(c, 160, 14, 18, 60, 2, '#64748b', '#171928', 2);
      vCircle(c, 169, 10, 9, '#cbd5e1', null, 0);
      vPoly(c, [[10, H * 0.42], [10, H * 0.88], [W - 10, H * 0.88], [W - 10, H * 0.42], [165, H * 0.28], [165, H * 0.42], [115, H * 0.28], [115, H * 0.42], [65, H * 0.28], [65, H * 0.42]], '#475569', '#171928', 2);
      vRoundRect(c, 34, H * 0.54, 62, H * 0.34, 3, '#f5b932', '#171928', 2);
      vRoundRect(c, 128, H * 0.56, 36, 26, 3, '#94a3b8', '#171928', 2);
      c.fillStyle = '#334155'; c.fillRect(0, H * 0.88, W, H * 0.12);
      break;
    }
    case 3: { // Centro
      c.fillStyle = '#9fdcf4';
      c.fillRect(0, 0, W, H);
      vRoundRect(c, 0, H * 0.14, W, H * 0.86, 0, '#e8dfc5', '#171928', 2);
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 4; col++) {
          vCircle(c, 30 + col * 55, 44 + row * 34, 13, '#2b344d', '#171928', 2);
        }
      }
      vRoundRect(c, 84, H * 0.68, 58, H * 0.32, 3, '#2c8a72', '#171928', 2);
      break;
    }
    case 4: { // Aduana
      const sky = c.createLinearGradient(0, 0, 0, H * 0.7);
      sky.addColorStop(0, '#f4a261'); sky.addColorStop(1, '#f8c27a');
      c.fillStyle = sky; c.fillRect(0, 0, W, H);
      vLine(c, 175, 16, 175, H * 0.75, '#f59e0b', 5);
      vLine(c, 120, 18, 210, 18, '#f59e0b', 5);
      vRoundRect(c, 22, H * 0.28, 52, 26, 2, '#eab308', '#171928', 2);
      vRoundRect(c, 0, H * 0.45, 58, 28, 2, '#dc2626', '#171928', 2);
      vRoundRect(c, 58, H * 0.45, 56, 28, 2, '#2563eb', '#171928', 2);
      vRoundRect(c, 114, H * 0.45, 62, 28, 2, '#16a34a', '#171928', 2);
      c.fillStyle = '#2b3f66'; c.fillRect(0, H * 0.72, W, H * 0.28);
      break;
    }
    case 5: { // Privadas
      const sky = c.createLinearGradient(0, 0, 0, H * 0.7);
      sky.addColorStop(0, '#fb923c'); sky.addColorStop(1, '#fed7aa');
      c.fillStyle = sky; c.fillRect(0, 0, W, H);
      vCircle(c, 36, 46, 18, '#fde047', null, 0);
      vRoundRect(c, 58, H * 0.22, 152, 26, 2, '#f8fafc', '#171928', 2);
      vRoundRect(c, 48, H * 0.36, 168, H * 0.42, 2, '#ffffff', '#171928', 2);
      for (let i = 0; i < 5; i++) vRoundRect(c, 64 + i * 28, H * 0.46, 18, 30, 2, '#7dd3fc', '#171928', 1.6);
      c.fillStyle = '#38bdf8'; c.fillRect(0, H * 0.78, W, H * 0.22);
      vLine(c, 24, H * 0.8, 12, H * 0.35, '#92400e', 5);
      vCircle(c, 14, H * 0.33, 18, '#15803d', null, 0);
      break;
    }
    case 6: { // Bóvedas
      c.fillStyle = '#090b14';
      c.fillRect(0, 0, W, H);
      vPoly(c, [[0, H * 0.72], [35, 34], [90, H * 0.72]], '#475569', null, 0);
      vPoly(c, [[130, H * 0.72], [185, 28], [W, H * 0.72]], '#475569', null, 0);
      vPoly(c, [[66, 42], [113, 18], [160, 42]], '#cbd5e1', '#171928', 2);
      vRoundRect(c, 66, 42, 94, H * 0.48, 2, '#e2e8f0', '#171928', 2);
      for (let i = 0; i < 4; i++) vLine(c, 78 + i * 23, 44, 78 + i * 23, H * 0.88, '#64748b', 3);
      vCircle(c, 113, 68, 17, '#f5b932', '#171928', 2);
      c.fillStyle = '#1d4ed8'; c.fillRect(0, H * 0.78, W, H * 0.22);
      break;
    }
    case 7: { // Puerto
      c.fillStyle = '#1e293b'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#0f3460'; c.fillRect(0, H * 0.68, W, H * 0.32);
      vPoly(c, [[24, H * 0.68], [202, H * 0.68], [184, H * 0.88], [38, H * 0.88]], '#dc2626', '#171928', 2);
      vRoundRect(c, 42, H * 0.48, 44, 24, 2, '#eab308', '#171928', 2);
      vRoundRect(c, 88, H * 0.48, 44, 24, 2, '#38bdf8', '#171928', 2);
      vRoundRect(c, 140, H * 0.36, 36, 36, 2, '#e2e8f0', '#171928', 2);
      break;
    }
    case 8: { // Alta Seguridad
      c.fillStyle = '#111827'; c.fillRect(0, 0, W, H);
      vRoundRect(c, 20, 22, W - 40, H - 36, 6, '#334155', '#090d16', 2.4);
      vCircle(c, W * 0.5, H * 0.52, 34, '#64748b', '#090d16', 2.4);
      vCircle(c, W * 0.5, H * 0.52, 16, '#f5b932', '#090d16', 2);
      vLine(c, 22, H - 22, W - 22, H - 22, '#f5b932', 5);
      break;
    }
    default: { // Subasta Imperial
      const sky = c.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#1e1b4b'); sky.addColorStop(1, '#312e81');
      c.fillStyle = sky; c.fillRect(0, 0, W, H);
      vPoly(c, [[48, 50], [113, 14], [178, 50]], '#f5b932', '#171928', 2);
      vRoundRect(c, 42, 50, 142, H * 0.58, 3, '#f8fafc', '#171928', 2);
      for (let i = 0; i < 4; i++) vRoundRect(c, 58 + i * 32, 56, 12, H * 0.5, 2, '#cbd5e1', '#171928', 1.6);
      vCircle(c, 113, 34, 9, '#fef08a', '#171928', 1.6);
      break;
    }
  }
}

function drawChapterMapCanvas(cv, chapters, currentChapter, selectedChapter, time = 0) {
  const prep = prepareHiDpiCanvas(cv, 760, 140);
  if (!prep) return;
  const { c, W, H } = prep;
  c.fillStyle = '#141624';
  c.fillRect(0, 0, W, H);
}

// ============================================================================
// 3. ESCENARIO DE SUBASTA VECTORIAL (EXTERIOR, PERSIANA CORRUGADA, FASES)
// ============================================================================
const ZONE_ROOM_THEMES = [
  { ext: '#8b91a6', extFloor: '#2d3142', wall: '#37394a', wall2: '#2d2f3f', floor: '#656577', pattern: 'cinder' },
  { ext: '#8ea3b8', extFloor: '#333b4a', wall: '#3d4558', wall2: '#313748', floor: '#727587', pattern: 'brick' },
  { ext: '#64839c', extFloor: '#1f2b38', wall: '#273a4c', wall2: '#1f2f3f', floor: '#556578', pattern: 'ribs' },
  { ext: '#7e798d', extFloor: '#282538', wall: '#3c354b', wall2: '#2f293c', floor: '#6d6272', pattern: 'brick' },
  { ext: '#9a8e82', extFloor: '#2f2a29', wall: '#473e3c', wall2: '#38302f', floor: '#7b716b', pattern: 'tiles' },
  { ext: '#748194', extFloor: '#1c222e', wall: '#283142', wall2: '#1e2534', floor: '#5a667a', pattern: 'steel' },
  { ext: '#5c7c99', extFloor: '#1a2736', wall: '#22384f', wall2: '#192b3e', floor: '#6c5a47', pattern: 'plank' },
  { ext: '#6b5c8a', extFloor: '#211b33', wall: '#31234d', wall2: '#251a3b', floor: '#4f3a65', pattern: 'tiles' },
  { ext: '#a38d6f', extFloor: '#322920', wall: '#4b3d2f', wall2: '#3a2f24', floor: '#85735c', pattern: 'tiles' },
  { ext: '#5e657c', extFloor: '#1c1f2e', wall: '#2c3044', wall2: '#212436', floor: '#52586e', pattern: 'baffle' }
];

function drawLocationBackground(c, W, H, locId, time = 0, eraId = 'era1', extra = {}) {
  setVectorMode(c);
  const shutterPos = typeof extra.shutterPos === 'number' ? extra.shutterPos : 0.42;
  const phase = extra.phase || 'inspect';
  const unitLabel = extra.unitLabel || `Unit B-${10 + (locId * 7) % 89}`;
  const rangeText = extra.rangeText || '';
  const gavelText = extra.gavelText || '';
  const speechTip = extra.speechTip || '';
  const revealedCount = extra.revealedCount || 0;
  const totalCount = extra.totalCount || 0;
  const theme = ZONE_ROOM_THEMES[(Math.max(0, Number(locId) || 0)) % ZONE_ROOM_THEMES.length];

  // Pared exterior con paneles verticales y degradado suave
  const extGrad = c.createLinearGradient(0, 0, 0, H);
  extGrad.addColorStop(0, theme.ext);
  extGrad.addColorStop(1, '#686f85');
  c.fillStyle = extGrad;
  c.fillRect(0, 0, W, H);
  for (let x = Math.round(W * 0.14); x < W; x += Math.round(W * 0.18)) {
    vLine(c, x, 0, x, H, 'rgba(20, 22, 36, 0.22)', 1.6);
    vLine(c, x + 2, 0, x + 2, H, 'rgba(255, 255, 255, 0.10)', 1);
  }
  vRoundRect(c, W * 0.17, -6, 32, 18, 6, '#1f2233', null, 0);
  vRoundRect(c, W * 0.72, -6, 32, 18, 6, '#1f2233', null, 0);

  // Suelo exterior inferior texturizado
  const outerFloorY = Math.round(H * 0.87);
  c.fillStyle = theme.extFloor;
  c.fillRect(0, outerFloorY, W, H - outerFloorY);
  vLine(c, 0, outerFloorY, W, outerFloorY, '#171928', 2.4);

  // Marco interior del trastero
  const uX = Math.round(W * 0.08);
  const uY = Math.round(H * 0.12);
  const uW = Math.round(W * 0.84);
  const uH = outerFloorY - uY;
  const floorInY = Math.round(uY + uH * 0.62);

  // Pared interior con textura temática por distrito
  const inWallGrad = c.createLinearGradient(uX, uY, uX, floorInY);
  inWallGrad.addColorStop(0, theme.wall2);
  inWallGrad.addColorStop(1, theme.wall);
  c.fillStyle = inWallGrad;
  c.fillRect(uX, uY, uW, floorInY - uY);

  if (theme.pattern === 'cinder' || theme.pattern === 'brick') {
    const rowH = theme.pattern === 'brick' ? 18 : 26;
    const colW = theme.pattern === 'brick' ? 42 : 58;
    for (let y = uY + rowH, row = 0; y < floorInY; y += rowH, row++) {
      vLine(c, uX, y, uX + uW, y, 'rgba(0,0,0,0.16)', 1.2);
      const offset = (row % 2) * (colW * 0.5);
      for (let x = uX + offset; x < uX + uW; x += colW) {
        vLine(c, x, y - rowH, x, y, 'rgba(255,255,255,0.04)', 1.1);
      }
    }
  } else if (theme.pattern === 'steel' || theme.pattern === 'ribs') {
    for (let x = uX + 22; x < uX + uW; x += 26) {
      vLine(c, x, uY, x, floorInY, 'rgba(0,0,0,0.22)', 2);
      vLine(c, x + 2, uY, x + 2, floorInY, 'rgba(255,255,255,0.07)', 1.2);
    }
  } else if (theme.pattern === 'baffle') {
    for (let x = uX + 20; x < uX + uW - 14; x += 36) {
      vRoundRect(c, x, uY + 14, 22, floorInY - uY - 24, 3, 'rgba(0,0,0,0.16)', 'rgba(255,255,255,0.05)', 1);
    }
  } else {
    for (let x = uX + 34; x < uX + uW; x += 48) {
      vLine(c, x, uY, x, floorInY, 'rgba(255,255,255,0.06)', 1.4);
    }
  }

  // Suelo interior con sombreado de profundidad y juntas
  const inFloorGrad = c.createLinearGradient(0, floorInY, 0, uY + uH);
  inFloorGrad.addColorStop(0, theme.floor);
  inFloorGrad.addColorStop(1, '#4b4c5e');
  c.fillStyle = inFloorGrad;
  c.fillRect(uX, floorInY, uW, uY + uH - floorInY);
  c.fillStyle = 'rgba(0,0,0,0.18)';
  c.fillRect(uX, floorInY, uW, 7);
  for (let i = 1; i <= 5; i++) {
    const fx = uX + (uW * i) / 6;
    vLine(c, fx, floorInY, fx + (fx - W * 0.5) * 0.16, uY + uH, 'rgba(20, 22, 36, 0.2)', 1.2);
  }
  vLine(c, uX, floorInY, uX + uW, floorInY, 'rgba(20, 22, 36, 0.42)', 1.8);

  // Bombilla interior visible en fase de revelación
  if (phase === 'result') {
    vCircle(c, W * 0.5, uY + 34, 7.5, '#fef08a', '#171928', 1.4);
    const roomGlow = c.createRadialGradient(W * 0.5, uY + 40, 12, W * 0.5, uY + 125, uW * 0.6);
    roomGlow.addColorStop(0, 'rgba(254, 240, 138, 0.22)');
    roomGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
    c.fillStyle = roomGlow;
    c.fillRect(uX, uY, uW, uH);
  }

  // Marco metálico del trastero con rieles laterales
  vRoundRect(c, uX - 5, uY, 7, uH, 2, '#34394f', '#171928', 1.5);
  vRoundRect(c, uX + uW - 2, uY, 7, uH, 2, '#34394f', '#171928', 1.5);
  vRoundRect(c, uX, uY, uW, uH, 2, null, '#1d2030', 3.5);

  // Etiqueta naranja superior centrada ("Unit B-24")
  c.font = '800 15px "Plus Jakarta Sans", sans-serif';
  const badgeW = Math.max(124, c.measureText(unitLabel).width + 38);
  vRoundRect(c, W * 0.5 - badgeW * 0.5, Math.round(uY - 22), badgeW, 34, 9, '#f97316', '#171928', 2.4);
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.fillText(unitLabel, W * 0.5, Math.round(uY + 0));

  c.__unitFrame = { uX, uY, uW, uH, outerFloorY, shutterPos, phase, rangeText, gavelText, speechTip, revealedCount, totalCount };
}

function drawUnitShutterAndOverlay(c, W, H, extra = {}) {
  const f = c.__unitFrame;
  if (!f) return;
  const { uX, uY, uW, uH, outerFloorY } = f;
  const shutterPos = typeof extra.shutterPos === 'number' ? extra.shutterPos : f.shutterPos;

  // Persiana metálica corrugada con degradado cilíndrico y sombra sobre la cámara
  if (shutterPos > 0.02) {
    const shH = Math.round(uH * Math.min(1, shutterPos));
    c.fillStyle = 'rgba(8, 10, 18, 0.34)';
    c.fillRect(uX + 2, uY + shH, uW - 4, 8);
    const shGrad = c.createLinearGradient(uX, uY, uX + uW, uY);
    shGrad.addColorStop(0, '#969eb3');
    shGrad.addColorStop(0.5, '#bec5d6');
    shGrad.addColorStop(1, '#9299ae');
    vRoundRect(c, uX + 2, uY + 2, uW - 4, shH - 2, 1, shGrad, '#1d2030', 2.4);
    for (let ry = uY + 18; ry < uY + shH - 12; ry += 16) {
      vLine(c, uX + 4, ry, uX + uW - 4, ry, 'rgba(30, 34, 54, 0.36)', 1.8);
      vLine(c, uX + 4, ry + 2, uX + uW - 4, ry + 2, 'rgba(255, 255, 255, 0.22)', 1);
    }
    if (shH > 28) {
      const hW = Math.min(84, uW * 0.14);
      vRoundRect(c, W * 0.5 - hW * 0.5, uY + shH - 17, hW, 8, 4, '#2d3145', '#141624', 1.2);
    }
    if (extra.gavelText && shutterPos > 0.72) {
      c.save();
      c.font = '800 30px "Plus Jakarta Sans", sans-serif';
      c.textAlign = 'center';
      c.lineWidth = 6;
      c.strokeStyle = '#141624';
      c.strokeText(extra.gavelText, W * 0.5, uY + shH * 0.46);
      c.fillStyle = '#fde047';
      c.fillText(extra.gavelText, W * 0.5, uY + shH * 0.46);
      c.restore();
    }
  }

  // Globo de consejo en Revelación (Screenshot 4)
  if (extra.phase === 'result' && extra.speechTip) {
    c.save();
    const bx = uX + 18;
    const by = uY + 18;
    const bw = Math.min(290, uW * 0.44);
    const bh = 66;
    vRoundRect(c, bx, by, bw, bh, 12, '#ffffff', '#171928', 2);
    vPoly(c, [[bx + 28, by + bh], [bx + 36, by + bh + 10], [bx + 44, by + bh]], '#ffffff', '#171928', 1.8);
    c.fillStyle = '#111827';
    c.font = '700 11.5px "Plus Jakarta Sans", sans-serif';
    c.textAlign = 'left';
    const words = String(extra.speechTip).split(' ');
    let line = '', lineY = by + 20;
    words.forEach(w => {
      const test = line ? `${line} ${w}` : w;
      if (c.measureText(test).width > bw - 22) {
        c.fillText(line, bx + 12, lineY);
        line = w;
        lineY += 15;
      } else line = test;
    });
    if (line) c.fillText(line, bx + 12, lineY);
    c.restore();
  }

  // Pastilla inferior izquierda: ubicación y rango de valor
  if (extra.rangeText) {
    c.save();
    c.font = '700 12px "Plus Jakarta Sans", sans-serif';
    const rw = c.measureText(extra.rangeText).width + 28;
    const rx = 20;
    const ry = outerFloorY + Math.round((H - outerFloorY) * 0.5) - 15;
    vRoundRect(c, rx, ry, rw, 30, 12, '#141624', '#2e324f', 1.5);
    c.fillStyle = '#f8fafc';
    c.textAlign = 'left';
    c.fillText(extra.rangeText, rx + 14, ry + 19.5);
    c.restore();
  }

  // Barras amarillas inferiores de progreso / vistos
  const dashY = outerFloorY + Math.round((H - outerFloorY) * 0.5);
  vRoundRect(c, W * 0.44 - 30, dashY - 2, 60, 4, 2, '#f5b932', null, 0);
  vRoundRect(c, W * 0.66 - 30, dashY - 2, 60, 4, 2, (extra.revealedCount > 0 ? '#10d88b' : '#f5b932'), null, 0);
}

// ============================================================================
// 4. CAJAS ? DE CARTÓN, CAJAS FUERTES, DESTELLOS Y LINTERNA
// ============================================================================
function drawMysteryBoxPx(c, cx, cy, size, time = 0) {
  setVectorMode(c);
  const s = size * 0.54;
  c.save();
  c.translate(cx, cy);
  vEllipse(c, 0, s * 0.86, s * 0.86, s * 0.18, 'rgba(0,0,0,0.42)', null, 0);
  const boxGrad = c.createLinearGradient(-s * 0.8, -s * 0.7, s * 0.8, s * 0.7);
  boxGrad.addColorStop(0, '#cf9b63');
  boxGrad.addColorStop(1, '#a87442');
  vRoundRect(c, -s * 0.88, -s * 0.78, s * 1.76, s * 1.56, 5, boxGrad, '#171928', 2.4);
  vRoundRect(c, -s * 0.90, -s * 0.80, s * 1.80, s * 0.34, 4, '#dda974', '#171928', 2);
  vLine(c, -s * 0.82, -s * 0.46, s * 0.82, -s * 0.46, 'rgba(255,255,255,0.2)', 1.2);
  vRoundRect(c, -s * 0.17, -s * 0.80, s * 0.34, s * 0.95, 2, '#f0d8b6', '#171928', 1.4);
  c.fillStyle = '#4a2e14';
  c.font = `800 ${Math.round(s * 0.68)}px "Plus Jakarta Sans", sans-serif`;
  c.textAlign = 'center';
  c.fillText('?', 0, s * 0.48);
  c.restore();
}

function drawSafeIllustration(c, cx, cy, size, time = 0) {
  setVectorMode(c);
  const s = size * 0.55;
  c.save();
  c.translate(cx, cy);
  vEllipse(c, 0, s * 0.92, s * 0.9, s * 0.18, 'rgba(0,0,0,0.45)', null, 0);
  const aura = c.createRadialGradient(0, 0, s * 0.1, 0, 0, s * 1.55);
  aura.addColorStop(0, 'rgba(234, 179, 8, 0.35)');
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = aura;
  c.beginPath(); c.arc(0, 0, s * 1.55, 0, Math.PI * 2); c.fill();

  vRoundRect(c, -s * 0.88, -s * 0.88, s * 1.76, s * 1.76, 8, vMetalGrad(c, -s, -s, s, s, '#5b687d', '#1e293b'), INK, 2.4);
  vRoundRect(c, -s * 0.68, -s * 0.68, s * 1.36, s * 1.36, 5, '#0f172a', '#eab308', 2);
  vLine(c, -s * 0.56, -s * 0.54, s * 0.56, -s * 0.54, 'rgba(255,255,255,0.18)', 1.5);
  vRoundRect(c, -s * 0.94, -s * 0.5, s * 0.14, s * 0.3, 2, '#eab308', INK, 1.5);
  vRoundRect(c, -s * 0.94, s * 0.2, s * 0.14, s * 0.3, 2, '#eab308', INK, 1.5);
  const rot = time * 0.7;
  vCircle(c, 0, 0, s * 0.34, vGoldGrad(c, -s * 0.3, -s * 0.3, s * 0.3, s * 0.3), INK, 2);
  vCircle(c, 0, 0, s * 0.14, '#0f172a', '#fef08a', 1.5);
  for (let i = 0; i < 4; i++) {
    const a = rot + i * (Math.PI / 2);
    vLine(c, Math.cos(a) * s * 0.14, Math.sin(a) * s * 0.14, Math.cos(a) * s * 0.34, Math.sin(a) * s * 0.34, INK, 2);
  }
  c.restore();
}

function drawJackpotGlintPx(c, cx, cy, size, time = 0) {
  c.save();
  const r = size * (0.28 + 0.06 * Math.sin(time * 5));
  c.translate(cx, cy - size * 0.36);
  c.rotate(time * 0.8);
  vPoly(c, [[0, -r], [r * 0.25, -r * 0.25], [r, 0], [r * 0.25, r * 0.25], [0, r], [-r * 0.25, r * 0.25], [-r, 0], [-r * 0.25, -r * 0.25]], '#fef08a', INK, 1.2);
  c.restore();
}

function drawFakeCluePx(c, cx, cy, size, time = 0) {
  c.save();
  const pulse = 0.85 + 0.15 * Math.sin(time * 6);
  c.translate(cx + size * 0.34, cy - size * 0.34);
  c.scale(pulse, pulse);
  vCircle(c, 0, 0, 10, '#ef4444', INK, 1.8);
  c.fillStyle = '#fff';
  c.font = 'bold 12px Plus Jakarta Sans, sans-serif';
  c.textAlign = 'center';
  c.fillText('!', 0, 4);
  c.restore();
}

function drawHiddenGlintPx(c, cx, cy, time = 0) {
  const a = 0.28 + 0.45 * Math.abs(Math.sin(time * 2.4 + cx * 0.03));
  c.save();
  c.globalAlpha = a;
  vCircle(c, cx, cy, 4.5, '#bae6fd', null, 0);
  vCircle(c, cx, cy, 10, 'rgba(186, 230, 253, 0.25)', null, 0);
  c.restore();
}

function drawTouchFlashlightHandle(c, x, y, lightX, lightY, time = 0) {
  c.save();
  const ang = Math.atan2(lightY - y, lightX - x);
  c.translate(x, y);
  c.rotate(ang);
  vRoundRect(c, -22, -7, 22, 14, 4, '#334155', INK, 2);
  vRoundRect(c, -2, -10, 12, 20, 3, '#eab308', INK, 2);
  vCircle(c, 11, 0, 4 + Math.sin(time * 8) * 0.8, '#e0f2fe', null, 0);
  c.restore();
}

// ============================================================================
// 5. LAS 112 ILUSTRACIONES VECTORIALES NÍTIDAS (POR CLAVE EXACTA)
// ============================================================================
function drawItemIllustration(c, key, cx, cy, size, time = 0, glowCol = null, showAura = false) {
  setVectorMode(c);
  const s = Math.max(13, size * 0.52);
  c.save();
  c.translate(cx, cy);

  if (showAura || glowCol) {
    const col = glowCol || 'rgba(186, 230, 253, 0.42)';
    const g = c.createRadialGradient(0, 0, s * 0.15, 0, 0, s * 1.5);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = 0.48;
    c.fillStyle = g;
    c.beginPath(); c.arc(0, 0, s * 1.5, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;
  }

  // Sombra de contacto en suelo y reflejo especular superior sutil
  vEllipse(c, 0, s * 0.87, s * 0.78, s * 0.18, 'rgba(0,0,0,0.48)', null, 0);
  if (showAura) {
    vEllipse(c, 0, -s * 0.35, s * 0.56, s * 0.14, 'rgba(255,255,255,0.08)', null, 0);
  }

  switch (key) {
    // ---------- ELECTRÓNICA (19) ----------
    case 'gpu':
      vRoundRect(c, -s*0.92, -s*0.46, s*1.84, s*0.92, 5, '#1e293b', INK, 2);
      vCircle(c, -s*0.42, 0, s*0.32, '#0f172a', '#bae6fd', 1.6);
      vCircle(c, s*0.35, 0, s*0.32, '#0f172a', '#bae6fd', 1.6);
      vCircle(c, -s*0.42, 0, s*0.1, '#38bdf8', INK, 1);
      vCircle(c, s*0.35, 0, s*0.1, '#38bdf8', INK, 1);
      vRoundRect(c, -s*0.65, s*0.44, s*0.9, s*0.14, 2, '#eab308', INK, 1.4);
      break;
    case 'handheld':
      vRoundRect(c, -s*0.92, -s*0.46, s*1.84, s*0.92, 12, '#334155', INK, 2);
      vRoundRect(c, -s*0.52, -s*0.34, s*1.04, s*0.68, 4, '#0ea5e9', INK, 1.6);
      vCircle(c, -s*0.72, 0, s*0.12, '#f8fafc', INK, 1.4);
      vCircle(c, s*0.72, -s*0.1, s*0.09, '#ef4444', INK, 1.2);
      vCircle(c, s*0.72, s*0.14, s*0.09, '#10b981', INK, 1.2);
      break;
    case 'camera':
      vRoundRect(c, -s*0.86, -s*0.48, s*1.72, s*1.05, 7, '#1e293b', INK, 2);
      vRoundRect(c, -s*0.35, -s*0.68, s*0.7, s*0.24, 4, '#475569', INK, 1.8);
      vCircle(c, 0, s*0.04, s*0.4, '#0f172a', '#cbd5e1', 2);
      vCircle(c, 0, s*0.04, s*0.24, '#38bdf8', INK, 1.4);
      vCircle(c, -s*0.08, -s*0.04, s*0.07, '#ffffff', null, 0);
      break;
    case 'synth':
      vRoundRect(c, -s*0.95, -s*0.52, s*1.9, s*1.04, 5, '#312e81', INK, 2);
      vRoundRect(c, -s*0.84, s*0.02, s*1.68, s*0.42, 3, '#f8fafc', INK, 1.5);
      for (let i = -3; i <= 3; i++) if (i !== 0) vRoundRect(c, i * s*0.21 - s*0.05, s*0.02, s*0.1, s*0.25, 1, '#0f172a', null, 0);
      vCircle(c, -s*0.55, -s*0.24, s*0.1, '#ef4444', INK, 1);
      vCircle(c, -s*0.2, -s*0.24, s*0.1, '#facc15', INK, 1);
      vRoundRect(c, s*0.1, -s*0.34, s*0.7, s*0.22, 2, '#10b981', INK, 1.2);
      break;
    case 'monitor':
      vRoundRect(c, -s*0.92, -s*0.68, s*1.84, s*1.1, 6, '#1e293b', INK, 2);
      vRoundRect(c, -s*0.8, -s*0.56, s*1.6, s*0.86, 3, '#0284c7', INK, 1.5);
      vPoly(c, [[-s*0.2, s*0.42], [s*0.2, s*0.42], [s*0.35, s*0.76], [-s*0.35, s*0.76]], '#64748b', INK, 1.8);
      break;
    case 'server':
      vRoundRect(c, -s*0.58, -s*0.88, s*1.16, s*1.76, 5, '#0f172a', '#64748b', 2);
      for (let i = -2; i <= 2; i++) {
        vRoundRect(c, -s*0.44, i * s*0.3 - s*0.08, s*0.88, s*0.2, 2, '#1e293b', INK, 1.2);
        vCircle(c, s*0.3, i * s*0.3 + s*0.02, s*0.05, i % 2 === 0 ? '#10b981' : '#38bdf8', null, 0);
      }
      break;
    case 'turntable':
      vRoundRect(c, -s*0.9, -s*0.62, s*1.8, s*1.24, 6, '#78350f', INK, 2);
      vCircle(c, -s*0.16, 0, s*0.52, '#0f172a', '#cbd5e1', 1.6);
      vCircle(c, -s*0.16, 0, s*0.16, '#eab308', INK, 1.2);
      vLine(c, s*0.64, -s*0.4, s*0.22, s*0.12, '#e2e8f0', 2.5);
      break;
    case 'drone':
      vLine(c, -s*0.7, -s*0.45, s*0.7, s*0.45, '#475569', 3.5);
      vLine(c, -s*0.7, s*0.45, s*0.7, -s*0.45, '#475569', 3.5);
      for (const [rx, ry] of [[-s*0.68,-s*0.44],[s*0.68,-s*0.44],[-s*0.68,s*0.44],[s*0.68,s*0.44]]) {
        vCircle(c, rx, ry, s*0.26, 'rgba(186,230,253,0.22)', '#bae6fd', 1.5);
        vCircle(c, rx, ry, s*0.08, '#eab308', INK, 1);
      }
      vRoundRect(c, -s*0.26, -s*0.22, s*0.52, s*0.44, 6, '#f8fafc', INK, 2);
      break;
    case 'vr_headset':
      vRoundRect(c, -s*0.86, -s*0.42, s*1.72, s*0.84, 14, '#e2e8f0', INK, 2);
      vRoundRect(c, -s*0.68, -s*0.26, s*1.36, s*0.52, 8, '#0f172a', '#38bdf8', 1.6);
      vLine(c, -s*0.5, 0, s*0.5, 0, '#38bdf8', 2);
      break;
    case 'smartwatch':
      vRoundRect(c, -s*0.26, -s*0.92, s*0.52, s*1.84, 5, '#334155', INK, 1.8);
      vRoundRect(c, -s*0.44, -s*0.46, s*0.88, s*0.92, 9, '#0f172a', '#cbd5e1', 2);
      vCircle(c, 0, 0, s*0.24, null, '#34d399', 2);
      break;
    case 'crt_tv':
      vRoundRect(c, -s*0.86, -s*0.58, s*1.72, s*1.26, 8, '#78350f', INK, 2);
      vRoundRect(c, -s*0.7, -s*0.44, s*1.12, s*0.96, 8, '#38bdf8', INK, 1.8);
      vLine(c, -s*0.2, -s*0.58, -s*0.48, -s*0.92, '#cbd5e1', 2);
      vLine(c, s*0.1, -s*0.58, s*0.38, -s*0.92, '#cbd5e1', 2);
      vCircle(c, s*0.62, -s*0.18, s*0.1, '#eab308', INK, 1.2);
      break;
    case 'walkman':
      vRoundRect(c, -s*0.56, -s*0.74, s*1.12, s*1.48, 6, '#2563eb', INK, 2);
      vRoundRect(c, -s*0.36, -s*0.44, s*0.72, s*0.54, 3, '#0f172a', '#cbd5e1', 1.4);
      vCircle(c, -s*0.16, -s*0.18, s*0.1, '#f8fafc', INK, 1);
      vCircle(c, s*0.16, -s*0.18, s*0.1, '#f8fafc', INK, 1);
      break;
    case 'oscilloscope':
      vRoundRect(c, -s*0.92, -s*0.64, s*1.84, s*1.28, 5, '#475569', INK, 2);
      vRoundRect(c, -s*0.74, -s*0.48, s*0.96, s*0.94, 4, '#022c22', INK, 1.6);
      c.beginPath();
      c.moveTo(-s*0.68, 0);
      c.quadraticCurveTo(-s*0.45, -s*0.36, -s*0.26, 0);
      c.quadraticCurveTo(-s*0.06, s*0.36, s*0.16, 0);
      c.strokeStyle = '#34d399'; c.lineWidth = 2; c.stroke();
      vCircle(c, s*0.56, -s*0.25, s*0.14, '#eab308', INK, 1.2);
      vCircle(c, s*0.56, s*0.2, s*0.14, '#cbd5e1', INK, 1.2);
      break;
    case 'mixer':
      vRoundRect(c, -s*0.92, -s*0.68, s*1.84, s*1.36, 5, '#1e293b', INK, 2);
      for (let i = -2; i <= 2; i++) {
        vLine(c, i*s*0.32, -s*0.42, i*s*0.32, s*0.46, '#0f172a', 3);
        vRoundRect(c, i*s*0.32 - s*0.1, (i % 2 === 0 ? -s*0.18 : s*0.14), s*0.2, s*0.16, 2, i === 0 ? '#ef4444' : '#bae6fd', INK, 1.2);
      }
      break;
    case 'projector':
      vRoundRect(c, -s*0.84, -s*0.46, s*1.52, s*0.92, 6, '#e2e8f0', INK, 2);
      vCircle(c, s*0.48, 0, s*0.32, '#0f172a', '#64748b', 2);
      vCircle(c, s*0.48, 0, s*0.16, '#bae6fd', null, 0);
      vPoly(c, [[s*0.74, -s*0.12], [s*1.05, -s*0.42], [s*1.05, s*0.42], [s*0.74, s*0.12]], 'rgba(186,230,253,0.35)', null, 0);
      break;
    case 'amp_tube':
      vRoundRect(c, -s*0.88, -s*0.14, s*1.76, s*0.78, 5, '#451a03', INK, 2);
      for (let i = -1; i <= 1; i++) {
        vRoundRect(c, i*s*0.48 - s*0.14, -s*0.7, s*0.28, s*0.58, 8, 'rgba(251,146,60,0.4)', '#cbd5e1', 1.6);
        vCircle(c, i*s*0.48, -s*0.42, s*0.09, '#fb923c', null, 0);
      }
      break;
    case 'ebook':
      vRoundRect(c, -s*0.64, -s*0.84, s*1.28, s*1.68, 8, '#334155', INK, 2);
      vRoundRect(c, -s*0.5, -s*0.68, s*1.0, s*1.26, 3, '#f1f5f9', INK, 1.4);
      vLine(c, -s*0.34, -s*0.4, s*0.34, -s*0.4, '#475569', 2);
      vLine(c, -s*0.34, -s*0.15, s*0.24, -s*0.15, '#475569', 2);
      vLine(c, -s*0.34, s*0.1, s*0.34, s*0.1, '#475569', 2);
      break;
    case 'modem_retro':
      vRoundRect(c, -s*0.92, -s*0.26, s*1.84, s*0.78, 5, '#cbd5e1', INK, 2);
      vLine(c, -s*0.6, -s*0.26, -s*0.7, -s*0.86, '#475569', 3);
      for (let i = -2; i <= 2; i++) vCircle(c, i*s*0.26, s*0.12, s*0.07, i === 0 ? '#10b981' : '#ef4444', INK, 1);
      break;
    case 'thermal_cam':
      vRoundRect(c, -s*0.48, -s*0.72, s*0.96, s*0.74, 5, '#f59e0b', INK, 2);
      vRoundRect(c, -s*0.2, 0, s*0.4, s*0.74, 4, '#1e293b', INK, 2);
      vCircle(c, 0, -s*0.35, s*0.22, '#0f172a', '#ef4444', 1.8);
      break;

    // ---------- ANTIGÜEDADES (19) ----------
    case 'amphora':
      vEllipse(c, 0, s*0.12, s*0.48, s*0.66, '#b45309', INK, 2);
      vRoundRect(c, -s*0.22, -s*0.82, s*0.44, s*0.36, 3, '#d97706', INK, 1.8);
      vLine(c, -s*0.22, -s*0.6, -s*0.58, -s*0.2, '#b45309', 3.5);
      vLine(c, s*0.22, -s*0.6, s*0.58, -s*0.2, '#b45309', 3.5);
      vLine(c, -s*0.42, s*0.05, s*0.42, s*0.05, '#fef08a', 2);
      break;
    case 'sword':
      c.rotate(-0.45);
      vPoly(c, [[0, -s*0.95], [s*0.14, -s*0.65], [s*0.1, s*0.45], [-s*0.1, s*0.45], [-s*0.14, -s*0.65]], vMetalGrad(c, -s*0.1, -s, s*0.1, s*0.4), INK, 2);
      vRoundRect(c, -s*0.44, s*0.42, s*0.88, s*0.16, 3, vGoldGrad(c, -s*0.4, 0, s*0.4, 0), INK, 1.8);
      vRoundRect(c, -s*0.09, s*0.58, s*0.18, s*0.34, 2, '#78350f', INK, 1.6);
      break;
    case 'compass':
      vCircle(c, 0, s*0.06, s*0.66, vGoldGrad(c, -s*0.6, -s*0.6, s*0.6, s*0.6), INK, 2.2);
      vCircle(c, 0, s*0.06, s*0.48, '#fefce8', INK, 1.4);
      vPoly(c, [[0, -s*0.34], [s*0.1, s*0.06], [0, s*0.44], [-s*0.1, s*0.06]], '#ef4444', INK, 1.2);
      vCircle(c, 0, -s*0.72, s*0.14, null, '#eab308', 2.4);
      break;
    case 'pocketwatch':
      vCircle(c, 0, s*0.12, s*0.62, vGoldGrad(c, -s*0.5, -s*0.5, s*0.5, s*0.5), INK, 2.2);
      vCircle(c, 0, s*0.12, s*0.46, '#f8fafc', INK, 1.4);
      vLine(c, 0, s*0.12, 0, -s*0.18, INK, 2);
      vLine(c, 0, s*0.12, s*0.24, s*0.12, INK, 2);
      vCircle(c, 0, -s*0.64, s*0.14, null, '#eab308', 2.2);
      break;
    case 'armor':
      vPoly(c, [[-s*0.56,-s*0.7],[s*0.56,-s*0.7],[s*0.72,0],[s*0.44,s*0.78],[-s*0.44,s*0.78],[-s*0.72,0]], vMetalGrad(c, -s*0.6, -s*0.7, s*0.6, s*0.7), INK, 2.2);
      vLine(c, 0, -s*0.7, 0, s*0.78, '#475569', 2);
      vLine(c, -s*0.58, -s*0.12, s*0.58, -s*0.12, '#eab308', 2.4);
      break;
    case 'pendulum':
      vPoly(c, [[-s*0.48,-s*0.86],[s*0.48,-s*0.86],[s*0.62,s*0.86],[-s*0.62,s*0.86]], '#78350f', INK, 2.2);
      vCircle(c, 0, -s*0.42, s*0.32, '#fef9c3', INK, 1.6);
      vLine(c, 0, -s*0.08, s*0.18, s*0.48, '#eab308', 2.5);
      vCircle(c, s*0.18, s*0.52, s*0.18, '#eab308', INK, 1.6);
      break;
    case 'coin':
      vCircle(c, 0, 0, s*0.68, vGoldGrad(c, -s*0.6, -s*0.6, s*0.6, s*0.6), INK, 2.2);
      vCircle(c, 0, 0, s*0.48, null, '#fef08a', 1.6);
      vPoly(c, [[-s*0.22,s*0.16],[-s*0.22,-s*0.18],[0,-s*0.04],[s*0.22,-s*0.18],[s*0.22,s*0.16]], '#854d0e', INK, 1.2);
      break;
    case 'katana':
      c.rotate(-0.35);
      c.beginPath();
      c.moveTo(-s*0.92, 0);
      c.quadraticCurveTo(0, -s*0.22, s*0.92, -s*0.08);
      c.lineTo(s*0.84, s*0.06);
      c.quadraticCurveTo(0, -s*0.04, -s*0.92, s*0.14);
      c.closePath();
      c.fillStyle = vMetalGrad(c, -s, 0, s, 0); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
      vRoundRect(c, -s*0.95, -s*0.02, s*0.42, s*0.16, 2, '#991b1b', INK, 1.6);
      break;
    case 'gramophone':
      vRoundRect(c, -s*0.68, s*0.28, s*1.36, s*0.52, 4, '#78350f', INK, 2);
      vPoly(c, [[-s*0.1, s*0.28], [s*0.54, -s*0.78], [-s*0.54, -s*0.64]], vGoldGrad(c, -s*0.5, -s*0.7, s*0.5, s*0.2), INK, 2);
      vEllipse(c, 0, -s*0.72, s*0.54, s*0.22, '#facc15', INK, 1.8);
      break;
    case 'sextant':
      c.beginPath();
      c.moveTo(0, -s*0.72);
      c.lineTo(s*0.66, s*0.48);
      c.quadraticCurveTo(0, s*0.76, -s*0.66, s*0.48);
      c.closePath();
      c.fillStyle = 'rgba(234, 179, 8, 0.25)'; c.fill(); c.strokeStyle = '#eab308'; c.lineWidth = 3.5; c.stroke();
      vCircle(c, 0, -s*0.72, s*0.16, '#eab308', INK, 1.8);
      break;
    case 'chalice':
      vPoly(c, [[-s*0.5,-s*0.76],[s*0.5,-s*0.76],[s*0.28,-s*0.02],[-s*0.28,-s*0.02]], vGoldGrad(c, -s*0.5,-s*0.7,s*0.5,0), INK, 2);
      vRoundRect(c, -s*0.1, -s*0.02, s*0.2, s*0.56, 2, '#eab308', INK, 1.8);
      vRoundRect(c, -s*0.42, s*0.54, s*0.84, s*0.22, 4, '#eab308', INK, 1.8);
      vCircle(c, 0, -s*0.38, s*0.12, '#ef4444', INK, 1.2);
      break;
    case 'typewriter':
      vRoundRect(c, -s*0.84, -s*0.22, s*1.68, s*0.92, 7, '#334155', INK, 2);
      vRoundRect(c, -s*0.46, -s*0.82, s*0.92, s*0.64, 2, '#f8fafc', INK, 1.6);
      vRoundRect(c, -s*0.64, s*0.18, s*1.28, s*0.36, 3, '#0f172a', '#cbd5e1', 1.4);
      break;
    case 'lantern':
      vCircle(c, 0, -s*0.72, s*0.18, null, '#eab308', 2.4);
      vRoundRect(c, -s*0.42, -s*0.54, s*0.84, s*1.12, 8, 'rgba(186,230,253,0.35)', INK, 2);
      vCircle(c, 0, 0, s*0.22, '#e0f2fe', null, 0);
      vRoundRect(c, -s*0.5, s*0.56, s*1.0, s*0.22, 3, '#475569', INK, 1.8);
      break;
    case 'hourglass':
      vRoundRect(c, -s*0.56, -s*0.84, s*1.12, s*0.16, 3, '#eab308', INK, 1.8);
      vRoundRect(c, -s*0.56, s*0.68, s*1.12, s*0.16, 3, '#eab308', INK, 1.8);
      vPoly(c, [[-s*0.42,-s*0.68],[s*0.42,-s*0.68],[0,0],[s*0.42,s*0.68],[-s*0.42,s*0.68],[0,0]], 'rgba(186,230,253,0.38)', INK, 2);
      vPoly(c, [[-s*0.3,s*0.64],[s*0.3,s*0.64],[0,s*0.24]], '#facc15', null, 0);
      break;
    case 'shield':
      c.beginPath();
      c.moveTo(-s*0.68, -s*0.78);
      c.lineTo(s*0.68, -s*0.78);
      c.lineTo(s*0.62, s*0.12);
      c.quadraticCurveTo(0, s*0.88, 0, s*0.88);
      c.quadraticCurveTo(0, s*0.88, -s*0.62, s*0.12);
      c.closePath();
      c.fillStyle = vMetalGrad(c, -s*0.6, -s*0.7, s*0.6, s*0.8); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke();
      vLine(c, 0, -s*0.68, 0, s*0.72, '#eab308', 3);
      vLine(c, -s*0.54, -s*0.15, s*0.54, -s*0.15, '#eab308', 3);
      break;
    case 'telegraph':
      vRoundRect(c, -s*0.78, s*0.22, s*1.56, s*0.48, 4, '#78350f', INK, 2);
      vLine(c, -s*0.55, s*0.02, s*0.52, -s*0.28, '#eab308', 4);
      vCircle(c, s*0.54, -s*0.32, s*0.16, '#0f172a', INK, 1.6);
      break;
    case 'scroll':
      vRoundRect(c, -s*0.56, -s*0.72, s*1.12, s*1.44, 4, '#fef3c7', INK, 2);
      vRoundRect(c, -s*0.72, -s*0.8, s*1.44, s*0.2, 6, '#d97706', INK, 1.8);
      vRoundRect(c, -s*0.72, s*0.6, s*1.44, s*0.2, 6, '#d97706', INK, 1.8);
      vLine(c, -s*0.32, -s*0.32, s*0.32, -s*0.32, '#78350f', 2);
      vLine(c, -s*0.32, 0, s*0.24, 0, '#78350f', 2);
      break;
    case 'key_ornate':
      vCircle(c, -s*0.44, 0, s*0.34, null, '#eab308', 4);
      vCircle(c, -s*0.44, 0, s*0.34, null, INK, 1.5);
      vLine(c, -s*0.1, 0, s*0.78, 0, '#eab308', 5);
      vLine(c, s*0.46, 0, s*0.46, s*0.32, '#eab308', 4);
      vLine(c, s*0.72, 0, s*0.72, s*0.32, '#eab308', 4);
      break;
    case 'spyglass':
      c.rotate(-0.35);
      vRoundRect(c, -s*0.92, -s*0.16, s*0.64, s*0.32, 3, '#78350f', INK, 1.8);
      vRoundRect(c, -s*0.28, -s*0.22, s*0.58, s*0.44, 3, '#eab308', INK, 1.8);
      vRoundRect(c, s*0.3, -s*0.28, s*0.6, s*0.56, 3, '#facc15', INK, 1.8);
      vLine(c, s*0.88, -s*0.24, s*0.88, s*0.24, '#bae6fd', 3);
      break;

    // ---------- HERRAMIENTAS (19) ----------
    case 'drill':
      vRoundRect(c, -s*0.64, -s*0.54, s*1.08, s*0.58, 6, '#f59e0b', INK, 2);
      vRoundRect(c, -s*0.32, s*0.04, s*0.34, s*0.7, 4, '#1e293b', INK, 2);
      vPoly(c, [[s*0.44, -s*0.34], [s*0.96, -s*0.24], [s*0.44, -s*0.14]], '#cbd5e1', INK, 1.6);
      break;
    case 'toolbox':
      vRoundRect(c, -s*0.88, -s*0.38, s*1.76, s*1.06, 6, '#dc2626', INK, 2.2);
      vRoundRect(c, -s*0.34, -s*0.72, s*0.68, s*0.34, 4, null, '#cbd5e1', 3);
      vLine(c, -s*0.88, 0, s*0.88, 0, INK, 2);
      vRoundRect(c, -s*0.16, -s*0.08, s*0.32, s*0.18, 2, '#facc15', INK, 1.4);
      break;
    case 'laser':
      vRoundRect(c, -s*0.42, -s*0.44, s*0.84, s*1.06, 7, '#eab308', INK, 2);
      vCircle(c, 0, -s*0.14, s*0.22, '#0f172a', '#ef4444', 1.8);
      vLine(c, 0, -s*0.36, 0, -s*0.86, '#ef4444', 3);
      break;
    case 'saw':
      vRoundRect(c, -s*0.82, -s*0.6, s*1.12, s*0.76, 6, '#0284c7', INK, 2);
      vCircle(c, s*0.34, s*0.2, s*0.52, '#cbd5e1', INK, 2);
      vCircle(c, s*0.34, s*0.2, s*0.14, '#0f172a', null, 0);
      break;
    case 'welder':
      vRoundRect(c, -s*0.68, -s*0.54, s*1.36, s*1.22, 6, '#0369a1', INK, 2);
      vRoundRect(c, -s*0.48, -s*0.36, s*0.96, s*0.34, 3, '#0f172a', '#38bdf8', 1.4);
      vCircle(c, s*0.74, 0, s*0.18, '#fef08a', '#f97316', 2);
      break;
    case 'generator':
      vRoundRect(c, -s*0.78, -s*0.62, s*1.56, s*1.32, 6, '#dc2626', INK, 2);
      vRoundRect(c, -s*0.58, -s*0.42, s*0.68, s*0.74, 4, '#334155', INK, 1.8);
      vCircle(c, s*0.46, s*0.64, s*0.24, '#0f172a', '#cbd5e1', 1.8);
      break;
    case 'compressor':
      vRoundRect(c, -s*0.82, -s*0.18, s*1.64, s*0.82, 20, '#2563eb', INK, 2);
      vCircle(c, -s*0.25, -s*0.48, s*0.26, '#f8fafc', INK, 1.8);
      vLine(c, -s*0.25, -s*0.48, -s*0.12, -s*0.62, '#ef4444', 2);
      break;
    case 'wrenches':
      c.rotate(-0.4);
      vRoundRect(c, -s*0.14, -s*0.75, s*0.28, s*1.5, 4, vMetalGrad(c, -s*0.1, -s*0.7, s*0.1, s*0.7), INK, 2);
      vCircle(c, 0, -s*0.68, s*0.3, '#cbd5e1', INK, 2);
      vCircle(c, 0, -s*0.76, s*0.14, '#090d16', null, 0);
      break;
    case 'multimeter':
      vRoundRect(c, -s*0.56, -s*0.82, s*1.12, s*1.64, 8, '#eab308', INK, 2);
      vRoundRect(c, -s*0.4, -s*0.66, s*0.8, s*0.46, 3, '#a7f3d0', INK, 1.6);
      vCircle(c, 0, s*0.24, s*0.32, '#1e293b', '#cbd5e1', 1.6);
      vLine(c, 0, s*0.24, s*0.2, s*0.04, '#f8fafc', 2.4);
      break;
    case 'jackhammer':
      vRoundRect(c, -s*0.74, -s*0.82, s*1.48, s*0.24, 4, '#334155', INK, 1.8);
      vRoundRect(c, -s*0.28, -s*0.58, s*0.56, s*0.92, 5, '#f59e0b', INK, 2);
      vPoly(c, [[-s*0.1, s*0.34], [s*0.1, s*0.34], [0, s*0.94]], '#cbd5e1', INK, 1.8);
      break;
    case 'chainsaw':
      vRoundRect(c, -s*0.84, -s*0.38, s*0.88, s*0.76, 6, '#ea580c', INK, 2);
      vRoundRect(c, 0, -s*0.18, s*0.94, s*0.36, 12, '#cbd5e1', INK, 2);
      break;
    case 'grinder':
      vRoundRect(c, -s*0.82, -s*0.24, s*1.1, s*0.48, 8, '#0284c7', INK, 2);
      vCircle(c, s*0.42, 0, s*0.44, '#94a3b8', INK, 2);
      vCircle(c, s*0.42, 0, s*0.12, '#eab308', INK, 1.4);
      break;
    case 'caliper':
      vRoundRect(c, -s*0.86, -s*0.14, s*1.72, s*0.26, 2, vMetalGrad(c, -s, 0, s, 0), INK, 1.8);
      vPoly(c, [[-s*0.86, -s*0.14], [-s*0.86, s*0.72], [-s*0.64, s*0.4]], '#cbd5e1', INK, 1.8);
      vPoly(c, [[-s*0.22, -s*0.14], [-s*0.22, s*0.72], [0, s*0.4]], '#cbd5e1', INK, 1.8);
      break;
    case 'soldering_iron':
      c.rotate(-0.45);
      vRoundRect(c, -s*0.86, -s*0.16, s*0.9, s*0.32, 6, '#2563eb', INK, 2);
      vRoundRect(c, s*0.04, -s*0.08, s*0.62, s*0.16, 2, '#cbd5e1', INK, 1.6);
      vPoly(c, [[s*0.66, -s*0.08], [s*0.96, 0], [s*0.66, s*0.08]], '#fb923c', INK, 1.2);
      break;
    case 'torch':
      vRoundRect(c, -s*0.4, -s*0.2, s*0.64, s*0.96, 8, '#2563eb', INK, 2);
      vLine(c, 0, -s*0.2, s*0.46, -s*0.58, '#eab308', 4);
      vCircle(c, s*0.6, -s*0.68, s*0.18, '#38bdf8', null, 0);
      break;
    case 'hydraulic_jack':
      vRoundRect(c, -s*0.76, s*0.36, s*1.52, s*0.36, 4, '#dc2626', INK, 2);
      vRoundRect(c, -s*0.3, -s*0.28, s*0.6, s*0.66, 3, '#b91c1c', INK, 2);
      vRoundRect(c, -s*0.14, -s*0.78, s*0.28, s*0.52, 2, '#cbd5e1', INK, 1.6);
      break;
    case 'torque_gun':
      vRoundRect(c, -s*0.72, -s*0.52, s*1.32, s*0.46, 5, '#dc2626', INK, 2);
      vRoundRect(c, -s*0.22, -s*0.06, s*0.34, s*0.76, 4, '#1e293b', INK, 2);
      vRoundRect(c, s*0.6, -s*0.4, s*0.3, s*0.24, 2, '#cbd5e1', INK, 1.6);
      break;
    case 'bench_vice':
      vRoundRect(c, -s*0.78, s*0.32, s*1.56, s*0.4, 4, '#1d4ed8', INK, 2);
      vRoundRect(c, -s*0.62, -s*0.52, s*0.42, s*0.84, 3, '#2563eb', INK, 2);
      vRoundRect(c, s*0.18, -s*0.52, s*0.42, s*0.84, 3, '#2563eb', INK, 2);
      vLine(c, -s*0.2, -s*0.12, s*0.18, -s*0.12, '#cbd5e1', 4);
      break;
    case 'helmet_weld':
      vRoundRect(c, -s*0.64, -s*0.78, s*1.28, s*1.56, 18, '#1e293b', INK, 2.2);
      vRoundRect(c, -s*0.46, -s*0.34, s*0.92, s*0.44, 4, '#022c22', '#34d399', 1.8);
      break;

    // ---------- JUGUETES Y COLECCIÓN (19) ----------
    case 'robot':
      vRoundRect(c, -s*0.44, -s*0.72, s*0.88, s*0.54, 6, '#94a3b8', INK, 2);
      vRoundRect(c, -s*0.54, -s*0.12, s*1.08, s*0.8, 6, '#38bdf8', INK, 2);
      vCircle(c, -s*0.18, -s*0.45, s*0.1, '#fef08a', INK, 1.2);
      vCircle(c, s*0.18, -s*0.45, s*0.1, '#fef08a', INK, 1.2);
      vLine(c, 0, -s*0.72, 0, -s*0.95, '#eab308', 2.5);
      break;
    case 'cartridge':
      vRoundRect(c, -s*0.64, -s*0.76, s*1.28, s*1.52, 6, '#eab308', INK, 2);
      vRoundRect(c, -s*0.44, -s*0.52, s*0.88, s*0.78, 3, '#1e293b', INK, 1.4);
      vRoundRect(c, -s*0.4, s*0.48, s*0.8, s*0.2, 2, '#94a3b8', INK, 1.2);
      break;
    case 'train':
      vRoundRect(c, -s*0.82, -s*0.18, s*1.28, s*0.74, 5, '#059669', INK, 2);
      vRoundRect(c, -s*0.82, -s*0.62, s*0.56, s*0.46, 3, '#10b981', INK, 2);
      vRoundRect(c, s*0.18, -s*0.56, s*0.2, s*0.4, 2, '#0f172a', INK, 1.6);
      vCircle(c, -s*0.48, s*0.58, s*0.22, '#eab308', INK, 1.8);
      vCircle(c, s*0.14, s*0.58, s*0.22, '#eab308', INK, 1.8);
      break;
    case 'card':
      vRoundRect(c, -s*0.56, -s*0.82, s*1.12, s*1.64, 6, '#facc15', INK, 2);
      vRoundRect(c, -s*0.42, -s*0.64, s*0.84, s*0.74, 3, '#bae6fd', INK, 1.4);
      vCircle(c, 0, -s*0.27, s*0.22, '#ef4444', INK, 1.4);
      break;
    case 'arcade':
      vPoly(c, [[-s*0.52,-s*0.88],[s*0.52,-s*0.88],[s*0.66,s*0.84],[-s*0.66,s*0.84]], '#1d4ed8', INK, 2.2);
      vRoundRect(c, -s*0.4, -s*0.56, s*0.8, s*0.58, 3, '#0f172a', '#38bdf8', 1.6);
      vCircle(c, -s*0.18, s*0.2, s*0.09, '#ef4444', INK, 1.2);
      break;
    case 'plush':
      vCircle(c, -s*0.42, -s*0.58, s*0.24, '#b45309', INK, 1.8);
      vCircle(c, s*0.42, -s*0.58, s*0.24, '#b45309', INK, 1.8);
      vCircle(c, 0, -s*0.28, s*0.48, '#d97706', INK, 2);
      vEllipse(c, 0, s*0.38, s*0.46, s*0.42, '#b45309', INK, 2);
      vCircle(c, -s*0.16, -s*0.34, s*0.07, INK, null, 0);
      vCircle(c, s*0.16, -s*0.34, s*0.07, INK, null, 0);
      break;
    case 'nes':
      vRoundRect(c, -s*0.88, -s*0.42, s*1.76, s*0.92, 5, '#cbd5e1', INK, 2);
      vRoundRect(c, -s*0.88, -s*0.12, s*1.76, s*0.36, 0, '#475569', INK, 1.6);
      vRoundRect(c, -s*0.6, s*0.04, s*0.48, s*0.22, 2, '#0f172a', null, 0);
      break;
    case 'lego':
      vRoundRect(c, -s*0.78, -s*0.26, s*1.56, s*0.84, 4, '#ef4444', INK, 2);
      vRoundRect(c, -s*0.54, -s*0.5, s*0.36, s*0.24, 2, '#f87171', INK, 1.8);
      vRoundRect(c, s*0.18, -s*0.5, s*0.36, s*0.24, 2, '#f87171', INK, 1.8);
      break;
    case 'tamagotchi':
      vEllipse(c, 0, 0, s*0.64, s*0.8, '#ec4899', INK, 2.2);
      vRoundRect(c, -s*0.36, -s*0.32, s*0.72, s*0.54, 4, '#bef264', INK, 1.6);
      vCircle(c, -s*0.2, s*0.44, s*0.08, '#facc15', INK, 1.2);
      vCircle(c, 0, s*0.48, s*0.08, '#facc15', INK, 1.2);
      vCircle(c, s*0.2, s*0.44, s*0.08, '#facc15', INK, 1.2);
      break;
    case 'yoyo_gold':
      vCircle(c, 0, 0, s*0.62, vGoldGrad(c, -s*0.6,-s*0.6,s*0.6,s*0.6), INK, 2.2);
      vCircle(c, 0, 0, s*0.2, '#f8fafc', INK, 1.6);
      vLine(c, 0, -s*0.62, s*0.45, -s*0.92, '#e2e8f0', 2);
      break;
    case 'pinball':
      vRoundRect(c, -s*0.74, -s*0.86, s*0.48, s*0.68, 4, '#a855f7', INK, 2);
      vPoly(c, [[-s*0.6,-s*0.18],[s*0.82,-s*0.38],[s*0.82,s*0.42],[-s*0.6,s*0.42]], '#2563eb', INK, 2);
      vLine(c, -s*0.4, s*0.42, -s*0.4, s*0.86, '#94a3b8', 3);
      vLine(c, s*0.6, s*0.42, s*0.6, s*0.86, '#94a3b8', 3);
      break;
    case 'figurine':
      vRoundRect(c, -s*0.56, s*0.52, s*1.12, s*0.24, 4, '#1e293b', '#eab308', 1.8);
      vCircle(c, 0, -s*0.56, s*0.24, '#bae6fd', INK, 1.8);
      vPoly(c, [[-s*0.32,-s*0.28],[s*0.32,-s*0.28],[s*0.22,s*0.52],[-s*0.22,s*0.52]], '#7c3aed', INK, 2);
      break;
    case 'rc_car':
      vRoundRect(c, -s*0.88, -s*0.1, s*1.76, s*0.54, 8, '#ef4444', INK, 2);
      vPoly(c, [[-s*0.46,-s*0.1],[-s*0.2,-s*0.52],[s*0.34,-s*0.52],[s*0.54,-s*0.1]], '#38bdf8', INK, 1.8);
      vCircle(c, -s*0.52, s*0.46, s*0.26, '#0f172a', '#cbd5e1', 2);
      vCircle(c, s*0.52, s*0.46, s*0.26, '#0f172a', '#cbd5e1', 2);
      break;
    case 'rubik_metal':
      vRoundRect(c, -s*0.68, -s*0.68, s*1.36, s*1.36, 5, '#cbd5e1', INK, 2.2);
      vLine(c, -s*0.22, -s*0.68, -s*0.22, s*0.68, INK, 2);
      vLine(c, s*0.22, -s*0.68, s*0.22, s*0.68, INK, 2);
      vLine(c, -s*0.68, -s*0.22, s*0.68, -s*0.22, INK, 2);
      vLine(c, -s*0.68, s*0.22, s*0.68, s*0.22, INK, 2);
      vRoundRect(c, -s*0.2, -s*0.2, s*0.4, s*0.4, 2, '#eab308', null, 0);
      break;
    case 'boardgame':
      vRoundRect(c, -s*0.86, -s*0.56, s*1.72, s*1.12, 5, '#1e293b', '#eab308', 2);
      vCircle(c, -s*0.34, 0, s*0.22, '#f8fafc', INK, 1.6);
      vCircle(c, s*0.34, 0, s*0.22, '#ef4444', INK, 1.6);
      break;
    case 'gameboy':
      vRoundRect(c, -s*0.54, -s*0.86, s*1.08, s*1.72, 6, '#e2e8f0', INK, 2);
      vRoundRect(c, -s*0.4, -s*0.7, s*0.8, s*0.64, 3, '#84cc16', INK, 1.6);
      vCircle(c, s*0.22, s*0.3, s*0.1, '#be123c', INK, 1.2);
      vRoundRect(c, -s*0.34, s*0.24, s*0.26, s*0.14, 2, '#0f172a', null, 0);
      break;
    case 'slot_car':
      vRoundRect(c, -s*0.92, -s*0.22, s*1.84, s*0.52, 12, '#0284c7', INK, 2);
      vCircle(c, -s*0.54, s*0.32, s*0.22, '#0f172a', '#facc15', 1.8);
      vCircle(c, s*0.54, s*0.32, s*0.22, '#0f172a', '#facc15', 1.8);
      break;
    case 'marbles':
      vCircle(c, -s*0.34, s*0.18, s*0.34, '#38bdf8', INK, 1.8);
      vCircle(c, s*0.32, s*0.22, s*0.32, '#eab308', INK, 1.8);
      vCircle(c, 0, -s*0.28, s*0.36, '#a78bfa', INK, 1.8);
      break;
    case 'rocket_toy':
      vPoly(c, [[0,-s*0.92],[s*0.34,-s*0.2],[s*0.28,s*0.52],[-s*0.28,s*0.52],[-s*0.34,-s*0.2]], '#f8fafc', INK, 2);
      vPoly(c, [[0,-s*0.92],[s*0.22,-s*0.45],[-s*0.22,-s*0.45]], '#ef4444', INK, 1.6);
      vCircle(c, 0, -s*0.04, s*0.16, '#38bdf8', INK, 1.4);
      vPoly(c, [[-s*0.28,s*0.28],[-s*0.56,s*0.64],[-s*0.28,s*0.52]], '#ef4444', INK, 1.6);
      vPoly(c, [[s*0.28,s*0.28],[s*0.56,s*0.64],[s*0.28,s*0.52]], '#ef4444', INK, 1.6);
      break;

    // ---------- ARTE (18) ----------
    case 'painting':
      vRoundRect(c, -s*0.86, -s*0.68, s*1.72, s*1.36, 4, vGoldGrad(c, -s,-s,s,s), INK, 2.2);
      vRoundRect(c, -s*0.66, -s*0.48, s*1.32, s*0.96, 2, '#1e3a8a', INK, 1.5);
      vCircle(c, s*0.24, -s*0.16, s*0.2, '#fde047', null, 0);
      vPoly(c, [[-s*0.64,s*0.46],[-s*0.1,-s*0.08],[s*0.28,s*0.22],[s*0.64,s*0.46]], '#0f172a', null, 0);
      break;
    case 'sculpture':
      vRoundRect(c, -s*0.54, s*0.48, s*1.08, s*0.3, 4, '#334155', INK, 2);
      vEllipse(c, 0, -s*0.14, s*0.38, s*0.62, '#e2e8f0', INK, 2);
      vEllipse(c, 0, -s*0.14, s*0.14, s*0.3, '#090d16', INK, 1.4);
      break;
    case 'vase':
      vEllipse(c, 0, s*0.16, s*0.46, s*0.64, '#f8fafc', INK, 2);
      vRoundRect(c, -s*0.2, -s*0.76, s*0.4, s*0.34, 4, '#e2e8f0', INK, 1.8);
      vLine(c, -s*0.38, s*0.12, s*0.38, s*0.12, '#1d4ed8', 3.5);
      break;
    case 'bust':
      vRoundRect(c, -s*0.46, s*0.52, s*0.92, s*0.26, 3, '#475569', INK, 1.8);
      vPoly(c, [[-s*0.48,s*0.52],[-s*0.34,-s*0.02],[s*0.34,-s*0.02],[s*0.48,s*0.52]], '#f1f5f9', INK, 2);
      vEllipse(c, 0, -s*0.4, s*0.28, s*0.38, '#f8fafc', INK, 2);
      break;
    case 'goldstatue':
      vRoundRect(c, -s*0.52, s*0.52, s*1.04, s*0.26, 4, '#78350f', INK, 2);
      vPoly(c, [[0,-s*0.86],[s*0.42,-s*0.16],[s*0.28,s*0.52],[-s*0.28,s*0.52],[-s*0.42,-s*0.16]], vGoldGrad(c, -s*0.4,-s*0.8,s*0.4,s*0.5), INK, 2);
      break;
    case 'canvas':
      vRoundRect(c, -s*0.78, -s*0.72, s*1.56, s*1.44, 3, '#f8fafc', '#78350f', 3);
      vCircle(c, -s*0.18, -s*0.1, s*0.34, '#ef4444', null, 0);
      vCircle(c, s*0.24, s*0.18, s*0.28, '#38bdf8', null, 0);
      break;
    case 'violin':
      vEllipse(c, 0, s*0.3, s*0.44, s*0.44, '#b45309', INK, 2);
      vEllipse(c, 0, -s*0.08, s*0.32, s*0.32, '#d97706', INK, 2);
      vLine(c, 0, s*0.58, 0, -s*0.86, '#451a03', 5);
      vCircle(c, 0, -s*0.86, s*0.12, '#78350f', INK, 1.5);
      break;
    case 'mask':
      vEllipse(c, 0, 0, s*0.58, s*0.76, '#f1f5f9', INK, 2.2);
      vEllipse(c, -s*0.22, -s*0.12, s*0.12, s*0.18, INK, null, 0);
      vEllipse(c, s*0.22, -s*0.12, s*0.12, s*0.18, INK, null, 0);
      vLine(c, -s*0.24, s*0.34, s*0.24, s*0.34, '#eab308', 3);
      break;
    case 'stained_glass':
      drawGothicArchSilhouette(c, -s*0.64, -s*0.84, s*1.28, s*1.68, '#1e3a8a', '#cbd5e1');
      vPoly(c, [[0,-s*0.64],[s*0.42,0],[0,s*0.64],[-s*0.42,0]], '#facc15', INK, 2);
      vCircle(c, 0, 0, s*0.2, '#ef4444', INK, 1.6);
      break;
    case 'tapestry':
      vLine(c, -s*0.72, -s*0.76, s*0.72, -s*0.76, '#eab308', 4);
      vPoly(c, [[-s*0.64,-s*0.74],[s*0.64,-s*0.74],[s*0.64,s*0.56],[0,s*0.84],[-s*0.64,s*0.56]], '#7f1d1d', INK, 2);
      vCircle(c, 0, -s*0.08, s*0.28, '#eab308', INK, 1.6);
      break;
    case 'porcelain_doll':
      vCircle(c, 0, -s*0.46, s*0.32, '#fef2f2', INK, 1.8);
      vPoly(c, [[-s*0.26,-s*0.12],[s*0.26,-s*0.12],[s*0.56,s*0.74],[-s*0.56,s*0.74]], '#bae6fd', INK, 2);
      break;
    case 'totem':
      vRoundRect(c, -s*0.4, -s*0.86, s*0.8, s*1.72, 6, '#92400e', INK, 2);
      vLine(c, -s*0.76, -s*0.42, s*0.76, -s*0.42, '#eab308', 4);
      vCircle(c, -s*0.16, -s*0.56, s*0.08, '#ef4444', INK, 1);
      vCircle(c, s*0.16, -s*0.56, s*0.08, '#ef4444', INK, 1);
      break;
    case 'origami_gold':
      vPoly(c, [[-s*0.82,-s*0.16],[0,-s*0.74],[s*0.84,-s*0.28],[s*0.2,s*0.58],[-s*0.52,s*0.42]], vGoldGrad(c, -s*0.8,-s*0.7,s*0.8,s*0.5), INK, 2);
      vLine(c, -s*0.52, s*0.42, 0, -s*0.74, '#854d0e', 1.6);
      break;
    case 'lithograph':
      vRoundRect(c, -s*0.72, -s*0.78, s*1.44, s*1.56, 3, '#f1f5f9', INK, 2);
      vRoundRect(c, -s*0.5, -s*0.54, s*1.0, s*1.02, 2, '#0f172a', INK, 1.4);
      vCircle(c, 0, -s*0.02, s*0.26, '#bae6fd', null, 0);
      break;
    case 'harp':
      c.beginPath();
      c.moveTo(-s*0.48, s*0.72);
      c.lineTo(-s*0.48, -s*0.78);
      c.quadraticCurveTo(s*0.64, -s*0.84, s*0.48, s*0.72);
      c.closePath();
      c.strokeStyle = '#eab308'; c.lineWidth = 4; c.stroke();
      for (let i = -2; i <= 2; i++) vLine(c, i*s*0.14, -s*0.5, i*s*0.14, s*0.66, '#fef08a', 1.2);
      break;
    case 'mosaic':
      vRoundRect(c, -s*0.74, -s*0.74, s*1.48, s*1.48, 6, '#1e293b', '#eab308', 2);
      vPoly(c, [[0,-s*0.52],[s*0.52,0],[0,s*0.52],[-s*0.52,0]], '#38bdf8', INK, 1.6);
      vCircle(c, 0, 0, s*0.2, '#facc15', INK, 1.4);
      break;
    case 'calligraphy':
      vRoundRect(c, -s*0.62, -s*0.8, s*1.24, s*1.6, 3, '#fefce8', INK, 2);
      c.beginPath();
      c.moveTo(-s*0.32, -s*0.34);
      c.quadraticCurveTo(s*0.38, -s*0.44, -s*0.16, s*0.12);
      c.quadraticCurveTo(s*0.36, s*0.22, 0, s*0.52);
      c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
      break;
    case 'crystal_orb':
      vRoundRect(c, -s*0.44, s*0.44, s*0.88, s*0.32, 4, '#eab308', INK, 2);
      const orbG = c.createRadialGradient(-s*0.16, -s*0.28, s*0.05, 0, -s*0.08, s*0.62);
      orbG.addColorStop(0, '#ffffff');
      orbG.addColorStop(0.45, '#bae6fd');
      orbG.addColorStop(1, '#1d4ed8');
      vCircle(c, 0, -s*0.08, s*0.58, orbG, INK, 2);
      break;

    // ---------- LUJO Y RELIQUIAS (18) ----------
    case 'ring':
      vCircle(c, 0, s*0.12, s*0.52, null, '#eab308', 6);
      vCircle(c, 0, s*0.12, s*0.52, null, INK, 1.6);
      vPoly(c, [[0,-s*0.82],[s*0.28,-s*0.46],[0,-s*0.22],[-s*0.28,-s*0.46]], '#bae6fd', INK, 1.8);
      break;
    case 'ingot':
      vPoly(c, [[-s*0.82,s*0.46],[-s*0.52,-s*0.44],[s*0.52,-s*0.44],[s*0.82,s*0.46]], vGoldGrad(c, -s*0.7,-s*0.4,s*0.7,s*0.4), INK, 2.2);
      vLine(c, -s*0.4, -s*0.2, s*0.4, -s*0.2, '#fef9c3', 2);
      break;
    case 'bag':
      vCircle(c, 0, -s*0.52, s*0.32, null, '#eab308', 4);
      vPoly(c, [[-s*0.64,-s*0.32],[s*0.64,-s*0.32],[s*0.78,s*0.72],[-s*0.78,s*0.72]], '#9f1239', INK, 2);
      vRoundRect(c, -s*0.18, s*0.04, s*0.36, s*0.24, 3, '#facc15', INK, 1.4);
      break;
    case 'chronograph':
      vRoundRect(c, -s*0.3, -s*0.9, s*0.6, s*1.8, 4, '#334155', INK, 1.8);
      vCircle(c, 0, 0, s*0.56, vGoldGrad(c, -s*0.5,-s*0.5,s*0.5,s*0.5), INK, 2);
      vCircle(c, 0, 0, s*0.42, '#0f172a', INK, 1.4);
      vLine(c, 0, 0, s*0.2, -s*0.22, '#bae6fd', 2);
      break;
    case 'crown':
      vPoly(c, [[-s*0.78,s*0.54],[-s*0.84,-s*0.42],[-s*0.36,s*0.04],[0,-s*0.64],[s*0.36,s*0.04],[s*0.84,-s*0.42],[s*0.78,s*0.54]], vGoldGrad(c, -s*0.8,-s*0.6,s*0.8,s*0.5), INK, 2.2);
      vCircle(c, 0, s*0.24, s*0.14, '#ef4444', INK, 1.4);
      vCircle(c, -s*0.46, s*0.28, s*0.1, '#38bdf8', INK, 1.2);
      vCircle(c, s*0.46, s*0.28, s*0.1, '#38bdf8', INK, 1.2);
      break;
    case 'briefcase':
      vRoundRect(c, -s*0.32, -s*0.72, s*0.64, s*0.28, 3, null, '#eab308', 3.5);
      vRoundRect(c, -s*0.88, -s*0.44, s*1.76, s*1.12, 6, '#334155', INK, 2.2);
      vRoundRect(c, -s*0.5, -s*0.1, s*0.2, s*0.24, 2, '#facc15', INK, 1.4);
      vRoundRect(c, s*0.3, -s*0.1, s*0.2, s*0.24, 2, '#facc15', INK, 1.4);
      break;
    case 'necklace':
      vCircle(c, 0, -s*0.12, s*0.56, null, '#eab308', 3.5);
      vPoly(c, [[0, s*0.24], [s*0.24, s*0.54], [0, s*0.84], [-s*0.24, s*0.54]], '#ef4444', INK, 1.8);
      break;
    case 'trophy':
      vPoly(c, [[-s*0.56,-s*0.76],[s*0.56,-s*0.76],[s*0.34,s*0.08],[-s*0.34,s*0.08]], vGoldGrad(c, -s*0.5,-s*0.7,s*0.5,0), INK, 2);
      vRoundRect(c, -s*0.12, s*0.08, s*0.24, s*0.42, 2, '#eab308', INK, 1.6);
      vRoundRect(c, -s*0.44, s*0.5, s*0.88, s*0.26, 3, '#78350f', INK, 1.8);
      break;
    case 'perfume':
      vRoundRect(c, -s*0.24, -s*0.78, s*0.48, s*0.32, 4, '#eab308', INK, 1.8);
      vRoundRect(c, -s*0.54, -s*0.44, s*1.08, s*1.12, 12, 'rgba(244, 114, 182, 0.72)', INK, 2);
      vRoundRect(c, -s*0.28, -s*0.1, s*0.56, s*0.42, 3, '#fefce8', INK, 1.2);
      break;
    case 'sunglasses':
      vRoundRect(c, -s*0.88, -s*0.24, s*0.76, s*0.52, 8, '#0f172a', '#eab308', 2.4);
      vRoundRect(c, s*0.12, -s*0.24, s*0.76, s*0.52, 8, '#0f172a', '#eab308', 2.4);
      vLine(c, -s*0.12, -s*0.08, s*0.12, -s*0.08, '#eab308', 3);
      break;
    case 'diamond':
      vPoly(c, [[-s*0.48,-s*0.56],[s*0.48,-s*0.56],[s*0.82,-s*0.12],[0,s*0.76],[-s*0.82,-s*0.12]], '#bae6fd', INK, 2.2);
      vLine(c, -s*0.82, -s*0.12, s*0.82, -s*0.12, '#ffffff', 2);
      vLine(c, -s*0.32, -s*0.12, 0, s*0.76, '#38bdf8', 1.6);
      vLine(c, s*0.32, -s*0.12, 0, s*0.76, '#38bdf8', 1.6);
      break;
    case 'cufflinks':
      vRoundRect(c, -s*0.76, -s*0.32, s*0.64, s*0.64, 6, vGoldGrad(c, -s*0.7,-s*0.3,-s*0.1,s*0.3), INK, 2);
      vRoundRect(c, s*0.12, -s*0.32, s*0.64, s*0.64, 6, vGoldGrad(c, s*0.1,-s*0.3,s*0.7,s*0.3), INK, 2);
      vCircle(c, -s*0.44, 0, s*0.14, '#1d4ed8', INK, 1.2);
      vCircle(c, s*0.44, 0, s*0.14, '#1d4ed8', INK, 1.2);
      break;
    case 'fountain_pen':
      c.rotate(-0.55);
      vRoundRect(c, -s*0.86, -s*0.14, s*1.12, s*0.28, 4, '#0f172a', '#eab308', 2);
      vPoly(c, [[s*0.26,-s*0.14],[s*0.88,0],[s*0.26,s*0.14]], '#facc15', INK, 1.6);
      break;
    case 'caviar_tin':
      vEllipse(c, 0, s*0.2, s*0.68, s*0.42, '#0284c7', INK, 2);
      vEllipse(c, 0, -s*0.12, s*0.68, s*0.36, '#eab308', INK, 2);
      vCircle(c, -s*0.18, -s*0.12, s*0.09, INK, null, 0);
      vCircle(c, s*0.16, -s*0.14, s*0.09, INK, null, 0);
      vCircle(c, 0, -s*0.04, s*0.09, INK, null, 0);
      break;
    case 'ruby_brooch':
      vEllipse(c, 0, 0, s*0.58, s*0.72, vGoldGrad(c, -s*0.5,-s*0.6,s*0.5,s*0.6), INK, 2);
      vEllipse(c, 0, 0, s*0.34, s*0.48, '#dc2626', INK, 1.6);
      vCircle(c, -s*0.1, -s*0.18, s*0.1, '#fecaca', null, 0);
      break;
    case 'wine_1945':
      vRoundRect(c, -s*0.34, -s*0.18, s*0.68, s*0.92, 8, '#14532d', INK, 2);
      vRoundRect(c, -s*0.14, -s*0.82, s*0.28, s*0.66, 3, '#166534', INK, 2);
      vRoundRect(c, -s*0.16, -s*0.86, s*0.32, s*0.18, 2, '#991b1b', INK, 1.4);
      vRoundRect(c, -s*0.24, s*0.06, s*0.48, s*0.42, 2, '#fef3c7', INK, 1.2);
      break;
    case 'safe_mini':
      vRoundRect(c, -s*0.68, -s*0.68, s*1.36, s*1.36, 7, '#1e293b', '#eab308', 2.2);
      vCircle(c, 0, 0, s*0.3, '#eab308', INK, 1.8);
      break;
    case 'sapphire_tiara':
      vPoly(c, [[-s*0.84,s*0.42],[-s*0.48,-s*0.24],[0,-s*0.72],[s*0.48,-s*0.24],[s*0.84,s*0.42]], '#e2e8f0', INK, 2);
      vPoly(c, [[0,-s*0.56],[s*0.2,-s*0.16],[0,s*0.22],[-s*0.2,-s*0.16]], '#2563eb', INK, 1.6);
      break;

    default:
      vCircle(c, 0, 0, s*0.56, '#bae6fd', INK, 2);
      break;
  }

  c.restore();
}

// ============================================================================
// 6. RETRATOS VECTORIALES DE PERSONAJES (JUGADOR, MARCOS, 16 BOTS Y 10 BOSSES)
// ============================================================================
const BOSS_MASK_COLORS = {
  anselmo:    { cloak: '#451a03', mask: '#e7e5e4', eye: '#fb923c', horns: 'curved' },
  dama_cobre: { cloak: '#7c2d12', mask: '#fed7aa', eye: '#facc15', horns: 'crown' },
  brutus:     { cloak: '#334155', mask: '#94a3b8', eye: '#ef4444', horns: 'heavy' },
  valeria:    { cloak: '#4c1d95', mask: '#f8fafc', eye: '#c084fc', horns: 'tall' },
  garrido:    { cloak: '#0f172a', mask: '#cbd5e1', eye: '#38bdf8', horns: 'visor' },
  montemar:   { cloak: '#881337', mask: '#fef3c7', eye: '#f43f5e', horns: 'crest' },
  kronos:     { cloak: '#1e1b4b', mask: '#fde047', eye: '#bae6fd', horns: 'halo' },
  drake:      { cloak: '#0c4a6e', mask: '#e0f2fe', eye: '#22d3ee', horns: 'trident' },
  viper:      { cloak: '#064e3b', mask: '#d1fae5', eye: '#34d399', horns: 'fang' },
  arquitecto: { cloak: '#020617', mask: '#ffffff', eye: '#fde047', horns: 'imperial' }
};

const HUMAN_AVATAR_PRESETS = {
  player:     { bg: '#262b47', skin: '#f1c29b', shirt: '#f97316', hair: '#4a3222', hat: 'none',    beard: 'none',    glasses: false },
  marcos:     { bg: '#2c2552', skin: '#edb98a', shirt: '#6366f1', hair: '#3b2417', hat: 'cap_blue',beard: 'stubble', glasses: false },
  victor:     { bg: '#2d233a', skin: '#e8b48a', shirt: '#ef4444', hair: '#1e293b', hat: 'cap_red', beard: 'goatee',  glasses: true },
  rafa:       { bg: '#3b2230', skin: '#d89b72', shirt: '#e11d48', hair: '#0f172a', hat: 'bandana', beard: 'mustache',glasses: false },
  bruno:      { bg: '#1e2c3d', skin: '#946144', shirt: '#2563eb', hair: '#111827', hat: 'none',    beard: 'full',    glasses: true },
  javi:       { bg: '#382524', skin: '#f2c6a0', shirt: '#f59e0b', hair: '#7c2d12', hat: 'cap_gold',beard: 'none',    glasses: false },
  brenda:     { bg: '#2c2142', skin: '#f3d0b5', shirt: '#a855f7', hair: '#581c87', hat: 'none',    beard: 'none',    glasses: true },
  don_alvaro: { bg: '#2e261f', skin: '#eac09e', shirt: '#1e293b', hair: '#e2e8f0', hat: 'tophat',  beard: 'mustache',glasses: true },
  ivan:       { bg: '#1e3038', skin: '#e5b288', shirt: '#0ea5e9', hair: '#334155', hat: 'beanie',  beard: 'stubble', glasses: false },
  maria:      { bg: '#1c3330', skin: '#d9a17b', shirt: '#10b981', hair: '#78350f', hat: 'none',    beard: 'none',    glasses: false },
  ruben:      { bg: '#282c42', skin: '#f1c29b', shirt: '#64748b', hair: '#5c4033', hat: 'cap_blue',beard: 'none',    glasses: false },
  ibai:       { bg: '#2e223d', skin: '#f0bfa0', shirt: '#6366f1', hair: '#3f271a', hat: 'none',    beard: 'full',    glasses: false },
  raul:       { bg: '#1b2c3b', skin: '#eac19f', shirt: '#06b6d4', hair: '#1e1b4b', hat: 'beanie',  beard: 'goatee',  glasses: false },
  fernan:     { bg: '#22332a', skin: '#e0a97e', shirt: '#22c55e', hair: '#1f2937', hat: 'cap_red', beard: 'none',    glasses: false },
  german:     { bg: '#2a243d', skin: '#f1c6a5', shirt: '#3b82f6', hair: '#451a03', hat: 'none',    beard: 'stubble', glasses: false },
  jimmy:      { bg: '#1b312c', skin: '#f3caa9', shirt: '#10b981', hair: '#92400e', hat: 'none',    beard: 'goatee',  glasses: false },
  speed:      { bg: '#3b1e28', skin: '#7c4b32', shirt: '#ef4444', hair: '#090d16', hat: 'bandana', beard: 'none',    glasses: false },
  rich:       { bg: '#1f2b3d', skin: '#edd0b6', shirt: '#0284c7', hair: '#64748b', hat: 'none',    beard: 'none',    glasses: true }
};

function drawPortraitOnCtx(c, cx, cy, r, seedId = 'player', isBoss = false) {
  if (!c) return;
  setVectorMode(c);
  const p = HUMAN_AVATAR_PRESETS[seedId] || HUMAN_AVATAR_PRESETS.player;
  c.save();
  vCircle(c, cx, cy, r, p.bg, '#171928', Math.max(1.2, r * 0.08));
  c.beginPath();
  c.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
  c.clip();

  if (isBoss && BOSS_MASK_COLORS[seedId]) {
    drawBossMaskedBust(c, cx, cy + r * 0.08, r / 34, seedId, 0);
    c.restore();
    return;
  }

  // Hombros / camisa
  vEllipse(c, cx, cy + r * 0.88, r * 0.72, r * 0.44, isBoss ? '#991b1b' : p.shirt, '#171928', Math.max(1, r * 0.06));
  // Cuello y cabeza
  vRoundRect(c, cx - r * 0.16, cy + r * 0.25, r * 0.32, r * 0.32, r * 0.1, p.skin, null, 0);
  vCircle(c, cx, cy - r * 0.02, r * 0.43, p.skin, '#171928', Math.max(1, r * 0.06));

  // Pelo o sombrero
  if (p.hat === 'cap_red' || p.hat === 'cap_blue' || p.hat === 'cap_gold') {
    const capCol = p.hat === 'cap_red' ? '#dc2626' : (p.hat === 'cap_gold' ? '#eab308' : '#2563eb');
    c.beginPath();
    c.arc(cx, cy - r * 0.12, r * 0.44, Math.PI, 0);
    c.closePath();
    c.fillStyle = capCol; c.fill();
    c.strokeStyle = '#171928'; c.lineWidth = Math.max(1, r * 0.06); c.stroke();
    vRoundRect(c, cx - r * 0.45, cy - r * 0.18, r * 0.9, r * 0.12, r * 0.05, capCol, '#171928', Math.max(1, r * 0.05));
  } else if (p.hat === 'bandana') {
    vRoundRect(c, cx - r * 0.43, cy - r * 0.36, r * 0.86, r * 0.22, r * 0.08, '#dc2626', '#171928', Math.max(1, r * 0.05));
  } else if (p.hat === 'tophat') {
    vRoundRect(c, cx - r * 0.36, cy - r * 0.68, r * 0.72, r * 0.42, r * 0.06, '#0f172a', '#171928', Math.max(1, r * 0.05));
    vRoundRect(c, cx - r * 0.52, cy - r * 0.28, r * 1.04, r * 0.11, r * 0.04, '#1e293b', '#171928', Math.max(1, r * 0.05));
  } else if (p.hat === 'beanie') {
    c.beginPath();
    c.arc(cx, cy - r * 0.12, r * 0.44, Math.PI, 0);
    c.closePath();
    c.fillStyle = '#0284c7'; c.fill();
    c.strokeStyle = '#171928'; c.lineWidth = Math.max(1, r * 0.06); c.stroke();
  } else {
    c.beginPath();
    c.arc(cx, cy - r * 0.12, r * 0.43, Math.PI * 0.95, Math.PI * 0.05);
    c.quadraticCurveTo(cx, cy - r * 0.24, cx - r * 0.41, cy - r * 0.06);
    c.fillStyle = p.hair; c.fill();
  }

  // Ojos
  vCircle(c, cx - r * 0.14, cy - r * 0.02, Math.max(1.1, r * 0.06), '#111827', null, 0);
  vCircle(c, cx + r * 0.14, cy - r * 0.02, Math.max(1.1, r * 0.06), '#111827', null, 0);

  if (p.glasses) {
    vRoundRect(c, cx - r * 0.28, cy - r * 0.11, r * 0.24, r * 0.17, r * 0.04, 'rgba(56,189,248,0.22)', '#111827', Math.max(1, r * 0.045));
    vRoundRect(c, cx + r * 0.04, cy - r * 0.11, r * 0.24, r * 0.17, r * 0.04, 'rgba(56,189,248,0.22)', '#111827', Math.max(1, r * 0.045));
    vLine(c, cx - r * 0.04, cy - r * 0.03, cx + r * 0.04, cy - r * 0.03, '#111827', Math.max(1, r * 0.045));
  }

  // Barba / bigote / sonrisa
  if (p.beard === 'full') {
    c.beginPath();
    c.arc(cx, cy + r * 0.06, r * 0.36, 0.12, Math.PI - 0.12);
    c.fillStyle = p.hair;
    c.fill();
  } else if (p.beard === 'mustache') {
    vRoundRect(c, cx - r * 0.18, cy + r * 0.11, r * 0.36, r * 0.09, r * 0.04, p.hair, null, 0);
  } else if (p.beard === 'goatee') {
    vRoundRect(c, cx - r * 0.11, cy + r * 0.20, r * 0.22, r * 0.15, r * 0.05, p.hair, null, 0);
  }
  vLine(c, cx - r * 0.11, cy + r * 0.18, cx + r * 0.11, cy + r * 0.18, '#7c2d12', Math.max(1, r * 0.05));

  if (isBoss) {
    vPoly(c, [[cx - r * 0.28, cy - r * 0.38], [cx - r * 0.14, cy - r * 0.60], [cx, cy - r * 0.42], [cx + r * 0.14, cy - r * 0.60], [cx + r * 0.28, cy - r * 0.38]], '#f5b932', '#171928', Math.max(1, r * 0.05));
  }
  c.restore();
}

function drawHumanPortrait(cv, seedId = 'player', isBoss = false) {
  if (!cv) return;
  const rectW = Number(cv.getAttribute('width')) || 34;
  const rectH = Number(cv.getAttribute('height')) || 34;
  const prep = prepareHiDpiCanvas(cv, rectW, rectH);
  if (!prep) return;
  const { c, W, H } = prep;
  c.clearRect(0, 0, W, H);
  drawPortraitOnCtx(c, W * 0.5, H * 0.5, Math.min(W, H) * 0.48, seedId, isBoss);
}

function drawBossMaskedBust(c, cx, cy, sc, bossId, time = 0) {
  const cfg = BOSS_MASK_COLORS[bossId] || BOSS_MASK_COLORS.arquitecto;
  c.save();
  const bob = Math.sin(time * 2.4) * 2;
  c.translate(cx, cy + bob);

  // Capa imponente
  vPoly(c, [[-34 * sc, 42 * sc], [-22 * sc, -6 * sc], [22 * sc, -6 * sc], [34 * sc, 42 * sc]], cfg.cloak, INK, 2.2);
  vLine(c, -10 * sc, -4 * sc, -14 * sc, 38 * sc, 'rgba(255,255,255,0.16)', 1.5);
  vLine(c, 10 * sc, -4 * sc, 14 * sc, 38 * sc, 'rgba(0,0,0,0.4)', 1.8);

  // Cuernos/corona del Boss + Máscara
  c.beginPath();
  c.moveTo(-18 * sc, -6 * sc);
  c.quadraticCurveTo(-28 * sc, -34 * sc, -18 * sc, -52 * sc);
  c.quadraticCurveTo(-8 * sc, -36 * sc, 0, -40 * sc);
  c.quadraticCurveTo(8 * sc, -36 * sc, 18 * sc, -52 * sc);
  c.quadraticCurveTo(28 * sc, -34 * sc, 18 * sc, -6 * sc);
  c.quadraticCurveTo(0, 4 * sc, -18 * sc, -6 * sc);
  c.closePath();
  c.fillStyle = cfg.mask; c.fill();
  c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke();

  if (bossId === 'arquitecto' || bossId === 'kronos' || bossId === 'montemar') {
    vPoly(c, [[-12 * sc, -36 * sc], [-6 * sc, -48 * sc], [0, -39 * sc], [6 * sc, -48 * sc], [12 * sc, -36 * sc]], '#eab308', INK, 1.5);
  }

  vEllipse(c, -7 * sc, -19 * sc, 4.2 * sc, 6 * sc, INK, null, 0, -0.12);
  vEllipse(c, 7 * sc, -19 * sc, 4.2 * sc, 6 * sc, INK, null, 0, 0.12);
  vCircle(c, -6.5 * sc, -20 * sc, 1.9 * sc, cfg.eye, null, 0);
  vCircle(c, 7.5 * sc, -20 * sc, 1.9 * sc, cfg.eye, null, 0);
  c.restore();
}

function drawPortrait(cv, time = 0, speakerId = 'marcos', avatarSkin = 'classic') {
  const prep = prepareHiDpiCanvas(cv, 96, 96);
  if (!prep) return;
  const { c, W, H } = prep;

  const g = c.createRadialGradient(W * 0.5, H * 0.45, 6, W * 0.5, H * 0.5, W * 0.65);
  g.addColorStop(0, '#232845');
  g.addColorStop(1, '#12121e');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);

  if (!speakerId || speakerId === 'marcos') {
    drawPortraitOnCtx(c, W * 0.5, H * 0.5, W * 0.42, 'marcos', avatarSkin === 'gold');
  } else {
    drawBossMaskedBust(c, W * 0.5, H * 0.54, 0.92, speakerId, time);
  }
}

function drawAuctionCharacters(c, W, H, auc) {
  // Burbuja vectorial en la cámara para el último postor que habló + respaldo en tarjetas derechas.
  if (!auc || !auc.rivals || !auc.rivals.length) return;
  setVectorMode(c);
  const talking = auc.rivals
    .filter(r => r.speech && r.speechTimer > 0)
    .sort((a, b) => (b.speechAt || 0) - (a.speechAt || 0));
  if (!talking.length || auc.phase === 'result') return;

  const r = talking[0];
  const shortName = String(r.name || '').split(' ')[0] || 'Rival';
  const rawMsg = String(r.speech || '').trim();
  if (!rawMsg) return;

  c.save();
  const kindColors = {
    boss: { fill: '#2a1642', stroke: '#c084fc', name: '#fde047', text: '#f8fafc' },
    fake: { fill: '#351520', stroke: '#f87171', name: '#fca5a5', text: '#fff1f2' },
    mystery: { fill: '#17253d', stroke: '#38bdf8', name: '#7dd3fc', text: '#f0f9ff' },
    out: { fill: '#1d2033', stroke: '#64748b', name: '#cbd5e1', text: '#e2e8f0' },
    bid: { fill: '#f8fafc', stroke: '#171928', name: '#b45309', text: '#0f172a' }
  };
  const pal = kindColors[r.speechKind] || kindColors.bid;

  const padX = 12;
  const maxContentW = Math.min(276, Math.max(170, W * 0.42));
  c.font = '700 11.5px "Plus Jakarta Sans", sans-serif';
  const words = rawMsg.split(/\s+/);
  const lines = [];
  let curLine = '';
  for (let i = 0; i < words.length; i++) {
    const test = curLine ? `${curLine} ${words[i]}` : words[i];
    if (c.measureText(test).width > maxContentW && curLine) {
      lines.push(curLine);
      curLine = words[i];
      if (lines.length >= 2) break;
    } else {
      curLine = test;
    }
  }
  if (curLine && lines.length < 2) lines.push(curLine);
  if (lines.length === 0) lines.push(rawMsg);

  c.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
  const nameW = c.measureText(shortName.toUpperCase()).width;
  c.font = '700 11.5px "Plus Jakarta Sans", sans-serif';
  const maxLineW = lines.reduce((m, ln) => Math.max(m, c.measureText(ln).width), nameW);
  const bw = Math.min(W - 36, Math.max(132, Math.ceil(maxLineW + padX * 2)));
  const lineH = 15;
  const bh = 24 + lines.length * lineH + 6;
  const bx = Math.max(18, W - bw - 20);
  const by = Math.max(14, Math.round(H * 0.11));

  vRoundRect(c, bx, by, bw, bh, 11, pal.fill, pal.stroke, 2);
  vPoly(c, [[bx + bw - 28, by + bh], [bx + bw - 18, by + bh + 8], [bx + bw - 12, by + bh]], pal.fill, pal.stroke, 1.6);

  c.textAlign = 'left';
  c.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
  c.fillStyle = pal.name;
  c.fillText(shortName.toUpperCase(), bx + padX, by + 15);

  c.font = '700 11.5px "Plus Jakarta Sans", sans-serif';
  c.fillStyle = pal.text;
  lines.forEach((ln, idx) => {
    c.fillText(ln, bx + padX, by + 31 + idx * lineH);
  });
  c.restore();
}

// ============================================================================
// 7. CINEMÁTICA DE VICTORIA DE BOSS (4.5s VECTORIAL)
// ============================================================================
function drawBossVictoryCinematic(cv, elapsedMs, spec) {
  const prep = prepareHiDpiCanvas(cv, 620, 220);
  if (!prep) return;
  const { c, W, H } = prep;
  const t = Math.max(0, Math.min(1, elapsedMs / (spec.durationMs || 4500)));

  const bg = c.createRadialGradient(W * 0.5, H * 0.5, 10, W * 0.5, H * 0.5, W * 0.65);
  bg.addColorStop(0, t > 0.45 ? '#1f2544' : '#2a1830');
  bg.addColorStop(1, '#12121e');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  drawPaleSpores(c, W, H, elapsedMs * 0.001, 22, '#f5b932');

  // Boss derrotado a la izquierda
  const shake = t < 0.48 ? Math.sin(elapsedMs * 0.08) * 5 * (1 - t) : 0;
  c.save();
  c.globalAlpha = Math.max(0.18, 1 - t * 0.82);
  drawBossMaskedBust(c, W * 0.26 + shake, H * 0.56, 1.32, spec.bossId, elapsedMs * 0.002);
  c.restore();

  if (t > 0.25) {
    c.save();
    c.strokeStyle = '#fde047';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(W * 0.21, H * 0.22);
    c.lineTo(W * 0.28, H * 0.48);
    c.lineTo(W * 0.24, H * 0.66);
    c.lineTo(W * 0.33, H * 0.86);
    c.stroke();
    c.restore();
  }

  // Jugador victorioso a la derecha
  drawPortraitOnCtx(c, W * 0.74, H * 0.55, 42, 'player', true);

  if (t > 0.35) {
    const stampA = Math.min(1, (t - 0.35) / 0.25);
    c.save();
    c.globalAlpha = stampA;
    vRoundRect(c, W * 0.5 - 122, H * 0.12, 244, 58, 10, 'rgba(20, 22, 36, 0.94)', '#f5b932', 2.2);
    c.fillStyle = '#f5b932';
    c.font = '800 14px "Plus Jakarta Sans", sans-serif';
    c.textAlign = 'center';
    c.fillText(`CAPÍTULO ${spec.chapterNum} SUPERADO`, W * 0.5, H * 0.12 + 25);
    c.fillStyle = '#e2e8f0';
    c.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
    c.fillText(`${spec.bossName} derrotado`, W * 0.5, H * 0.12 + 45);
    c.restore();
  }
}
